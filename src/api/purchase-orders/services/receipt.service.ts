import { Injectable, Logger, BadRequestException, NotFoundException } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import { ControlDeskSettingsService } from '../../realtime/control-desk-settings.service';
import { SalesOrderService } from '../../sales-orders/services/sales-order.service';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { PurchaseOrderBatch } from '../../../entities/purchase-orders/purchase-order-batch.entity';
import { PurchaseOrderBatchDetail } from '../../../entities/purchase-orders/purchase-order-batch-detail.entity';
import { InventoryBatch } from '../../../entities/purchase-orders/inventory-batch.entity';
import { UoMCatalog } from '../../../entities/uom-catalog/uom-catalog.entity';
import {
  PurchaseOrderReception,
  PurchaseOrderReceptionLine,
} from '../../../entities/purchase-orders/purchase-order-reception.entity';
import { WasteReason, WasteSource } from '../../../entities/waste/waste.enums';
import { WasteService } from '../../waste/waste.service';
import { v4 as uuidv4 } from 'uuid';
import {
  ReceivePurchaseOrderDto,
  ReceivedItemDto,
  ReceiptLotMode,
} from '../dto/receive-purchase-order.dto';
import { ReceiptValidatorService } from './receipt-validator.service';
import { BatchCreatorService } from './batch-creator.service';
import { TotalCalculatorService } from './total-calculator.service';
import { TenantValidatorService } from './tenant-validator.service';
import { PurchaseOrderActivityService } from './purchase-order-activity.service';
import { PurchaseOrderRealCostService } from './purchase-order-real-cost.service';
import { computeReceivedLineBreakdown, roundPoUnitCost } from '../utils/purchase-order-line-breakdown.util';
import {
  activityChange,
  compactActivityChanges,
} from '../utils/purchase-order-activity-change.util';
import { PURCHASE_ORDER_MOVEMENT_TYPES } from '../constants/purchase-order-movements';
import {
  clampTaxPercentages,
  isFiscalFlagOn,
  loadFiscalTaxPolicy,
} from '../../billing/utils/fiscal-tax-policy.util';

/** Recepción calculada por línea antes de crear lotes. */
type ReceptionPlan = {
  lines: PurchaseOrderReceptionLine[];
  totalReceived: number;
  totalRejected: number;
  totalShortage: number;
};

/**
 * Orquestador de recepción de órdenes de compra.
 * Usa transacción para que lotes + estado Recibida avancen juntos.
 */
@Injectable()
export class ReceiptService {
  private readonly logger = new Logger(ReceiptService.name);

  constructor(
    @InjectRepository(PurchaseOrderBatch)
    private readonly purchaseOrderRepository: Repository<PurchaseOrderBatch>,
    @InjectRepository(PurchaseOrderBatchDetail)
    private readonly lineItemRepository: Repository<PurchaseOrderBatchDetail>,
    @InjectRepository(InventoryBatch)
    private readonly inventoryBatchRepository: Repository<InventoryBatch>,
    @InjectRepository(UoMCatalog)
    private readonly uomCatalogRepository: Repository<UoMCatalog>,
    private readonly receiptValidatorService: ReceiptValidatorService,
    private readonly batchCreatorService: BatchCreatorService,
    private readonly totalCalculatorService: TotalCalculatorService,
    private readonly tenantValidatorService: TenantValidatorService,
    private readonly activityService: PurchaseOrderActivityService,
    private readonly realCostService: PurchaseOrderRealCostService,
    private readonly wasteService: WasteService,
    private readonly dataSource: DataSource,
    // Servicios de otros módulos (Mesa de Control, OV): se piden en tiempo de ejecución.
    private readonly moduleRef: ModuleRef,
  ) {}

  /**
   * Llegó inventario: con «Faltantes en otra orden» encendido, las órdenes por faltante que esperan
   * esos productos se apartan solas (y entran a Mesa de Control si ya alcanza todo).
   */
  private async holdWaitingBackorders(tenantId: string, userId: string, productIds: string[]): Promise<void> {
    try {
      const settings = this.moduleRef.get(ControlDeskSettingsService, { strict: false });
      if (!(await settings.get(tenantId)).backorder_on_shortage) return;
      const salesOrders = this.moduleRef.get(SalesOrderService, { strict: false });
      const reserved = await salesOrders.holdWaitingBackorders(tenantId, userId, productIds);
      if (reserved.length) {
        this.logger.log(`Órdenes por faltante apartadas al recibir: ${reserved.join(', ')}`);
      }
    } catch (error) {
      // La recepción ya quedó; el apartado se puede hacer con «Reservar ahora».
      this.logger.warn(`No se pudieron apartar órdenes por faltante: ${(error as Error).message}`);
    }
  }

  async receive(
    id: string,
    dto: ReceivePurchaseOrderDto,
    tenantId: string,
    userId: string,
  ): Promise<PurchaseOrderBatch> {
    try {
      await this.tenantValidatorService.validatePOBelongsToTenant(id, tenantId);

      const purchaseOrder = await this.purchaseOrderRepository.findOne({
        where: { id, tenant_id: tenantId },
        relations: ['line_items'],
      });

      if (!purchaseOrder) {
        throw new NotFoundException(`Orden de compra no encontrada: ${id}`);
      }

      const linkedBatches = await this.inventoryBatchRepository.find({
        where: {
          purchase_order_batch_id: id,
          tenant_id: tenantId,
        },
      });
      const stillOnHand = linkedBatches.filter(
        (batch) => Number(batch.available_quantity) > 0.001,
      );
      const liveDirect = stillOnHand.filter((batch) => !batch.transferred_from_batch_id);
      const additionalReceipt = isFiscalFlagOn(purchaseOrder.additional_receipt_open, false);

      // Recepción a medias: hay lotes pero el estado no pasó a Recibida
      if (!additionalReceipt && liveDirect.length > 0 && purchaseOrder.general_status === 'Creada') {
        this.logger.warn(
          `PO ${id} tiene lotes pero sigue en Creada; se completa el estado a Recibida`,
        );
        await this.finalizeReceivedStatus(id, tenantId, userId, dto, purchaseOrder);
        await this.realCostService.recalculateIfEnabled(tenantId, id);
        await this.recordReceivedStatus(id, tenantId, userId, dto.received_items.length);
        return this.loadReceivedPurchaseOrder(id);
      }

      if (purchaseOrder.general_status !== 'Creada') {
        throw new BadRequestException(
          `No se puede recibir la orden de compra. Estado actual: ${purchaseOrder.general_status}`,
        );
      }

      if (!additionalReceipt && stillOnHand.length > 0) {
        throw new BadRequestException(
          'La orden de compra ya tiene lotes con existencia. Si una recepción falló antes, contacta a soporte antes de reintentar.',
        );
      }

      const taxPolicy = await loadFiscalTaxPolicy(
        this.dataSource,
        purchaseOrder.fiscal_configuration_id,
        tenantId,
      );
      for (const item of dto.received_items || []) {
        const taxes = clampTaxPercentages(
          Number(item.iva_percentage || 0),
          Number(item.ieps_percentage || 0),
          taxPolicy,
        );
        item.iva_percentage = taxes.ivaPercentage;
        item.ieps_percentage = taxes.iepsPercentage;
        if (!taxPolicy.ivaEnabled) {
          item.iva_unit = 0;
        }
        if (!taxPolicy.iepsEnabled) {
          item.ieps_unit = 0;
        }
      }

      const linesWithStock = new Set(
        linkedBatches
          .filter((batch) => Number(batch.available_quantity) > 0.001 || Number(batch.initial_quantity) > 0)
          .map((batch) => batch.purchase_order_detail_id)
          .filter((lineId): lineId is string => !!lineId),
      );

      await this.receiptValidatorService.validateReceivedItems(dto.received_items);
      await this.assertMeasureUomsExist(dto.received_items, tenantId);

      const productIds = [...new Set(dto.received_items.map((item) => item.product_id))];
      const productUomsMap = new Map<string, any[]>();

      for (const productId of productIds) {
        const productUoms = await this.lineItemRepository.query(
          `SELECT * FROM product_uoms WHERE product_id = ?`,
          [productId],
        );
        productUomsMap.set(productId, productUoms);
      }

      // Pesaje: kilos de la báscula → unidad base. El factor real (base por unidad de la línea)
      // sustituye al factor del catálogo para el lote, la conversión y la merma.
      for (const item of dto.received_items) {
        if (item.received_weight == null) continue;
        const lineQty =
          (item.lot_mode === ReceiptLotMode.MULTIPLE || (item.lots?.length ?? 0) > 0) && item.lots?.length
            ? item.lots.reduce((acc, lot) => acc + Number(lot.quantity || 0), 0)
            : Number(item.quantity || 0);
        if (!(lineQty > 0)) continue;
        const [kgUom]: Array<{ is_base: number; factor: string | number | null }> = await this.dataSource.query(
          `SELECT pu.is_base, pu.factor FROM product_uoms pu
             JOIN uom_catalog u ON u.id = pu.uom_catalog_id
            WHERE pu.product_id = ?
              AND LOWER(TRIM(u.name)) IN ('kg', 'kgs', 'kilo', 'kilos', 'kilogramo', 'kilogramos')
            LIMIT 1`,
          [item.product_id],
        );
        if (!kgUom) {
          throw new BadRequestException(
            'Para pesar en la recepción el producto necesita la unidad Kilo. Agrégala en el producto.',
          );
        }
        const weightBase = kgUom.is_base
          ? Number(item.received_weight)
          : Number(item.received_weight) * (Number(kgUom.factor) || 1);
        item.weight_factor = weightBase / lineQty;
      }

      await this.assertReceiptWarehouses(purchaseOrder, dto, tenantId);

      // Recepción: valida merma/faltante antes de tocar inventario
      const receptionId = uuidv4();
      const receptionPlan = await this.buildReceptionPlan(purchaseOrder, dto, additionalReceipt);
      const batchNumbersByLine = new Map<string, string[]>();
      const pushBatchNumber = (lineId: string, batchNumber: string) => {
        batchNumbersByLine.set(lineId, [...(batchNumbersByLine.get(lineId) ?? []), batchNumber]);
      };

      const queryRunner = this.dataSource.createQueryRunner();
      await queryRunner.connect();
      await queryRunner.startTransaction();

      try {
        for (const receivedItem of dto.received_items) {
          const hasLots = Array.isArray(receivedItem.lots) && receivedItem.lots.length > 0;
          const lots = receivedItem.lots || [];
          const lotMode =
            receivedItem.lot_mode ||
            (hasLots ? ReceiptLotMode.MULTIPLE : ReceiptLotMode.SINGLE);
          const totalQuantityInLineUom =
            lotMode === ReceiptLotMode.MULTIPLE
              ? lots.reduce((acc, lot) => acc + Number(lot.quantity || 0), 0)
              : Number(receivedItem.quantity || 0);

          if (totalQuantityInLineUom > 0) {
            const productUoms = productUomsMap.get(receivedItem.product_id) || [];

            const productUom = productUoms.find((p) => p.id === receivedItem.product_uom_id);
            if (!productUom) {
              throw new BadRequestException(
                `Unidad de medida no soportada para este producto`,
              );
            }

            const baseUom = productUoms.find((p) => p.is_base);
            if (!baseUom) {
              throw new BadRequestException(
                `Unidad de medida base no encontrada para el producto: ${receivedItem.product_id}`,
              );
            }

            const factor = productUom.factor || 1;
            const addedConverted = receivedItem.weight_factor
              ? parseFloat((totalQuantityInLineUom * receivedItem.weight_factor).toFixed(3))
              : productUom.is_base
                ? totalQuantityInLineUom
                : totalQuantityInLineUom * factor;
            const existingLine = (purchaseOrder.line_items || []).find(
              (line) => line.id === receivedItem.line_item_id,
            );
            const alreadyQty = additionalReceipt && linesWithStock.has(receivedItem.line_item_id)
              ? Number(existingLine?.received_original_quantity || 0)
              : 0;
            const nextQty = alreadyQty + totalQuantityInLineUom;
            const unitTotal = alreadyQty > 0
              ? Number(existingLine?.received_original_unit_total || receivedItem.unit_total)
              : Number(receivedItem.unit_total);
            const convertedQuantity = alreadyQty > 0
              ? Number(existingLine?.received_converted_quantity || 0) + addedConverted
              : addedConverted;

            await queryRunner.manager.update(
              PurchaseOrderBatchDetail,
              { id: receivedItem.line_item_id },
              {
                received_original_product_id: receivedItem.product_id,
                received_original_uom_id: productUom.uom_catalog_id,
                product_uom_id: productUom.id,
                received_original_quantity: nextQty,
                received_original_unit_total: roundPoUnitCost(unitTotal),
                received_original_iva_percentage: receivedItem.iva_percentage,
                received_original_iva_unit: receivedItem.iva_unit,
                received_original_ieps_percentage: receivedItem.ieps_percentage,
                received_original_ieps_unit: receivedItem.ieps_unit,
                ...computeReceivedLineBreakdown(
                  nextQty,
                  unitTotal,
                  Number(receivedItem.iva_percentage || 0),
                  Number(receivedItem.ieps_percentage || 0),
                ),
                received_converted_quantity: convertedQuantity,
                received_converted_uom_id: baseUom.uom_catalog_id,
                updated_by: userId,
              },
            );
          }
        }

        for (const receivedItem of dto.received_items) {
          const hasLots = Array.isArray(receivedItem.lots) && receivedItem.lots.length > 0;
          const lots = receivedItem.lots || [];
          const lotMode =
            receivedItem.lot_mode ||
            (hasLots ? ReceiptLotMode.MULTIPLE : ReceiptLotMode.SINGLE);
          const productUoms = productUomsMap.get(receivedItem.product_id) || [];

          if (lotMode === ReceiptLotMode.MULTIPLE && hasLots) {
            for (const lot of lots) {
              const lotReceivedItem = {
                ...receivedItem,
                quantity: Number(lot.quantity || 0),
                product_uom_id: lot.product_uom_id,
                measure: lot.measure ?? receivedItem.measure,
                measure_uom_id: lot.measure_uom_id ?? receivedItem.measure_uom_id,
              };
              const batch = await this.batchCreatorService.createBatchForReceivedItem(
                lotReceivedItem,
                purchaseOrder,
                receivedItem.line_item_id,
                userId,
                productUoms,
                lot.tag_identifier,
                queryRunner.manager,
              );
              pushBatchNumber(receivedItem.line_item_id, batch.batch_number);
              await this.registerReceptionWaste(
                queryRunner.manager,
                batch,
                Number(lot.rejected_quantity || 0),
                lot.product_uom_id,
                productUoms,
                receivedItem,
                receptionId,
                tenantId,
                userId,
              );
            }
          } else if (Number(receivedItem.quantity || 0) > 0) {
            const batch = await this.batchCreatorService.createBatchForReceivedItem(
              receivedItem,
              purchaseOrder,
              receivedItem.line_item_id,
              userId,
              productUoms,
              undefined,
              queryRunner.manager,
            );
            pushBatchNumber(receivedItem.line_item_id, batch.batch_number);
            await this.registerReceptionWaste(
              queryRunner.manager,
              batch,
              Number(receivedItem.rejected_quantity || 0),
              receivedItem.product_uom_id,
              productUoms,
              receivedItem,
              receptionId,
              tenantId,
              userId,
            );
          }
        }

        await this.saveReception(
          queryRunner.manager,
          receptionId,
          purchaseOrder,
          tenantId,
          userId,
          dto,
          receptionPlan,
          batchNumbersByLine,
        );

        if (additionalReceipt) {
          await this.persistReceivedTotalsFromLines(queryRunner.manager, id, tenantId, userId);
        } else {
          await this.applyReceivedTotals(
            queryRunner.manager.getRepository(PurchaseOrderBatch),
            id,
            tenantId,
            userId,
            dto,
          );
        }

        await queryRunner.commitTransaction();
      } catch (txError) {
        await queryRunner.rollbackTransaction();
        throw txError;
      } finally {
        await queryRunner.release();
      }

      this.logger.log(
        `Recepción procesada para OC ${id} por usuario ${userId}`,
      );
      await this.realCostService.recalculateIfEnabled(tenantId, id);
      await this.recordReceivedStatus(
        id,
        tenantId,
        userId,
        dto.received_items.length,
        additionalReceipt,
      );
      await this.recordReceptionActivity(id, tenantId, userId, dto, receptionPlan);
      await this.holdWaitingBackorders(
        tenantId,
        userId,
        [...new Set(dto.received_items.map((item) => item.product_id))],
      );

      return this.loadReceivedPurchaseOrder(id);
    } catch (error) {
      const errorContext = {
        poId: id,
        tenantId,
        userId,
        errorType: error.constructor.name,
        errorMessage: error.message,
        timestamp: new Date().toISOString(),
      };

      this.logger.error(
        `Error al procesar recepción. Context: ${JSON.stringify(errorContext)}`,
        error.stack,
      );

      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }

      throw new BadRequestException(
        `Error al procesar la recepción: ${error.message}`,
      );
    }
  }

  private async finalizeReceivedStatus(
    id: string,
    tenantId: string,
    userId: string,
    dto: ReceivePurchaseOrderDto | null,
    purchaseOrder: PurchaseOrderBatch,
  ): Promise<void> {
    if (dto?.received_items?.length) {
      await this.receiptValidatorService.validateReceivedItems(dto.received_items);
      await this.assertMeasureUomsExist(dto.received_items, tenantId);
      await this.applyReceivedTotals(
        this.purchaseOrderRepository,
        id,
        tenantId,
        userId,
        dto,
      );
      return;
    }

    // Sin DTO: totales desde líneas ya recibidas
    const lines = purchaseOrder.line_items || [];
    let subtotal = 0;
    let iva = 0;
    let ieps = 0;
    for (const line of lines) {
      const qty = Number(line.received_original_quantity || 0);
      if (qty <= 0) continue;
      subtotal += qty * Number(line.received_original_unit_total || 0);
      iva += qty * Number(line.received_original_iva_unit || 0);
      ieps += qty * Number(line.received_original_ieps_unit || 0);
    }

    await this.purchaseOrderRepository.update(
      { id, tenant_id: tenantId },
      {
        general_status: 'Recibida',
        received_subtotal: this.roundMoney(subtotal),
        received_iva_total: this.roundMoney(iva),
        received_ieps_total: this.roundMoney(ieps),
        received_total: this.roundMoney(subtotal + iva + ieps),
        updated_by: userId,
      },
    );
  }

  private async applyReceivedTotals(
    repo: Repository<PurchaseOrderBatch>,
    id: string,
    tenantId: string,
    userId: string,
    dto: ReceivePurchaseOrderDto,
  ): Promise<void> {
    const receivedSubtotal = this.totalCalculatorService.calculateReceivedSubtotal(
      dto.received_items,
    );
    const receivedIvaTotal = this.totalCalculatorService.calculateReceivedIvaTotal(
      dto.received_items,
    );
    const receivedIepsTotal = this.totalCalculatorService.calculateReceivedIepsTotal(
      dto.received_items,
    );
    const receivedTotal = this.totalCalculatorService.calculateReceivedTotal(
      dto.received_items,
    );

    // update() evita problemas de TypeORM al hacer save() con relaciones cargadas
    await repo.update(
      { id, tenant_id: tenantId },
      {
        received_subtotal: receivedSubtotal,
        received_iva_total: receivedIvaTotal,
        received_ieps_total: receivedIepsTotal,
        received_total: receivedTotal,
        general_status: 'Recibida',
        additional_receipt_open: false,
        updated_by: userId,
      },
    );
  }

  private async persistReceivedTotalsFromLines(
    manager: EntityManager,
    id: string,
    tenantId: string,
    userId: string,
  ): Promise<void> {
    const lines = await manager.find(PurchaseOrderBatchDetail, {
      where: { purchase_order_batch_id: id },
    });
    let subtotal = 0;
    let iva = 0;
    let ieps = 0;
    let total = 0;
    for (const line of lines) {
      const qty = Number(line.received_original_quantity || 0);
      if (qty <= 0) continue;
      subtotal += Number(line.received_line_subtotal || 0);
      iva += Number(line.received_line_iva || 0);
      ieps += Number(line.received_line_ieps || 0);
      total += Number(line.received_line_total || 0);
    }
    await manager.update(
      PurchaseOrderBatch,
      { id, tenant_id: tenantId },
      {
        received_subtotal: this.roundMoney(subtotal),
        received_iva_total: this.roundMoney(iva),
        received_ieps_total: this.roundMoney(ieps),
        received_total: this.roundMoney(total),
        general_status: 'Recibida',
        additional_receipt_open: false,
        updated_by: userId,
      },
    );
  }

  private async recordReceivedStatus(
    purchaseOrderId: string,
    tenantId: string,
    userId: string,
    receivedItems: number,
    additionalReceipt = false,
  ): Promise<void> {
    try {
      await this.activityService.record({
        tenantId,
        purchaseOrderId,
        type: PURCHASE_ORDER_MOVEMENT_TYPES.STATUS_CHANGED,
        actorId: userId,
        description: additionalReceipt
          ? 'Ingreso adicional de mercancía. La orden volvió a Recibida.'
          : 'La orden pasó de Creada a Recibida.',
        changes: compactActivityChanges([
          activityChange('general_status', 'Estatus', 'Creada', 'Recibida'),
        ]),
        metadata: { received_items: receivedItems },
      });
    } catch (error) {
      this.logger.error('No se pudo guardar el movimiento de recepción', error);
    }
  }

  private async loadReceivedPurchaseOrder(id: string): Promise<PurchaseOrderBatch> {
    const updatedPO = await this.purchaseOrderRepository.findOne({
      where: { id },
      relations: [
        'line_items',
        'line_items.product_uom',
        'line_items.product_uom.uom',
        'line_items.received_uom',
      ],
    });

    if (!updatedPO) {
      throw new NotFoundException(
        `Orden de compra no encontrada después de la recepción: ${id}`,
      );
    }

    return updatedPO;
  }

  private async assertMeasureUomsExist(
    items: ReceivePurchaseOrderDto['received_items'],
    tenantId: string,
  ): Promise<void> {
    const ids = new Set<string>();
    for (const item of items) {
      if (item.measure_uom_id) {
        ids.add(item.measure_uom_id);
      }
      for (const lot of item.lots || []) {
        if (lot.measure_uom_id) {
          ids.add(lot.measure_uom_id);
        }
      }
    }
    if (ids.size === 0) {
      return;
    }

    const found = await this.uomCatalogRepository
      .createQueryBuilder('uom')
      .select('uom.id')
      .where('uom.tenant_id = :tenantId', { tenantId })
      .andWhere('uom.id IN (:...ids)', { ids: [...ids] })
      .getMany();

    if (found.length !== ids.size) {
      throw new BadRequestException(
        'Unidad de tamaño no encontrada en el catálogo. Elige Foot, PIES u otra unidad; no uses la de la orden de compra',
      );
    }
  }

  /** Recepciones de la OC (bitácora: completa/parcial, faltante y merma por línea). */
  async listReceptions(id: string, tenantId: string) {
    await this.tenantValidatorService.validatePOBelongsToTenant(id, tenantId);
    const receptions = await this.dataSource.getRepository(PurchaseOrderReception).find({
      where: { purchase_order_id: id, tenant_id: tenantId },
      relations: ['created_by_user'],
      order: { reception_number: 'DESC' },
    });
    const waste = await this.wasteService.listForPurchaseOrder(tenantId, id);
    return {
      receptions: receptions.map((reception) => ({
        id: reception.id,
        reception_number: reception.reception_number,
        reception_type: reception.reception_type,
        shortage_reason: reception.shortage_reason,
        notes: reception.notes,
        total_received: Number(reception.total_received || 0),
        total_rejected: Number(reception.total_rejected || 0),
        total_shortage: Number(reception.total_shortage || 0),
        lines: reception.lines ?? [],
        created_at: reception.created_at,
        created_by: reception.created_by,
        created_by_name: reception.created_by_user
          ? `${reception.created_by_user.first_name || ''} ${reception.created_by_user.last_name || ''}`.trim() || null
          : null,
      })),
      waste,
    };
  }

  /**
   * Calcula la recepción por línea (UOM de la línea) y valida reglas:
   * merma <= recibido, merma con motivo, faltante con motivo.
   */
  /**
   * Cada artículo que entra necesita almacén (la OC ya no lo trae). Debe ser de la
   * sucursal de la OC, o al menos de su razón social si la OC no tiene sucursal.
   */
  private async assertReceiptWarehouses(
    purchaseOrder: PurchaseOrderBatch,
    dto: ReceivePurchaseOrderDto,
    tenantId: string,
  ): Promise<void> {
    const incoming = (dto.received_items || []).filter((item) => {
      const lots = (item as any).lots as Array<{ quantity?: number }> | undefined;
      const lotQty = (lots || []).reduce((sum, lot) => sum + Number(lot?.quantity || 0), 0);
      return Number(item.quantity || 0) > 0 || lotQty > 0;
    });
    if (!purchaseOrder.warehouse_id && incoming.some((item) => !item.warehouse_id)) {
      throw new BadRequestException('Elige el almacén de cada producto que recibes');
    }
    const ids = [...new Set(incoming.map((item) => item.warehouse_id).filter(Boolean))] as string[];
    if (!ids.length) return;
    const rows: Array<{ id: string; billing_branch_id: string | null; fiscal_configuration_id: string | null }> =
      await this.dataSource.query(
        `SELECT w.id, w.billing_branch_id, b.fiscal_configuration_id
           FROM warehouses w
           LEFT JOIN billing_branches b ON b.id = w.billing_branch_id
          WHERE w.tenant_id = ? AND w.id IN (${ids.map(() => '?').join(',')})`,
        [tenantId, ...ids],
      );
    for (const id of ids) {
      const row = rows.find((r) => r.id === id);
      if (!row) throw new BadRequestException('Almacén no encontrado');
      if (purchaseOrder.billing_branch_id && row.billing_branch_id !== purchaseOrder.billing_branch_id) {
        throw new BadRequestException('El almacén no es de la sucursal de la orden de compra');
      }
      if (row.fiscal_configuration_id !== purchaseOrder.fiscal_configuration_id) {
        throw new BadRequestException('El almacén no es de la razón social de la orden de compra');
      }
    }
  }

  private async buildReceptionPlan(
    purchaseOrder: PurchaseOrderBatch,
    dto: ReceivePurchaseOrderDto,
    additionalReceipt: boolean,
  ): Promise<ReceptionPlan> {
    const lines = purchaseOrder.line_items || [];
    const productIds = [...new Set(lines.map((line) => line.product_id).filter(Boolean))];
    const productUomIds = [...new Set(lines.map((line) => line.product_uom_id).filter(Boolean))];
    const productNames = new Map<string, string>();
    const uomNames = new Map<string, string>();
    if (productIds.length) {
      const rows: Array<{ id: string; name: string }> = await this.dataSource.query(
        `SELECT id, name FROM products WHERE id IN (${productIds.map(() => '?').join(', ')})`,
        productIds,
      );
      rows.forEach((row) => productNames.set(row.id, row.name));
    }
    if (productUomIds.length) {
      const rows: Array<{ id: string; name: string }> = await this.dataSource.query(
        `SELECT pu.id, uc.name FROM product_uoms pu
         JOIN uom_catalog uc ON uc.id = pu.uom_catalog_id
         WHERE pu.id IN (${productUomIds.map(() => '?').join(', ')})`,
        productUomIds,
      );
      rows.forEach((row) => uomNames.set(row.id, row.name));
    }

    const itemsByLine = new Map(dto.received_items.map((item) => [item.line_item_id, item]));
    const planLines: PurchaseOrderReceptionLine[] = [];
    let totalReceived = 0;
    let totalRejected = 0;
    let totalShortage = 0;

    for (const line of lines) {
      const item = itemsByLine.get(line.id);
      const productName = productNames.get(line.product_id) ?? null;
      const label = productName ?? 'la línea';
      let received = 0;
      let rejected = 0;
      if (item) {
        const hasLots = Array.isArray(item.lots) && item.lots.length > 0;
        const lotMode = item.lot_mode || (hasLots ? ReceiptLotMode.MULTIPLE : ReceiptLotMode.SINGLE);
        if (lotMode === ReceiptLotMode.MULTIPLE) {
          for (const lot of item.lots || []) {
            const lotQty = Number(lot.quantity || 0);
            const lotRejected = Number(lot.rejected_quantity || 0);
            if (lotRejected - lotQty > 0.0005) {
              throw new BadRequestException(
                `La merma del lote ${lot.tag_identifier} de ${label} no puede ser mayor a lo recibido`,
              );
            }
            received += lotQty;
            rejected += lotRejected;
          }
        } else {
          received = Number(item.quantity || 0);
          rejected = Number(item.rejected_quantity || 0);
          if (rejected - received > 0.0005) {
            throw new BadRequestException(`La merma de ${label} no puede ser mayor a lo recibido`);
          }
        }
        if (rejected > 0 && !item.rejection_reason) {
          throw new BadRequestException(`Indica el motivo de la merma de ${label}`);
        }
      }

      const ordered = Number(line.quantity || 0);
      const previously = additionalReceipt ? Number(line.received_original_quantity || 0) : 0;
      const shortage = Math.max(0, this.roundQty(ordered - previously - received));
      totalReceived += received;
      totalRejected += rejected;
      totalShortage += shortage;

      planLines.push({
        line_item_id: line.id,
        product_id: line.product_id,
        product_name: productName,
        uom_name: uomNames.get(line.product_uom_id) ?? null,
        ordered_quantity: this.roundQty(ordered),
        previously_received_quantity: this.roundQty(previously),
        received_quantity: this.roundQty(received),
        rejected_quantity: this.roundQty(rejected),
        accepted_quantity: this.roundQty(received - rejected),
        shortage_quantity: shortage,
        rejection_reason: rejected > 0 ? item?.rejection_reason ?? null : null,
        rejection_notes: rejected > 0 ? item?.rejection_notes?.trim() || null : null,
        batch_numbers: [],
      });
    }

    if (totalShortage > 0.0005 && !(dto.shortage_reason ?? '').trim()) {
      throw new BadRequestException('La recepción queda incompleta: indica el motivo del faltante');
    }

    return {
      lines: planLines,
      totalReceived: this.roundQty(totalReceived),
      totalRejected: this.roundQty(totalRejected),
      totalShortage: this.roundQty(totalShortage),
    };
  }

  /** Saca la merma del lote recién creado: queda "Entrada por compra" y luego "Salida por merma". */
  private async registerReceptionWaste(
    manager: EntityManager,
    batch: InventoryBatch,
    rejectedInLineUom: number,
    productUomId: string,
    productUoms: any[],
    item: ReceivedItemDto,
    receptionId: string,
    tenantId: string,
    userId: string,
  ): Promise<void> {
    if (!(rejectedInLineUom > 0)) {
      return;
    }
    const productUom = productUoms.find((uom) => uom.id === productUomId);
    const weightFactor = Number(item?.weight_factor || 0);
    const factor = weightFactor || Number(productUom?.factor || 1);
    // Con pesaje, la merma usa el factor real que dio la báscula.
    const baseQty = weightFactor
      ? parseFloat((rejectedInLineUom * weightFactor).toFixed(3))
      : productUom?.is_base
        ? rejectedInLineUom
        : rejectedInLineUom * factor;
    // Un segundo después de la entrada para que el kardex muestre entrada → salida
    const occurredAt = batch.created_at
      ? new Date(new Date(batch.created_at).getTime() + 1000)
      : undefined;
    await this.wasteService.registerFromBatch(manager, {
      tenantId,
      batchId: batch.id,
      quantity: baseQty,
      source: WasteSource.PURCHASE_RECEIPT,
      reason: item.rejection_reason ?? WasteReason.QUALITY,
      notes: item.rejection_notes?.trim() || null,
      userId,
      purchaseOrderReceptionId: receptionId,
      occurredAt,
    });
  }

  private async saveReception(
    manager: EntityManager,
    receptionId: string,
    purchaseOrder: PurchaseOrderBatch,
    tenantId: string,
    userId: string,
    dto: ReceivePurchaseOrderDto,
    plan: ReceptionPlan,
    batchNumbersByLine: Map<string, string[]>,
  ): Promise<void> {
    const repo = manager.getRepository(PurchaseOrderReception);
    const previous = await repo.count({
      where: { purchase_order_id: purchaseOrder.id, tenant_id: tenantId },
    });
    const partial = plan.totalShortage > 0.0005;
    await repo.insert({
      id: receptionId,
      tenant_id: tenantId,
      purchase_order_id: purchaseOrder.id,
      reception_number: previous + 1,
      reception_type: partial ? 'partial' : 'complete',
      shortage_reason: partial ? dto.shortage_reason?.trim() || null : null,
      notes: dto.notes?.trim() || null,
      total_received: plan.totalReceived,
      total_rejected: plan.totalRejected,
      total_shortage: plan.totalShortage,
      lines: plan.lines.map((line) => ({
        ...line,
        batch_numbers: batchNumbersByLine.get(line.line_item_id) ?? [],
      })),
      created_by: userId,
    });
  }

  private async recordReceptionActivity(
    purchaseOrderId: string,
    tenantId: string,
    userId: string,
    dto: ReceivePurchaseOrderDto,
    plan: ReceptionPlan,
  ): Promise<void> {
    const partial = plan.totalShortage > 0.0005;
    const withWaste = plan.totalRejected > 0.0005;
    if (!partial && !withWaste) {
      return;
    }
    const parts: string[] = [];
    if (partial) {
      parts.push(`Recepción parcial: faltaron ${plan.totalShortage}. Motivo: ${dto.shortage_reason?.trim()}.`);
    }
    if (withWaste) {
      parts.push(`Merma al recibir: ${plan.totalRejected} (no entra a inventario vendible).`);
    }
    try {
      await this.activityService.record({
        tenantId,
        purchaseOrderId,
        type: PURCHASE_ORDER_MOVEMENT_TYPES.RECEIVED,
        actorId: userId,
        title: partial ? 'Recepción parcial' : 'Recepción con merma',
        description: parts.join(' '),
        metadata: {
          total_received: plan.totalReceived,
          total_rejected: plan.totalRejected,
          total_shortage: plan.totalShortage,
        },
      });
    } catch (error) {
      this.logger.error('No se pudo guardar el movimiento de recepción parcial', error);
    }
  }

  private roundQty(value: number): number {
    return Math.round((Number(value) || 0) * 1000) / 1000;
  }

  private roundMoney(value: number): number {
    return Math.round(value * 100) / 100;
  }
}
