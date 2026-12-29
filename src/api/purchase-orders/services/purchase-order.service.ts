import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, QueryRunner, Brackets, QueryFailedError, SelectQueryBuilder } from 'typeorm';
import { PurchaseOrderBatch } from '../../../entities/purchase-orders/purchase-order-batch.entity';
import { PurchaseOrderBatchDetail } from '../../../entities/purchase-orders/purchase-order-batch-detail.entity';
import { InventoryBatch } from '../../../entities/purchase-orders/inventory-batch.entity';
import { PurchaseOrderPayment } from '../../../entities/purchase-orders/purchase-order-payment.entity';
import { Warehouse } from '../../../entities/warehouse/warehouse.entity';
import { Vendor } from '../../../entities/vendor/vendor.entity';
import { VendorType } from '../../../entities/vendor/vendor-type.enum';
import { CreatePurchaseOrderDto, CreateLineItemDto } from '../dto/create-purchase-order.dto';
import { ReceivePurchaseOrderDto } from '../dto/receive-purchase-order.dto';
import { UpdateLineItemDto } from '../dto/update-line-item.dto';
import { QueryPurchaseOrderDto } from '../dto/query-purchase-order.dto';
import { CreatePurchaseOrderPaymentDto } from '../dto/create-purchase-order-payment.dto';
import { UpdatePurchaseOrderNotesDto } from '../dto/update-purchase-order-notes.dto';
import { UpdatePurchaseOrderPedimentoDto } from '../dto/update-purchase-order-pedimento.dto';
import { UpdatePurchaseOrderVendorInvoiceDto } from '../dto/update-purchase-order-vendor-invoice.dto';
import { UpdatePurchaseOrderRealCostDto } from '../dto/update-purchase-order-real-cost.dto';
import { PurchaseOrderRealCostService } from './purchase-order-real-cost.service';
import {
  computeLinesIgiMxn,
  derivePersistedLandedCashTotals,
  isInvoiceExtraFlag,
  isRealCostEnabled,
  parseRealCostNumber,
} from '../utils/purchase-order-real-cost.util';
import { resolvePurchaseOrderPayableTotal } from '../utils/purchase-order-payable-total.util';
import {
  formatPedimentoForDisplay,
  normalizePedimentoNumber,
  parsePedimentoNumber,
} from '../utils/pedimento-number.util';
import { VendorCreditLedgerService } from '../../vendor/services/vendor-credit-ledger.service';
import {
  normalizeVendorCreditCurrency,
  splitVendorPayment,
} from '../../vendor/utils/vendor-credit-ledger.util';
import {
  firstVendorInvoiceNumber,
  formatVendorInvoiceNumbers,
  parseStoredVendorInvoiceNumbers,
  resolveVendorInvoiceInput,
} from '../utils/purchase-order-vendor-invoice.util';
import { UnitConversionService } from './unit-conversion.service';
import { BatchNumberGeneratorService } from './batch-number-generator.service';
import { foliosPerCompany } from '../../billing/utils/company-folio.util';
import { FolioGeneratorService } from './folio-generator.service';
import { PurchaseOrderPdfService } from './purchase-order-pdf.service';
import { PurchaseOrderDocumentsService } from './purchase-order-documents.service';
import { PurchaseOrderLotsService } from './purchase-order-lots.service';
import {
  PurchaseOrderActivityService,
  RecordPurchaseOrderActivityInput,
} from './purchase-order-activity.service';
import { PurchaseOrderDocumentLanguage } from '../../../entities/purchase-orders/purchase-order-document-language.enum';
import { ProductUoM, ProductVendorCost } from '../../../entities/products';
import { v4 as uuidv4 } from 'uuid';
import {
  computeReceivedLineBreakdown,
  computeRequestedLineBreakdown,
  roundPoUnitCost,
} from '../utils/purchase-order-line-breakdown.util';
import {
  activityChange,
  compactActivityChanges,
} from '../utils/purchase-order-activity-change.util';
import { PURCHASE_ORDER_MOVEMENT_TYPES } from '../constants/purchase-order-movements';
import { PurchaseOrderReversalService } from './purchase-order-reversal.service';
import { CorrectPurchaseReceiptDto } from '../dto/correct-purchase-receipt.dto';
import {
  clampTaxPercentages,
  loadFiscalTaxPolicy,
} from '../../billing/utils/fiscal-tax-policy.util';

type PurchaseOrderCurrency = 'MXN' | 'USD';

type PurchaseOrderStatBucket = { count: number; amount: number };

type PurchaseOrderCurrencyStats = {
  count: number;
  amount: number;
  by_status: {
    Creada: PurchaseOrderStatBucket;
    Recibida: PurchaseOrderStatBucket;
    Cancelada: PurchaseOrderStatBucket;
  };
  by_payment: {
    Pagado: PurchaseOrderStatBucket;
    Pendiente: PurchaseOrderStatBucket;
  };
};

export type PurchaseOrderListStats = {
  count: number;
  by_currency: {
    MXN: PurchaseOrderCurrencyStats;
    USD: PurchaseOrderCurrencyStats;
  };
};

@Injectable()
export class PurchaseOrderService {
  private static readonly DOC_TYPE_DOCUMENTO_ORIGINAL = 1;
  private static readonly DOC_TYPE_RECEPCION = 4;

  constructor(
    @InjectRepository(PurchaseOrderBatch)
    private readonly purchaseOrderBatchRepository: Repository<PurchaseOrderBatch>,
    @InjectRepository(PurchaseOrderBatchDetail)
    private readonly purchaseOrderDetailRepository: Repository<PurchaseOrderBatchDetail>,
    @InjectRepository(InventoryBatch)
    private readonly inventoryBatchRepository: Repository<InventoryBatch>,
    @InjectRepository(PurchaseOrderPayment)
    private readonly purchaseOrderPaymentRepository: Repository<PurchaseOrderPayment>,
    @InjectRepository(Warehouse)
    private readonly warehouseRepository: Repository<Warehouse>,
    @InjectRepository(Vendor)
    private readonly vendorRepository: Repository<Vendor>,
    private readonly unitConversionService: UnitConversionService,
    private readonly batchNumberGenerator: BatchNumberGeneratorService,
    private readonly folioGenerator: FolioGeneratorService,
    private readonly pdfService: PurchaseOrderPdfService,
    private readonly documentsService: PurchaseOrderDocumentsService,
    private readonly lotsService: PurchaseOrderLotsService,
    private readonly activityService: PurchaseOrderActivityService,
    private readonly realCostService: PurchaseOrderRealCostService,
    private readonly reversalService: PurchaseOrderReversalService,
    private readonly vendorCreditLedger: VendorCreditLedgerService,
    private readonly dataSource: DataSource,
  ) {}

  private async deleteDocumentsByType(
    purchaseOrderId: string,
    documentTypeId: number,
  ): Promise<void> {
    const existingDocs = await this.documentsService.getDocuments(purchaseOrderId);
    for (const doc of existingDocs) {
      if (Number(doc.document_type_id) === Number(documentTypeId)) {
        await this.documentsService.deleteDocument(doc.id);
      }
    }
  }

  private normalizeCurrency(value?: string | null): PurchaseOrderCurrency | null {
    if (value == null || String(value).trim() === '') return null;
    const upper = String(value).trim().toUpperCase();
    if (upper === 'MXN' || upper === 'USD') return upper;
    throw new BadRequestException('La moneda debe ser MXN o USD');
  }

  private throwMixedCurrency(): never {
    throw new BadRequestException(
      'No se pueden mezclar MXN y USD en la misma orden de compra. Todos los productos deben estar en la misma moneda.',
    );
  }

  private throwLineCurrencyMismatch(productCurrency: string, expected: string): never {
    throw new BadRequestException(
      `Este producto está en ${productCurrency} y la orden en ${expected}. No se puede mezclar monedas en una orden de compra.`,
    );
  }

  private findVendorCost(
    queryRunner: QueryRunner,
    vendorId: string,
    productId: string,
    productUomId: string,
  ): Promise<ProductVendorCost | null> {
    return queryRunner.manager.findOne(ProductVendorCost, {
      where: {
        vendor_id: vendorId,
        product_id: productId,
        product_uom_id: productUomId,
      },
    });
  }

  /**
   * Moneda de la OC: costos de proveedor existentes, si no hay, currency de las líneas / header.
   * Rechaza mezcla MXN + USD.
   */
  private async resolvePurchaseOrderCurrency(
    queryRunner: QueryRunner,
    vendorId: string,
    lineItems: CreateLineItemDto[],
    headerCurrency?: string,
  ): Promise<PurchaseOrderCurrency> {
    const header = this.normalizeCurrency(headerCurrency);
    const currencies = new Set<PurchaseOrderCurrency>();

    for (const line of lineItems) {
      const productUomId = await this.unitConversionService.getProductUomId(
        line.uom_id,
        line.product_id,
      );
      const existing = await this.findVendorCost(
        queryRunner,
        vendorId,
        line.product_id,
        productUomId,
      );
      const fromCost = existing
        ? this.normalizeCurrency(existing.currency) || 'MXN'
        : null;
      const fromLine = this.normalizeCurrency(line.currency);
      if (fromCost && fromLine && fromCost !== fromLine) {
        this.throwLineCurrencyMismatch(fromCost, fromLine);
      }
      const resolved = fromCost || fromLine;
      if (resolved) currencies.add(resolved);
    }

    if (currencies.size > 1) {
      this.throwMixedCurrency();
    }

    const resolved = [...currencies][0] ?? header ?? 'MXN';
    if (header && header !== resolved) {
      throw new BadRequestException(
        `La orden debe ser en ${resolved}. No se puede usar ${header} porque los productos están en otra moneda.`,
      );
    }
    return resolved;
  }

  /** Crea el costo proveedor+UOM si no existe. No sobrescribe un costo ya guardado. */
  private async ensureVendorCostFromPoLine(
    queryRunner: QueryRunner,
    params: {
      vendorId: string;
      productId: string;
      productUomId: string;
      unitTotal: number;
      ivaPercentage: number;
      iepsPercentage: number;
      currency: PurchaseOrderCurrency;
    },
  ): Promise<void> {
    const existing = await this.findVendorCost(
      queryRunner,
      params.vendorId,
      params.productId,
      params.productUomId,
    );
    if (existing) {
      const existingCurrency = this.normalizeCurrency(existing.currency) || 'MXN';
      if (existingCurrency !== params.currency) {
        this.throwLineCurrencyMismatch(existingCurrency, params.currency);
      }
      return;
    }

    const cost = roundPoUnitCost(params.unitTotal);
    const iva = Number(params.ivaPercentage) || 0;
    const ieps = Number(params.iepsPercentage) || 0;
    const ivaUnit = Number(((cost * iva) / 100).toFixed(2));
    const iepsUnit = Number(((cost * ieps) / 100).toFixed(2));
    const row = queryRunner.manager.create(ProductVendorCost, {
      product_id: params.productId,
      vendor_id: params.vendorId,
      product_uom_id: params.productUomId,
      cost,
      iva_percentage: iva,
      ieps_percentage: ieps,
      iva_unit_total: ivaUnit,
      ieps_unit_total: iepsUnit,
      subtotal: Number(cost.toFixed(2)),
      total: Number((cost + ivaUnit + iepsUnit).toFixed(2)),
      currency: params.currency,
    });
    await queryRunner.manager.save(row);
  }

  /**
   * Persist line items for a batch and return requested subtotals (same rules as {@link create}).
   */
  private async insertLineItemsForPurchaseOrder(
    queryRunner: QueryRunner,
    purchaseOrderBatchId: string,
    vendorId: string,
    lineItems: CreateLineItemDto[],
    userId: string,
    headerCurrency?: string,
    fiscalConfigurationId?: string,
    tenantId?: string,
  ): Promise<{
    requested_subtotal: number;
    requested_iva_total: number;
    requested_ieps_total: number;
    payment_currency: PurchaseOrderCurrency;
  }> {
    const paymentCurrency = await this.resolvePurchaseOrderCurrency(
      queryRunner,
      vendorId,
      lineItems,
      headerCurrency,
    );
    const taxPolicy = await loadFiscalTaxPolicy(
      queryRunner.manager,
      fiscalConfigurationId || '',
      tenantId || '',
    );

    let requested_subtotal = 0;
    let requested_iva_total = 0;
    let requested_ieps_total = 0;

    for (const lineItem of lineItems) {
      const taxes = clampTaxPercentages(
        Number(lineItem.iva_percentage || 0),
        Number(lineItem.ieps_percentage || 0),
        taxPolicy,
      );
      const iva_percentage = taxes.ivaPercentage;
      const ieps_percentage = taxes.iepsPercentage;
      const unitTotal = roundPoUnitCost(lineItem.unit_total);
      const breakdown = computeRequestedLineBreakdown(
        Number(lineItem.quantity),
        unitTotal,
        iva_percentage,
        ieps_percentage,
      );

      const productUomId = await this.unitConversionService.getProductUomId(
        lineItem.uom_id,
        lineItem.product_id,
      );

      await this.ensureVendorCostFromPoLine(queryRunner, {
        vendorId,
        productId: lineItem.product_id,
        productUomId,
        unitTotal,
        ivaPercentage: iva_percentage,
        iepsPercentage: ieps_percentage,
        currency: paymentCurrency,
      });

      const detail = this.purchaseOrderDetailRepository.create({
        id: uuidv4(),
        purchase_order_batch_id: purchaseOrderBatchId,
        product_id: lineItem.product_id,
        product_uom_id: productUomId,
        quantity: lineItem.quantity,
        unit_total: unitTotal,
        iva_percentage,
        ieps_percentage,
        notes: lineItem.notes?.trim() || null,
        ...breakdown,
        created_by: userId,
      });

      await queryRunner.manager.save(detail);

      requested_subtotal += breakdown.line_subtotal;
      requested_iva_total += breakdown.line_iva;
      requested_ieps_total += breakdown.line_ieps;
    }

    return {
      requested_subtotal,
      requested_iva_total,
      requested_ieps_total,
      payment_currency: paymentCurrency,
    };
  }

  /**
   * Create a new purchase order with line items
   */
  async create(
    dto: CreatePurchaseOrderDto,
    tenantId: string,
    userId: string,
  ): Promise<PurchaseOrderBatch> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const billingBranchId = await this.resolveOrderBranch(tenantId, dto);

      const vendor = await this.getVendorOrFail(dto.vendor_id, tenantId);
      const pedimentoNumber = this.resolvePedimentoForVendor(
        vendor,
        dto.pedimento_number,
      );
      const vendorInvoiceNumbers = resolveVendorInvoiceInput(dto) ?? [];

      // Generate folio
      const folio = await this.folioGenerator.generateFolio(tenantId, dto.fiscal_configuration_id);

      // Create purchase order batch
      const purchaseOrder = this.purchaseOrderBatchRepository.create({
        id: uuidv4(),
        tenant_id: tenantId,
        folio: folio,
        fiscal_configuration_id: dto.fiscal_configuration_id,
        billing_branch_id: billingBranchId,
        warehouse_id: dto.warehouse_id || null,
        vendor_id: dto.vendor_id,
        expected_delivery_date: new Date(dto.expected_delivery_date),
        payment_status: dto.payment_status || 'Pendiente',
        payment_currency: dto.payment_currency || 'MXN',
        general_status: 'Creada',
        notes: dto.notes,
        pedimento_number: pedimentoNumber,
        vendor_invoice_number: firstVendorInvoiceNumber(vendorInvoiceNumbers),
        vendor_invoice_numbers: vendorInvoiceNumbers,
        created_by: userId,
      });

      const savedOrder = await queryRunner.manager.save(purchaseOrder);

      const totals = await this.insertLineItemsForPurchaseOrder(
        queryRunner,
        savedOrder.id,
        dto.vendor_id,
        dto.line_items,
        userId,
        dto.payment_currency,
        dto.fiscal_configuration_id,
        tenantId,
      );

      savedOrder.payment_currency = totals.payment_currency;
      savedOrder.requested_subtotal = totals.requested_subtotal;
      savedOrder.requested_iva_total = totals.requested_iva_total;
      savedOrder.requested_ieps_total = totals.requested_ieps_total;
      savedOrder.requested_total =
        totals.requested_subtotal +
        totals.requested_iva_total +
        totals.requested_ieps_total;

      await queryRunner.manager.save(savedOrder);

      await queryRunner.commitTransaction();
      
      // Generate PDF and upload to S3 after transaction completes
      // This runs asynchronously and doesn't block the response
      this.generateAndUploadPdf(savedOrder.id, tenantId, userId).catch(err => {
        console.error('[PDF] Error in async PDF generation:', err);
      });

      return this.findOne(savedOrder.id, tenantId);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      if (error instanceof QueryFailedError) {
        const driverError = (error as QueryFailedError & {
          driverError?: { code?: string; message?: string };
        }).driverError;
        if (driverError?.code === 'ER_DUP_ENTRY') {
          throw new BadRequestException(
            'Folio de orden de compra duplicado. Reintente crear la orden.',
          );
        }
        if (driverError?.code === 'ER_NO_REFERENCED_ROW_2') {
          throw new BadRequestException(
            'Referencia inválida (almacén, proveedor, razón fiscal, producto o UOM).',
          );
        }
      }
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Generate and upload PDF asynchronously
   */
  private async generateAndUploadPdf(
    purchaseOrderId: string,
    tenantId: string,
    userId: string,
  ): Promise<void> {
    try {
      console.log('[PDF] Starting async PDF generation for PO:', purchaseOrderId);
      
      // Load the full order with all relationships
      const fullOrder = await this.findOne(purchaseOrderId, tenantId);

      console.log('[PDF] Generating PDF buffer...');
      let pdfBuffer: Buffer;
      let s3Key: string;

      try {
        pdfBuffer = await this.pdfService.generatePdf(fullOrder);
        console.log('[PDF] PDF buffer generated, size:', pdfBuffer.length);

        console.log('[PDF] Uploading to S3...');
        const uploadResult = await this.pdfService.uploadPdfToS3(
          fullOrder,
          pdfBuffer,
          'DOCUMENTO_ORIGINAL',
        );
        s3Key = uploadResult.s3Key;
        console.log('[PDF] Uploaded to S3, key:', s3Key);
      } catch (s3Error) {
        console.error('[PDF] S3 upload failed:', s3Error);
        throw s3Error; // Throw the error so we can see what's wrong
      }

      console.log('[PDF] Creating document record...');
      await this.documentsService.uploadDocument(
        purchaseOrderId,
        PurchaseOrderService.DOC_TYPE_DOCUMENTO_ORIGINAL,
        `DOCUMENTO_ORIGINAL_${fullOrder.folio}_es.pdf`,
        s3Key,
        pdfBuffer.length,
        'application/pdf',
        userId,
      );
      console.log('[PDF] Document record created successfully');
    } catch (error) {
      console.error('[PDF] Error in generateAndUploadPdf:', error);
    }
  }

  /**
   * Find all purchase orders with optional filters
   */
  async findAll(
    tenantId: string,
    filters: QueryPurchaseOrderDto,
    options?: { includeStats?: boolean },
  ): Promise<{
    data: any[];
    total: number;
    stats?: PurchaseOrderListStats;
  }> {
    const query = this.purchaseOrderBatchRepository
      .createQueryBuilder('po')
      .where('po.tenant_id = :tenantId', { tenantId })
      .leftJoinAndSelect('po.fiscal_configuration', 'fiscal_config')
      .leftJoinAndSelect('po.warehouse', 'warehouse')
      .leftJoinAndSelect('po.billing_branch', 'billing_branch')
      .leftJoinAndSelect('po.vendor', 'vendor');

    this.applyListFilters(query, filters);

    const page = filters.page || 1;
    const limit = filters.limit || 10;
    const skip = (page - 1) * limit;

    query.skip(skip).take(limit).orderBy('po.created_at', 'DESC');

    const [rows, total] = await query.getManyAndCount();
    const data = rows.map((po) => this.mapPurchaseOrderLocation(po));
    if (options?.includeStats === false) {
      return { data, total };
    }
    const stats = await this.getListStats(tenantId, filters);
    return { data, total, stats };
  }

  /**
   * Find a single purchase order by ID
   */
  async findOne(id: string, tenantId: string): Promise<any> {
    const purchaseOrder = await this.purchaseOrderBatchRepository
      .createQueryBuilder('po')
      .where('po.id = :id AND po.tenant_id = :tenantId', { id, tenantId })
      .leftJoinAndSelect('po.fiscal_configuration', 'fiscal_config')
      .leftJoinAndSelect('po.warehouse', 'warehouse')
      .leftJoinAndSelect('po.billing_branch', 'billing_branch')
      .leftJoinAndSelect('po.vendor', 'vendor')
      .leftJoinAndSelect('po.creator', 'creator')
      .leftJoinAndSelect('po.updater', 'updater')
      .leftJoinAndSelect('po.line_items', 'line_items')
      .leftJoinAndSelect('line_items.product', 'product')
      .leftJoinAndSelect('line_items.product_uom', 'product_uom')
      .leftJoinAndSelect('product_uom.uom', 'uom')
      .leftJoinAndSelect('line_items.received_product', 'received_product')
      .leftJoinAndSelect('line_items.received_uom', 'received_uom')
      .leftJoinAndSelect('line_items.converted_uom', 'converted_uom')
      .leftJoinAndSelect('po.landed_cost_lines', 'landed_cost_lines')
      .addOrderBy('landed_cost_lines.sort_order', 'ASC')
      .leftJoinAndSelect('po.batches', 'batches')
      .leftJoinAndSelect('batches.product', 'batch_product')
      .leftJoinAndSelect('batches.uom', 'batch_uom')
      .leftJoinAndSelect('batches.measure_uom', 'batch_measure_uom')
      .leftJoinAndSelect('batches.warehouse', 'batch_warehouse')
      .leftJoinAndSelect('batch_warehouse.billing_branch', 'batch_branch')
      .leftJoinAndSelect('batch_branch.fiscal_configuration', 'batch_fiscal')
      .getOne();

    if (!purchaseOrder) {
      throw new NotFoundException(`Orden de compra no encontrada: ${id}`);
    }

    // Recepción a medias: hay lotes pero el estado quedó en Creada → pasar a Recibida
    if (
      purchaseOrder.general_status === 'Creada' &&
      (purchaseOrder.batches?.length ?? 0) > 0
    ) {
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
      const round = (n: number) => Math.round(n * 100) / 100;

      await this.purchaseOrderBatchRepository.update(
        { id, tenant_id: tenantId },
        {
          general_status: 'Recibida',
          received_subtotal: round(subtotal),
          received_iva_total: round(iva),
          received_ieps_total: round(ieps),
          received_total: round(subtotal + iva + ieps),
        },
      );
      purchaseOrder.general_status = 'Recibida';
      purchaseOrder.received_subtotal = round(subtotal);
      purchaseOrder.received_iva_total = round(iva);
      purchaseOrder.received_ieps_total = round(ieps);
      purchaseOrder.received_total = round(subtotal + iva + ieps);
    }

    // Never leak credential hashes in API responses.
    if (purchaseOrder.creator) {
      delete (purchaseOrder.creator as any).password;
    }
    if (purchaseOrder.updater) {
      delete (purchaseOrder.updater as any).password;
    }

    return this.withLotTree(purchaseOrder);
  }

  /**
   * Sucursal de la OC. Viene de la pantalla; si una integración vieja manda almacén,
   * se toma la sucursal de ese almacén. Siempre de la razón social elegida.
   */
  private async resolveOrderBranch(
    tenantId: string,
    dto: { fiscal_configuration_id: string; billing_branch_id?: string; warehouse_id?: string },
  ): Promise<string> {
    if (dto.warehouse_id) {
      await this.assertWarehouseMatchesFiscal(
        tenantId,
        dto.warehouse_id,
        dto.fiscal_configuration_id,
        dto.billing_branch_id,
      );
      if (dto.billing_branch_id) return dto.billing_branch_id;
      const warehouse = await this.warehouseRepository.findOne({
        where: { id: dto.warehouse_id, tenant_id: tenantId },
      });
      return warehouse!.billing_branch_id;
    }
    if (!dto.billing_branch_id) {
      throw new BadRequestException('Selecciona la sucursal');
    }
    const rows: Array<{ fiscal_configuration_id: string }> = await this.dataSource.query(
      // billing_branches no tiene tenant_id: el dueño se valida por su razón social.
      `SELECT bb.fiscal_configuration_id
         FROM billing_branches bb
         INNER JOIN fiscal_configurations fc ON fc.id = bb.fiscal_configuration_id
        WHERE bb.id = ? AND fc.tenant_id = ?
        LIMIT 1`,
      [dto.billing_branch_id, tenantId],
    );
    if (!rows.length) {
      throw new BadRequestException('Sucursal no encontrada');
    }
    if (rows[0].fiscal_configuration_id !== dto.fiscal_configuration_id) {
      throw new BadRequestException('La sucursal no pertenece a la razón social seleccionada');
    }
    return dto.billing_branch_id;
  }

  private async assertWarehouseMatchesFiscal(
    tenantId: string,
    warehouseId: string,
    fiscalConfigurationId: string,
    billingBranchId?: string,
  ): Promise<void> {
    const warehouse = await this.warehouseRepository.findOne({
      where: { id: warehouseId, tenant_id: tenantId },
      relations: ['billing_branch'],
    });

    if (!warehouse) {
      throw new BadRequestException('Almacén no encontrado');
    }

    const branch = warehouse.billing_branch;
    if (!branch) {
      throw new BadRequestException('El almacén no pertenece a ninguna sucursal');
    }

    if (billingBranchId && branch.id !== billingBranchId) {
      throw new BadRequestException('El almacén no pertenece a la sucursal seleccionada');
    }

    if (branch.fiscal_configuration_id !== fiscalConfigurationId) {
      throw new BadRequestException(
        'La sucursal del almacén no pertenece a la razón social seleccionada',
      );
    }
  }

  /** Normaliza decimales del desglose persistido (TypeORM puede devolver string). */
  private mapLineItemForUi(line: PurchaseOrderBatchDetail) {
    const stored = computeRequestedLineBreakdown(
      Number(line.quantity),
      Number(line.unit_total),
      Number(line.iva_percentage),
      Number(line.ieps_percentage),
    );
    const money = (value: unknown, fallback: number) => {
      const n = Number(value);
      return Number.isFinite(n) ? this.roundMoney(n) : fallback;
    };
    const hasReceived =
      line.received_original_quantity != null &&
      line.received_original_unit_total != null;
    const received = hasReceived
      ? computeReceivedLineBreakdown(
          Number(line.received_original_quantity),
          Number(line.received_original_unit_total),
          Number(line.received_original_iva_percentage || 0),
          Number(line.received_original_ieps_percentage || 0),
        )
      : null;

    return {
      ...line,
      unit_total: Number(line.unit_total),
      igi_percentage: parseRealCostNumber(line.igi_percentage),
      real_unit_cost_usd:
        line.real_unit_cost_usd == null ? null : Number(line.real_unit_cost_usd),
      real_unit_cost_mxn:
        line.real_unit_cost_mxn == null ? null : Number(line.real_unit_cost_mxn),
      received_original_unit_total:
        line.received_original_unit_total == null
          ? line.received_original_unit_total
          : Number(line.received_original_unit_total),
      line_subtotal: money(line.line_subtotal, stored.line_subtotal),
      line_iva: money(line.line_iva, stored.line_iva),
      line_ieps: money(line.line_ieps, stored.line_ieps),
      line_total: money(line.line_total, stored.line_total),
      received_line_subtotal: received
        ? money(line.received_line_subtotal, received.received_line_subtotal)
        : null,
      received_line_iva: received
        ? money(line.received_line_iva, received.received_line_iva)
        : null,
      received_line_ieps: received
        ? money(line.received_line_ieps, received.received_line_ieps)
        : null,
      received_line_total: received
        ? money(line.received_line_total, received.received_line_total)
        : null,
    };
  }

  private mapPurchaseOrderLocation(po: PurchaseOrderBatch) {
    const branch = po.billing_branch ?? null;
    const fiscal = po.fiscal_configuration ?? null;
    const isInternationalVendor = po.vendor?.vendor_type === VendorType.INTERNATIONAL;
    const extraCosts = [...(po.landed_cost_lines ?? [])]
      .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
      .map((extra) => ({
        id: extra.id,
        concept: extra.concept,
        amount: Number(extra.amount),
        currency: extra.currency,
        include_in_invoice: isInvoiceExtraFlag(extra.include_in_invoice),
        sort_order: extra.sort_order,
      }));
    const hasRealCost =
      isRealCostEnabled(po.customs_exchange_rate, extraCosts.length) ||
      parseRealCostNumber(po.landed_extras_mxn) > 0;
    const vendorInvoiceNumbers = parseStoredVendorInvoiceNumbers(
      po.vendor_invoice_numbers,
      po.vendor_invoice_number,
    );
    const landedCash = derivePersistedLandedCashTotals({
      merchandise_mxn: po.landed_merchandise_mxn,
      extras_mxn: po.landed_extras_mxn,
      invoice_extras_mxn: po.landed_invoice_extras_mxn,
      igi_mxn: computeLinesIgiMxn(
        (po.line_items ?? []).map((line) => ({
          id: line.id,
          quantity: line.quantity,
          received_quantity: line.received_original_quantity,
          vendor_unit_cost:
            line.received_original_unit_total != null
              ? line.received_original_unit_total
              : line.unit_total,
          igi_percentage: line.igi_percentage,
        })),
        po.payment_currency,
        po.customs_exchange_rate,
      ),
      customs_exchange_rate: po.customs_exchange_rate,
    });

    return {
      ...po,
      can_edit_lines: po.general_status === 'Creada',
      can_edit_real_cost: po.general_status !== 'Cancelada',
      is_international_vendor: isInternationalVendor,
      pedimento_number: isInternationalVendor
        ? formatPedimentoForDisplay(po.pedimento_number)
        : null,
      vendor_invoice_number: firstVendorInvoiceNumber(vendorInvoiceNumbers),
      vendor_invoice_numbers: vendorInvoiceNumbers,
      has_real_cost: hasRealCost,
      extra_costs_count: extraCosts.length,
      extra_costs: extraCosts,
      customs_exchange_rate:
        po.customs_exchange_rate == null
          ? null
          : parseRealCostNumber(po.customs_exchange_rate, 0) || null,
      landed_increment_percentage: parseRealCostNumber(po.landed_increment_percentage),
      landed_merchandise_mxn: parseRealCostNumber(po.landed_merchandise_mxn),
      landed_extras_mxn: parseRealCostNumber(po.landed_extras_mxn),
      landed_invoice_extras_mxn: parseRealCostNumber(po.landed_invoice_extras_mxn),
      landed_extras_usd: landedCash.extras_usd,
      landed_total_usd: landedCash.total_usd,
      landed_total_mxn: landedCash.total_mxn,
      landed_igi_mxn: landedCash.igi_mxn,
      landed_igi_usd: landedCash.igi_usd,
      landed_contracted_mxn: landedCash.contracted_mxn,
      landed_contracted_usd: landedCash.contracted_usd,
      landed_invoice_mxn: landedCash.invoice_mxn,
      landed_invoice_usd: landedCash.invoice_usd,
      landed_operating_extras_mxn: landedCash.operating_extras_mxn,
      landed_operating_extras_usd: landedCash.operating_extras_usd,
      payable_total: Number(resolvePurchaseOrderPayableTotal(po).toFixed(2)),
      razon_social: fiscal?.razon_social ?? null,
      sucursal: branch?.code ?? null,
      billing_branch_id: po.billing_branch_id ?? branch?.id ?? null,
      billing_branch: branch
        ? {
            id: branch.id,
            code: branch.code,
            address: branch.address,
            city: branch.city,
            state: branch.state,
            country: branch.country,
            postal_code: branch.postal_code,
            fiscal_configuration_id: branch.fiscal_configuration_id,
          }
        : null,
      line_items: Array.isArray(po.line_items)
        ? po.line_items.map((line) => this.mapLineItemForUi(line))
        : po.line_items,
    };
  }

  private async withLotTree(purchaseOrder: PurchaseOrderBatch) {
    const mapped = this.mapPurchaseOrderLocation(purchaseOrder);
    const lots = await this.lotsService.buildTree(
      purchaseOrder.batches,
      purchaseOrder.line_items,
    );
    return {
      ...mapped,
      batches: lots.batches,
      batches_summary: lots.summary,
    };
  }

  private async recordActivity(input: RecordPurchaseOrderActivityInput): Promise<void> {
    try {
      await this.activityService.record(input);
    } catch (error) {
      console.error('[PO activity] No se pudo guardar el movimiento', error);
    }
  }

  private scheduleDocumentoOriginalRegen(
    orderId: string,
    tenantId: string,
    userId: string,
    context: string,
  ): void {
    void this.refreshDocumentoOriginal(orderId, tenantId, userId, context);
  }

  private async refreshDocumentoOriginal(
    orderId: string,
    tenantId: string,
    userId: string,
    context: string,
  ): Promise<void> {
    try {
      await this.regenerateDocumentoOriginalPreservingLanguage(orderId, tenantId, userId);
    } catch (err) {
      console.error(
        `[PDF] Error regenerating DOCUMENTO_ORIGINAL after ${context}:`,
        err,
      );
    }
  }

  private async getVendorOrFail(vendorId: string, tenantId: string): Promise<Vendor> {
    const vendor = await this.vendorRepository.findOne({
      where: { id: vendorId, tenant_id: tenantId },
    });
    if (!vendor) {
      throw new BadRequestException('Proveedor no encontrado');
    }
    return vendor;
  }

  private normalizePedimento(value?: string | null, allowLegacy = false): string | null {
    if (!allowLegacy) {
      return normalizePedimentoNumber(value);
    }
    const parsed = parsePedimentoNumber(value);
    if (parsed.valid) {
      return parsed.formatted;
    }
    const trimmed = value?.trim() ?? '';
    return trimmed.length ? trimmed : null;
  }

  /** Incluye el día completo cuando `created_to` llega como fecha (YYYY-MM-DD o medianoche). */
  private endOfDay(date: Date): Date {
    const d = new Date(date);
    d.setHours(23, 59, 59, 999);
    return d;
  }

  private applyListFilters(
    query: SelectQueryBuilder<PurchaseOrderBatch>,
    filters: QueryPurchaseOrderDto,
  ): void {
    if (filters.general_status) {
      query.andWhere('po.general_status = :general_status', {
        general_status: filters.general_status,
      });
    }

    if (filters.payment_status) {
      query.andWhere('po.payment_status = :payment_status', {
        payment_status: filters.payment_status,
      });
    }

    if (filters.vendor_id) {
      query.andWhere('po.vendor_id = :vendor_id', { vendor_id: filters.vendor_id });
    }

    if (filters.fiscal_configuration_id) {
      query.andWhere('po.fiscal_configuration_id = :fiscal_configuration_id', {
        fiscal_configuration_id: filters.fiscal_configuration_id,
      });
    }

    if (filters.billing_branch_id) {
      query.andWhere('po.billing_branch_id = :billing_branch_id', {
        billing_branch_id: filters.billing_branch_id,
      });
    }

    if (filters.warehouse_id) {
      query.andWhere('po.warehouse_id = :warehouse_id', { warehouse_id: filters.warehouse_id });
    }

    if (filters.search) {
      const rawSearch = filters.search.trim();
      const search = `%${rawSearch}%`;
      const normalizedSearch = rawSearch.replace(/[\s-]/g, '');
      const normalizedSearchLike = `%${normalizedSearch}%`;
      query.andWhere(
        new Brackets((qb) => {
          qb.where('po.folio = :rawSearch', { rawSearch })
            .orWhere('LOWER(po.folio) LIKE LOWER(:search)', { search })
            .orWhere(
              "LOWER(REPLACE(REPLACE(po.folio, '-', ''), ' ', '')) LIKE LOWER(:normalizedSearchLike)",
              { normalizedSearchLike },
            )
            .orWhere('LOWER(vendor.company_name) LIKE LOWER(:search)', { search })
            .orWhere('LOWER(po.pedimento_number) LIKE LOWER(:search)', { search })
            .orWhere(
              "LOWER(REPLACE(po.pedimento_number, ' ', '')) LIKE LOWER(:normalizedSearchLike)",
              { normalizedSearchLike },
            )
            .orWhere('LOWER(po.vendor_invoice_number) LIKE LOWER(:search)', { search })
            .orWhere('LOWER(CAST(po.vendor_invoice_numbers AS CHAR)) LIKE LOWER(:search)', { search });
        }),
      );
    }

    if (filters.created_from) {
      query.andWhere('po.created_at >= :created_from', {
        created_from: new Date(filters.created_from),
      });
    }

    if (filters.created_to) {
      query.andWhere('po.created_at <= :created_to', {
        created_to: this.endOfDay(new Date(filters.created_to)),
      });
    }
  }

  private emptyCurrencyStats(): PurchaseOrderCurrencyStats {
    const zero = (): PurchaseOrderStatBucket => ({ count: 0, amount: 0 });
    return {
      count: 0,
      amount: 0,
      by_status: { Creada: zero(), Recibida: zero(), Cancelada: zero() },
      by_payment: { Pagado: zero(), Pendiente: zero() },
    };
  }

  private roundMoney(value: number): number {
    return Math.round(value * 100) / 100;
  }

  private async getListStats(
    tenantId: string,
    filters: QueryPurchaseOrderDto,
  ): Promise<PurchaseOrderListStats> {
    const query = this.purchaseOrderBatchRepository
      .createQueryBuilder('po')
      .where('po.tenant_id = :tenantId', { tenantId })
      .leftJoin('po.warehouse', 'warehouse')
      .leftJoin('po.vendor', 'vendor');

    this.applyListFilters(query, filters);

    const rows = await query
      .select("COALESCE(po.payment_currency, 'MXN')", 'currency')
      .addSelect('po.general_status', 'general_status')
      .addSelect('po.payment_status', 'payment_status')
      .addSelect('COUNT(po.id)', 'cnt')
      .addSelect('COALESCE(SUM(po.requested_total), 0)', 'amount')
      .groupBy("COALESCE(po.payment_currency, 'MXN')")
      .addGroupBy('po.general_status')
      .addGroupBy('po.payment_status')
      .getRawMany<{
        currency: string;
        general_status: string;
        payment_status: string;
        cnt: string | number;
        amount: string | number;
      }>();

    const by_currency = {
      MXN: this.emptyCurrencyStats(),
      USD: this.emptyCurrencyStats(),
    };

    for (const row of rows) {
      const currency: PurchaseOrderCurrency = row.currency === 'USD' ? 'USD' : 'MXN';
      const bucket = by_currency[currency];
      const count = Number(row.cnt) || 0;
      const amount = this.roundMoney(Number(row.amount) || 0);

      bucket.count += count;
      bucket.amount = this.roundMoney(bucket.amount + amount);

      const status = row.general_status as keyof PurchaseOrderCurrencyStats['by_status'];
      if (bucket.by_status[status]) {
        bucket.by_status[status].count += count;
        bucket.by_status[status].amount = this.roundMoney(
          bucket.by_status[status].amount + amount,
        );
      }

      const payment = row.payment_status as keyof PurchaseOrderCurrencyStats['by_payment'];
      if (bucket.by_payment[payment]) {
        bucket.by_payment[payment].count += count;
        bucket.by_payment[payment].amount = this.roundMoney(
          bucket.by_payment[payment].amount + amount,
        );
      }
    }

    return {
      count: by_currency.MXN.count + by_currency.USD.count,
      by_currency,
    };
  }

  private resolvePedimentoForVendor(
    vendor: Vendor,
    value?: string | null,
    allowLegacy = false,
  ): string | null {
    const pedimentoNumber = this.normalizePedimento(value, allowLegacy);
    if (pedimentoNumber && vendor.vendor_type !== VendorType.INTERNATIONAL) {
      throw new BadRequestException(
        'El número de pedimento solo aplica a compras de proveedor internacional',
      );
    }
    if (vendor.vendor_type !== VendorType.INTERNATIONAL) {
      return null;
    }
    return pedimentoNumber;
  }

  private buildPaymentSummary(
    purchaseOrder: PurchaseOrderBatch,
    payments: PurchaseOrderPayment[],
  ): {
    amount_paid: number;
    amount_pending: number;
    payment_status: string;
    currency: string;
  } {
    const total = resolvePurchaseOrderPayableTotal(purchaseOrder);
    const amount_paid = payments.reduce(
      (sum, payment) => sum + Number(payment.amount || 0),
      0,
    );
    const amount_pending = Math.max(total - amount_paid, 0);
    const payment_status = amount_pending <= 0 ? 'Pagado' : 'Pendiente';

    return {
      amount_paid: Number(amount_paid.toFixed(2)),
      amount_pending: Number(amount_pending.toFixed(2)),
      payment_status,
      currency: purchaseOrder.payment_currency || 'MXN',
    };
  }

  async getPayments(id: string, tenantId: string): Promise<{
    payments: PurchaseOrderPayment[];
    summary: {
      amount_paid: number;
      amount_pending: number;
      payment_status: string;
      currency: string;
    };
  }> {
    const purchaseOrder = await this.findOne(id, tenantId);
    return this.getPaymentsForOrder(purchaseOrder);
  }

  private async getPaymentsForOrder(purchaseOrder: PurchaseOrderBatch): Promise<{
    payments: PurchaseOrderPayment[];
    summary: {
      amount_paid: number;
      amount_pending: number;
      payment_status: string;
      currency: string;
    };
  }> {
    const payments = await this.purchaseOrderPaymentRepository.find({
      where: {
        purchase_order_batch_id: purchaseOrder.id,
        tenant_id: purchaseOrder.tenant_id,
      },
      order: { payment_date: 'DESC', created_at: 'DESC' },
    });

    const summary = this.buildPaymentSummary(purchaseOrder, payments);
    return { payments, summary };
  }

  async createPayment(
    purchaseOrderId: string,
    dto: CreatePurchaseOrderPaymentDto,
    tenantId: string,
    userId: string,
  ): Promise<{
    payment: PurchaseOrderPayment | null;
    summary: {
      amount_paid: number;
      amount_pending: number;
      payment_status: string;
      currency: string;
    };
    credit_created: { amount: number; currency: string; balance_after: number } | null;
  }> {
    const purchaseOrder = await this.findOne(purchaseOrderId, tenantId);

    if (purchaseOrder.general_status === 'Cancelada') {
      throw new BadRequestException('No se pueden registrar pagos en una orden cancelada');
    }

    if (purchaseOrder.payment_currency !== dto.currency) {
      throw new BadRequestException(
        `La moneda del pago debe ser ${purchaseOrder.payment_currency}`,
      );
    }

    const existingPayments = await this.purchaseOrderPaymentRepository.find({
      where: {
        purchase_order_batch_id: purchaseOrderId,
        tenant_id: tenantId,
      },
    });
    const currentSummary = this.buildPaymentSummary(purchaseOrder, existingPayments);

    const split = splitVendorPayment(Number(dto.amount), currentSummary.amount_pending);
    const currency = normalizeVendorCreditCurrency(dto.currency);

    let payment: PurchaseOrderPayment | null = null;
    if (split.applied > 0) {
      payment = this.purchaseOrderPaymentRepository.create({
        tenant_id: tenantId,
        purchase_order_batch_id: purchaseOrderId,
        payment_date: new Date(dto.payment_date),
        amount: split.applied,
        currency: dto.currency,
        payment_method: dto.payment_method,
        reference_number: dto.reference_number,
        notes: dto.notes,
        created_by: userId,
      });
      await this.purchaseOrderPaymentRepository.save(payment);
    }

    const updatedPayments = payment ? [...existingPayments, payment] : existingPayments;
    const updatedSummary = this.buildPaymentSummary(purchaseOrder, updatedPayments);
    purchaseOrder.payment_status = updatedSummary.payment_status;
    purchaseOrder.updated_by = userId;
    await this.purchaseOrderBatchRepository.save(purchaseOrder);

    const creditCreated = await this.vendorCreditLedger.recordCredit({
      tenantId,
      vendorId: purchaseOrder.vendor_id,
      userId,
      amount: split.credit,
      currency,
      purchaseOrderId: purchaseOrder.id,
      purchaseOrderPaymentId: payment?.id ?? null,
      notes: purchaseOrder.folio
        ? `Excedente de ${purchaseOrder.folio}`
        : 'Excedente de pago',
    });

    return { payment, summary: updatedSummary, credit_created: creditCreated };
  }

  async deletePayment(
    purchaseOrderId: string,
    paymentId: string,
    tenantId: string,
    userId: string,
  ): Promise<{
    success: true;
    id: string;
    summary: {
      amount_paid: number;
      amount_pending: number;
      payment_status: string;
      currency: string;
    };
  }> {
    const purchaseOrder = await this.findOne(purchaseOrderId, tenantId);

    const payment = await this.purchaseOrderPaymentRepository.findOne({
      where: {
        id: paymentId,
        purchase_order_batch_id: purchaseOrderId,
        tenant_id: tenantId,
      },
    });

    if (!payment) {
      throw new NotFoundException(`Pago no encontrado: ${paymentId}`);
    }

    await this.vendorCreditLedger.assertPaymentVoidable(tenantId, paymentId);
    await this.purchaseOrderPaymentRepository.remove(payment);
    await this.vendorCreditLedger.voidByPayment(tenantId, userId, paymentId);

    const paymentData = await this.getPaymentsForOrder(purchaseOrder);
    purchaseOrder.payment_status = paymentData.summary.payment_status;
    purchaseOrder.updated_by = userId;
    await this.purchaseOrderBatchRepository.save(purchaseOrder);

    await this.recordActivity({
      tenantId,
      purchaseOrderId,
      type: PURCHASE_ORDER_MOVEMENT_TYPES.PAYMENT_DELETED,
      actorId: userId,
      description: `Se eliminó un pago de ${Number(payment.amount).toFixed(2)} ${payment.currency}.`,
      metadata: {
        payment_id: paymentId,
        amount: Number(payment.amount).toFixed(2),
        currency: payment.currency,
        payment_method: payment.payment_method,
      },
    });

    return {
      success: true,
      id: paymentId,
      summary: paymentData.summary,
    };
  }

  /**
   * Receive a purchase order and create inventory batches
   */
  async receive(
    id: string,
    dto: ReceivePurchaseOrderDto,
    tenantId: string,
    userId: string,
  ): Promise<PurchaseOrderBatch> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const purchaseOrder = await this.findOne(id, tenantId);

      if (purchaseOrder.general_status === 'Recibida') {
        return purchaseOrder;
      }

      // Ruta vieja de recepción: solo sirve para OC que traen almacén.
      if (!purchaseOrder.warehouse_id) {
        throw new BadRequestException('Recibe esta orden desde Recepción: ahí eliges el almacén de cada producto');
      }

      if (purchaseOrder.general_status !== 'Creada') {
        throw new BadRequestException(
          `No se puede recibir la orden de compra. Estado actual: ${purchaseOrder.general_status}`,
        );
      }

      // Calculate received totals
      let received_subtotal = 0;
      let received_iva_total = 0;
      let received_ieps_total = 0;

      // Update line items with received data
      for (const receivedItem of dto.received_items) {
        const lineItem = purchaseOrder.line_items.find(
          (li) => li.id === receivedItem.line_item_id,
        );

        if (!lineItem) {
          throw new NotFoundException(
            `Línea no encontrada: ${receivedItem.line_item_id}`,
          );
        }

        // Set received original data
        lineItem.received_original_product_id = receivedItem.product_id;
        // received_original_uom_id referencia uom_catalog.id (no product_uoms.id)
        const productUomIdForLine = await this.unitConversionService.getProductUomId(
          receivedItem.product_uom_id,
          receivedItem.product_id,
        );
        const productUomRow = await this.dataSource.getRepository(ProductUoM).findOne({
          where: { id: productUomIdForLine },
        });
        lineItem.product_uom_id = productUomIdForLine;
        lineItem.received_original_uom_id =
          productUomRow?.uom_catalog_id || receivedItem.product_uom_id;
        lineItem.received_original_quantity = receivedItem.quantity;
        lineItem.received_original_unit_total = roundPoUnitCost(receivedItem.unit_total);
        lineItem.received_original_iva_percentage = receivedItem.iva_percentage;
        lineItem.received_original_iva_unit = receivedItem.iva_unit;
        lineItem.received_original_ieps_percentage = receivedItem.ieps_percentage;
        lineItem.received_original_ieps_unit = receivedItem.ieps_unit;
        Object.assign(
          lineItem,
          computeReceivedLineBreakdown(
            Number(receivedItem.quantity),
            Number(receivedItem.unit_total),
            Number(receivedItem.iva_percentage || 0),
            Number(receivedItem.ieps_percentage || 0),
          ),
        );

        // Convert to base unit
        const convertedQuantity = await this.unitConversionService.convertToBaseUnit(
          receivedItem.quantity,
          productUomIdForLine,
          receivedItem.product_id,
        );
        const baseUomId = await this.unitConversionService.getBaseUom(
          receivedItem.product_id,
        );

        lineItem.received_converted_quantity = convertedQuantity;
        lineItem.received_converted_uom_id = baseUomId;
        lineItem.updated_by = userId;

        await queryRunner.manager.save(PurchaseOrderBatchDetail, lineItem);

        // Calculate received totals
        const receivedBreakdown = computeReceivedLineBreakdown(
          Number(receivedItem.quantity),
          Number(receivedItem.unit_total),
          Number(receivedItem.iva_percentage || 0),
          Number(receivedItem.ieps_percentage || 0),
        );

        received_subtotal += receivedBreakdown.received_line_subtotal;
        received_iva_total += receivedBreakdown.received_line_iva;
        received_ieps_total += receivedBreakdown.received_line_ieps;

        // Create inventory batch
        const batchNumber = await this.batchNumberGenerator.generateBatchNumber(
          purchaseOrder.warehouse_id,
          tenantId,
          queryRunner.manager,
        );

        const batch = this.inventoryBatchRepository.create({
          id: uuidv4(),
          tenant_id: tenantId,
          batch_number: batchNumber,
          warehouse_id: purchaseOrder.warehouse_id,
          product_id: receivedItem.product_id,
          uom_id: baseUomId,
          initial_quantity: convertedQuantity,
          available_quantity: convertedQuantity,
          purchase_order_batch_id: purchaseOrder.id,
          purchase_order_detail_id: lineItem.id,
          created_by: userId,
        });

        await queryRunner.manager.save(batch);
      }

      // Update purchase order with received totals
      purchaseOrder.received_subtotal = received_subtotal;
      purchaseOrder.received_iva_total = received_iva_total;
      purchaseOrder.received_ieps_total = received_ieps_total;
      purchaseOrder.received_total = received_subtotal + received_iva_total + received_ieps_total;
      purchaseOrder.general_status = 'Recibida';
      purchaseOrder.updated_by = userId;
      await queryRunner.manager.update(
        PurchaseOrderBatch,
        { id: purchaseOrder.id },
        {
          received_subtotal: purchaseOrder.received_subtotal,
          received_iva_total: purchaseOrder.received_iva_total,
          received_ieps_total: purchaseOrder.received_ieps_total,
          received_total: purchaseOrder.received_total,
          general_status: 'Recibida',
          updated_by: userId,
        },
      );

      await queryRunner.commitTransaction();
      await this.realCostService.recalculateIfEnabled(tenantId, id);
      await this.recordActivity({
        tenantId,
        purchaseOrderId: id,
        type: PURCHASE_ORDER_MOVEMENT_TYPES.STATUS_CHANGED,
        actorId: userId,
        description: 'La orden pasó de Creada a Recibida.',
        changes: compactActivityChanges([
          activityChange('general_status', 'Estatus', 'Creada', 'Recibida'),
        ]),
        metadata: { received_items: dto.received_items.length },
      });
      return this.findOne(id, tenantId);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Actualiza solo las notas sin reemplazar líneas ni cabecera.
   */
  async updateNotes(
    id: string,
    dto: UpdatePurchaseOrderNotesDto,
    tenantId: string,
    userId: string,
  ): Promise<PurchaseOrderBatch> {
    const purchaseOrder = await this.findOne(id, tenantId);

    if (purchaseOrder.general_status === 'Cancelada') {
      throw new BadRequestException('No se pueden editar notas de una orden cancelada');
    }

    const previousNotes = purchaseOrder.notes ?? null;
    const nextNotes = dto.notes?.trim() ? dto.notes.trim() : null;
    await this.purchaseOrderBatchRepository.update(
      { id, tenant_id: tenantId },
      { notes: nextNotes, updated_by: userId },
    );

    const changes = compactActivityChanges([
      activityChange('notes', 'Notas', previousNotes, nextNotes),
    ]);
    if (changes.length) {
      await this.recordActivity({
        tenantId,
        purchaseOrderId: id,
        type: PURCHASE_ORDER_MOVEMENT_TYPES.NOTES_UPDATED,
        actorId: userId,
        description: 'Se actualizaron las notas de la orden.',
        changes,
      });
    }

    await this.refreshDocumentoOriginal(id, tenantId, userId, 'update notes');
    return this.findOne(id, tenantId);
  }

  /**
   * Actualiza el número de pedimento. Solo si el proveedor es internacional.
   */
  async updatePedimento(
    id: string,
    dto: UpdatePurchaseOrderPedimentoDto,
    tenantId: string,
    userId: string,
  ): Promise<PurchaseOrderBatch> {
    const purchaseOrder = await this.findOne(id, tenantId);

    if (purchaseOrder.general_status === 'Cancelada') {
      throw new BadRequestException(
        'No se puede editar el pedimento de una orden cancelada',
      );
    }

    const vendor = await this.getVendorOrFail(purchaseOrder.vendor_id, tenantId);
    const pedimentoNumber = this.resolvePedimentoForVendor(
      vendor,
      dto.pedimento_number,
    );

    const previousPedimento = purchaseOrder.pedimento_number ?? null;
    await this.purchaseOrderBatchRepository.update(
      { id, tenant_id: tenantId },
      { pedimento_number: pedimentoNumber, updated_by: userId },
    );

    const changes = compactActivityChanges([
      activityChange('pedimento_number', 'Pedimento', previousPedimento, pedimentoNumber),
    ]);
    if (changes.length) {
      await this.recordActivity({
        tenantId,
        purchaseOrderId: id,
        type: PURCHASE_ORDER_MOVEMENT_TYPES.PEDIMENTO_UPDATED,
        actorId: userId,
        description: 'Se actualizó el pedimento.',
        changes,
      });
    }

    return this.findOne(id, tenantId);
  }

  /**
   * Actualiza el número de factura del proveedor. Creada y Recibida.
   */
  async updateVendorInvoice(
    id: string,
    dto: UpdatePurchaseOrderVendorInvoiceDto,
    tenantId: string,
    userId: string,
  ): Promise<PurchaseOrderBatch> {
    const purchaseOrder = await this.findOne(id, tenantId);

    if (purchaseOrder.general_status === 'Cancelada') {
      throw new BadRequestException(
        'No se puede editar la factura de proveedor de una orden cancelada',
      );
    }

    const vendorInvoiceNumbers = resolveVendorInvoiceInput(dto) ?? [];
    const previousInvoices = parseStoredVendorInvoiceNumbers(
      purchaseOrder.vendor_invoice_numbers,
      purchaseOrder.vendor_invoice_number,
    );
    await this.purchaseOrderBatchRepository.update(
      { id, tenant_id: tenantId },
      {
        vendor_invoice_number: firstVendorInvoiceNumber(vendorInvoiceNumbers),
        vendor_invoice_numbers: vendorInvoiceNumbers,
        updated_by: userId,
      },
    );

    const changes = compactActivityChanges([
      activityChange(
        'vendor_invoice_number',
        'Factura de proveedor',
        formatVendorInvoiceNumbers(previousInvoices),
        formatVendorInvoiceNumbers(vendorInvoiceNumbers),
      ),
    ]);
    if (changes.length) {
      await this.recordActivity({
        tenantId,
        purchaseOrderId: id,
        type: PURCHASE_ORDER_MOVEMENT_TYPES.VENDOR_INVOICE_UPDATED,
        actorId: userId,
        description: vendorInvoiceNumbers.length > 1
          ? 'Se actualizaron las facturas de proveedor.'
          : 'Se actualizó la factura de proveedor.',
        changes,
      });
    }

    await this.refreshDocumentoOriginal(id, tenantId, userId, 'update vendor invoice');
    return this.findOne(id, tenantId);
  }

  /**
   * Reemplaza el tab de costo real (T.C. de aduana + gastos libres + IGI).
   */
  async updateRealCost(
    id: string,
    dto: UpdatePurchaseOrderRealCostDto,
    tenantId: string,
    userId: string,
  ): Promise<any> {
    await this.realCostService.updateRealCost(id, dto, tenantId, userId);
    return this.findOne(id, tenantId);
  }

  /**
   * Cancel a purchase order
   */
  async cancel(
    id: string,
    tenantId: string,
    userId: string,
    reason?: string | null,
  ): Promise<PurchaseOrderBatch> {
    await this.reversalService.cancel(id, tenantId, userId, reason);
    return this.findOne(id, tenantId);
  }

  async reopen(id: string, tenantId: string, userId: string): Promise<PurchaseOrderBatch> {
    await this.reversalService.reopen(id, tenantId, userId);
    return this.findOne(id, tenantId);
  }

  async reopenForAdditionalReceipt(
    id: string,
    tenantId: string,
    userId: string,
  ): Promise<PurchaseOrderBatch> {
    await this.reversalService.reopenForAdditionalReceipt(id, tenantId, userId);
    return this.findOne(id, tenantId);
  }

  async closeAdditionalReceipt(
    id: string,
    tenantId: string,
    userId: string,
  ): Promise<PurchaseOrderBatch> {
    await this.reversalService.closeAdditionalReceipt(id, tenantId, userId);
    return this.findOne(id, tenantId);
  }

  private assertLineOpenForEdit(lineItem: PurchaseOrderBatchDetail): void {
    if (Number(lineItem.received_original_quantity || 0) > 0) {
      throw new BadRequestException(
        'Esta línea ya tiene mercancía recibida. Agrega un producto nuevo para el siguiente ingreso.',
      );
    }
  }

  async correctReceipt(
    id: string,
    dto: CorrectPurchaseReceiptDto,
    tenantId: string,
    userId: string,
  ): Promise<PurchaseOrderBatch> {
    await this.reversalService.correctReceipt(id, dto, tenantId, userId);
    return this.findOne(id, tenantId);
  }

  /**
   * Full replace of purchase order (same body shape as {@link create}): header + all line items.
   * Deletes existing lines and inserts the new list; recalculates requested_* totals.
   * Only when {@link PurchaseOrderBatch.general_status} is Creada. Folio and id are preserved.
   */
  async replacePurchaseOrder(
    id: string,
    dto: CreatePurchaseOrderDto,
    tenantId: string,
    userId: string,
  ): Promise<PurchaseOrderBatch> {
    const existing = await this.findOne(id, tenantId);

    if (existing.general_status !== 'Creada') {
      throw new BadRequestException(
        `No se puede reemplazar la orden de compra con estado: ${existing.general_status}`,
      );
    }

    const billingBranchId = await this.resolveOrderBranch(tenantId, dto);

    const vendor = await this.getVendorOrFail(dto.vendor_id, tenantId);
    const pedimentoNumber = this.resolvePedimentoForVendor(
      vendor,
      dto.pedimento_number !== undefined
        ? dto.pedimento_number
        : existing.pedimento_number,
      dto.pedimento_number === undefined,
    );
    const vendorInvoiceNumbers =
      resolveVendorInvoiceInput(dto) ??
      parseStoredVendorInvoiceNumbers(existing.vendor_invoice_numbers, existing.vendor_invoice_number);
    const vendorInvoiceNumber = firstVendorInvoiceNumber(vendorInvoiceNumbers);

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      await queryRunner.manager.delete(PurchaseOrderBatchDetail, {
        purchase_order_batch_id: id,
      });

      const totals = await this.insertLineItemsForPurchaseOrder(
        queryRunner,
        id,
        dto.vendor_id,
        dto.line_items,
        userId,
        dto.payment_currency,
        dto.fiscal_configuration_id,
        tenantId,
      );

      const batch = await queryRunner.manager.findOne(PurchaseOrderBatch, {
        where: { id, tenant_id: tenantId },
      });
      if (!batch) {
        throw new NotFoundException(`Orden de compra no encontrada: ${id}`);
      }

      // Cambió de razón social: toma el folio que sigue en la nueva.
      if (batch.fiscal_configuration_id !== dto.fiscal_configuration_id && (await foliosPerCompany(queryRunner.manager, tenantId))) {
        batch.folio = await this.folioGenerator.generateFolio(tenantId, dto.fiscal_configuration_id);
      }
      batch.fiscal_configuration_id = dto.fiscal_configuration_id;
      batch.billing_branch_id = billingBranchId;
      batch.warehouse_id = dto.warehouse_id || null;
      batch.vendor_id = dto.vendor_id;
      batch.expected_delivery_date = new Date(dto.expected_delivery_date);
      if (dto.payment_status !== undefined) {
        batch.payment_status = dto.payment_status;
      }
      batch.payment_currency = totals.payment_currency;
      if (dto.notes !== undefined) {
        batch.notes = dto.notes;
      }
      batch.pedimento_number = pedimentoNumber;
      batch.vendor_invoice_number = vendorInvoiceNumber;
      batch.vendor_invoice_numbers = vendorInvoiceNumbers;
      batch.requested_subtotal = totals.requested_subtotal;
      batch.requested_iva_total = totals.requested_iva_total;
      batch.requested_ieps_total = totals.requested_ieps_total;
      batch.requested_total =
        totals.requested_subtotal +
        totals.requested_iva_total +
        totals.requested_ieps_total;
      batch.updated_by = userId;

      await queryRunner.manager.save(batch);

      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }

    const replaceChanges = compactActivityChanges([
      activityChange('vendor_id', 'Proveedor', existing.vendor_id, dto.vendor_id),
      activityChange('billing_branch_id', 'Sucursal', existing.billing_branch_id, billingBranchId),
      activityChange(
        'fiscal_configuration_id',
        'Razón social',
        existing.fiscal_configuration_id,
        dto.fiscal_configuration_id,
      ),
      activityChange(
        'payment_currency',
        'Moneda',
        existing.payment_currency,
        dto.payment_currency || existing.payment_currency,
      ),
      activityChange('notes', 'Notas', existing.notes, dto.notes ?? existing.notes),
      activityChange(
        'pedimento_number',
        'Pedimento',
        existing.pedimento_number,
        pedimentoNumber,
      ),
      activityChange(
        'vendor_invoice_number',
        'Factura de proveedor',
        formatVendorInvoiceNumbers(
          parseStoredVendorInvoiceNumbers(existing.vendor_invoice_numbers, existing.vendor_invoice_number),
        ),
        formatVendorInvoiceNumbers(vendorInvoiceNumbers),
      ),
      activityChange(
        'line_items_count',
        'Productos',
        existing.line_items?.length ?? 0,
        dto.line_items?.length ?? 0,
      ),
    ]);
    await this.recordActivity({
      tenantId,
      purchaseOrderId: id,
      type: PURCHASE_ORDER_MOVEMENT_TYPES.HEADER_REPLACED,
      actorId: userId,
      description: 'Se reemplazó la cabecera y las líneas de la orden.',
      changes: replaceChanges,
    });

    this.regenerateDocumentoOriginalPreservingLanguage(id, tenantId, userId).catch((err) => {
      console.error(
        '[PDF] Error regenerating DOCUMENTO_ORIGINAL after full PO replace:',
        err,
      );
    });

    await this.realCostService.recalculateIfEnabled(tenantId, id);
    return this.findOne(id, tenantId);
  }

  /**
   * Append one line item to an existing purchase order (only Creada). Recalculates requested_* totals.
   */
  async addLineItem(
    orderId: string,
    dto: CreateLineItemDto,
    tenantId: string,
    userId: string,
  ): Promise<PurchaseOrderBatch> {
    const purchaseOrder = await this.findOne(orderId, tenantId);

    if (purchaseOrder.general_status !== 'Creada') {
      throw new BadRequestException(
        `No se puede agregar una línea a la orden de compra con estado: ${purchaseOrder.general_status}`,
      );
    }

    const poCurrency = this.normalizeCurrency(purchaseOrder.payment_currency) || 'MXN';
    const taxPolicy = await loadFiscalTaxPolicy(
      this.dataSource,
      purchaseOrder.fiscal_configuration_id,
      tenantId,
    );
    const taxes = clampTaxPercentages(
      Number(dto.iva_percentage || 0),
      Number(dto.ieps_percentage || 0),
      taxPolicy,
    );
    const iva_percentage = taxes.ivaPercentage;
    const ieps_percentage = taxes.iepsPercentage;
    const unitTotal = roundPoUnitCost(dto.unit_total);
    const breakdown = computeRequestedLineBreakdown(
      Number(dto.quantity),
      unitTotal,
      iva_percentage,
      ieps_percentage,
    );

    const productUomId = await this.unitConversionService.getProductUomId(
      dto.uom_id,
      dto.product_id,
    );

    const lineCurrency = this.normalizeCurrency(dto.currency);
    if (lineCurrency && lineCurrency !== poCurrency) {
      this.throwLineCurrencyMismatch(lineCurrency, poCurrency);
    }

    const detail = this.purchaseOrderDetailRepository.create({
      id: uuidv4(),
      purchase_order_batch_id: purchaseOrder.id,
      product_id: dto.product_id,
      product_uom_id: productUomId,
      quantity: dto.quantity,
      unit_total: unitTotal,
      iva_percentage,
      ieps_percentage,
      notes: dto.notes?.trim() || null,
      ...breakdown,
      created_by: userId,
    });

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      await this.ensureVendorCostFromPoLine(queryRunner, {
        vendorId: purchaseOrder.vendor_id,
        productId: dto.product_id,
        productUomId,
        unitTotal,
        ivaPercentage: iva_percentage,
        iepsPercentage: ieps_percentage,
        currency: poCurrency,
      });
      await queryRunner.manager.save(detail);
      await this.persistRequestedTotalsWithRunner(
        queryRunner,
        orderId,
        tenantId,
        userId,
      );
      await queryRunner.commitTransaction();
    } catch (e) {
      await queryRunner.rollbackTransaction();
      throw e;
    } finally {
      await queryRunner.release();
    }

    await this.realCostService.recalculateIfEnabled(tenantId, orderId);
    this.scheduleDocumentoOriginalRegen(orderId, tenantId, userId, 'add line item');
    const addedName =
      (purchaseOrder.line_items || []).find((line) => line.product_id === dto.product_id)
        ?.product?.name ?? dto.product_id;
    await this.recordActivity({
      tenantId,
      purchaseOrderId: orderId,
      type: PURCHASE_ORDER_MOVEMENT_TYPES.LINE_ADDED,
      actorId: userId,
      description: `Se agregó ${addedName}: ${dto.quantity} × ${unitTotal}, IVA ${iva_percentage}%.`,
      metadata: {
        product_id: dto.product_id,
        quantity: dto.quantity,
        unit_total: unitTotal,
        iva_percentage,
        ieps_percentage,
      },
    });
    return this.findOne(orderId, tenantId);
  }

  /**
   * Requested totals from line items (same rules as {@link create}).
   */
  private computeRequestedTotalsFromLineItems(
    details: PurchaseOrderBatchDetail[],
  ): {
    requested_subtotal: number;
    requested_iva_total: number;
    requested_ieps_total: number;
    requested_total: number;
  } {
    let requested_subtotal = 0;
    let requested_iva_total = 0;
    let requested_ieps_total = 0;

    for (const d of details) {
      const breakdown = computeRequestedLineBreakdown(
        Number(d.quantity),
        Number(d.unit_total),
        Number(d.iva_percentage || 0),
        Number(d.ieps_percentage || 0),
      );
      const pick = (value: unknown, fallback: number) => {
        const n = Number(value);
        return Number.isFinite(n) ? this.roundMoney(n) : fallback;
      };
      requested_subtotal += pick(d.line_subtotal, breakdown.line_subtotal);
      requested_iva_total += pick(d.line_iva, breakdown.line_iva);
      requested_ieps_total += pick(d.line_ieps, breakdown.line_ieps);
    }

    return {
      requested_subtotal,
      requested_iva_total,
      requested_ieps_total,
      requested_total:
        requested_subtotal + requested_iva_total + requested_ieps_total,
    };
  }

  private async persistRequestedTotalsWithRunner(
    qr: QueryRunner,
    purchaseOrderId: string,
    tenantId: string,
    userId: string,
  ): Promise<void> {
    const details = await qr.manager.find(PurchaseOrderBatchDetail, {
      where: { purchase_order_batch_id: purchaseOrderId },
    });
    const totals = this.computeRequestedTotalsFromLineItems(details);
    const batch = await qr.manager.findOne(PurchaseOrderBatch, {
      where: { id: purchaseOrderId, tenant_id: tenantId },
    });
    if (!batch) {
      throw new NotFoundException(`Orden de compra no encontrada: ${purchaseOrderId}`);
    }
    batch.requested_subtotal = totals.requested_subtotal;
    batch.requested_iva_total = totals.requested_iva_total;
    batch.requested_ieps_total = totals.requested_ieps_total;
    batch.requested_total = totals.requested_total;
    batch.updated_by = userId;
    await qr.manager.save(batch);
  }

  /**
   * Recalcula IVA/IEPS unitario y desglose persistido de la línea.
   */
  private applyLineTaxesFromPercentages(lineItem: PurchaseOrderBatchDetail): void {
    Object.assign(
      lineItem,
      computeRequestedLineBreakdown(
        Number(lineItem.quantity),
        Number(lineItem.unit_total),
        Number(lineItem.iva_percentage || 0),
        Number(lineItem.ieps_percentage || 0),
      ),
    );
  }

  /**
   * Update a line item (UOM must belong to the line product via product_uoms).
   * Updates requested_* totals on the purchase order header.
   */
  async updateLineItem(
    orderId: string,
    lineItemId: string,
    dto: UpdateLineItemDto,
    tenantId: string,
    userId: string,
  ): Promise<PurchaseOrderBatch> {
    const purchaseOrder = await this.findOne(orderId, tenantId);

    if (purchaseOrder.general_status !== 'Creada') {
      throw new BadRequestException(
        `No se puede actualizar la línea de la orden de compra con estado: ${purchaseOrder.general_status}`,
      );
    }

    const lineItem = await this.purchaseOrderDetailRepository.findOne({
      where: { id: lineItemId, purchase_order_batch_id: orderId },
    });

    if (!lineItem) {
      throw new NotFoundException(`Línea no encontrada: ${lineItemId}`);
    }
    this.assertLineOpenForEdit(lineItem);

    const productName =
      (purchaseOrder.line_items || []).find((line) => line.id === lineItemId)?.product
        ?.name ?? lineItem.product_id;
    const before = {
      quantity: lineItem.quantity,
      unit_total: lineItem.unit_total,
      iva_percentage: lineItem.iva_percentage,
      ieps_percentage: lineItem.ieps_percentage,
      product_uom_id: lineItem.product_uom_id,
      notes: lineItem.notes,
    };

    if (dto.uom_id !== undefined) {
      lineItem.product_uom_id = await this.unitConversionService.getProductUomId(
        dto.uom_id,
        lineItem.product_id,
      );
    }
    if (dto.quantity !== undefined) {
      lineItem.quantity = dto.quantity;
    }
    if (dto.unit_total !== undefined) {
      lineItem.unit_total = roundPoUnitCost(dto.unit_total);
    }
    const taxPolicy = await loadFiscalTaxPolicy(
      this.dataSource,
      purchaseOrder.fiscal_configuration_id,
      tenantId,
    );
    if (dto.iva_percentage !== undefined) {
      lineItem.iva_percentage = clampTaxPercentages(
        Number(dto.iva_percentage || 0),
        0,
        taxPolicy,
      ).ivaPercentage;
    } else if (!taxPolicy.ivaEnabled) {
      lineItem.iva_percentage = 0;
    }
    if (dto.ieps_percentage !== undefined) {
      lineItem.ieps_percentage = clampTaxPercentages(
        0,
        Number(dto.ieps_percentage || 0),
        taxPolicy,
      ).iepsPercentage;
    } else if (!taxPolicy.iepsEnabled) {
      lineItem.ieps_percentage = 0;
    }
    if (dto.notes !== undefined) {
      lineItem.notes = dto.notes?.trim() || null;
    }

    const qty = Number(lineItem.quantity);
    if (qty <= 0 || !Number.isFinite(qty)) {
      throw new BadRequestException('La cantidad debe ser un número positivo');
    }

    this.applyLineTaxesFromPercentages(lineItem);
    lineItem.updated_by = userId;

    const poCurrency = this.normalizeCurrency(purchaseOrder.payment_currency) || 'MXN';

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      await this.ensureVendorCostFromPoLine(queryRunner, {
        vendorId: purchaseOrder.vendor_id,
        productId: lineItem.product_id,
        productUomId: lineItem.product_uom_id,
        unitTotal: Number(lineItem.unit_total),
        ivaPercentage: Number(lineItem.iva_percentage || 0),
        iepsPercentage: Number(lineItem.ieps_percentage || 0),
        currency: poCurrency,
      });
      await queryRunner.manager.save(PurchaseOrderBatchDetail, lineItem);
      await this.persistRequestedTotalsWithRunner(
        queryRunner,
        orderId,
        tenantId,
        userId,
      );
      await queryRunner.commitTransaction();
    } catch (e) {
      await queryRunner.rollbackTransaction();
      throw e;
    } finally {
      await queryRunner.release();
    }

    await this.realCostService.recalculateIfEnabled(tenantId, orderId);
    this.scheduleDocumentoOriginalRegen(orderId, tenantId, userId, 'update line item');
    const changes = compactActivityChanges([
      activityChange('quantity', 'Cantidad', before.quantity, lineItem.quantity),
      activityChange('unit_total', 'Costo unitario', before.unit_total, lineItem.unit_total),
      activityChange('iva_percentage', 'IVA %', before.iva_percentage, lineItem.iva_percentage),
      activityChange('ieps_percentage', 'IEPS %', before.ieps_percentage, lineItem.ieps_percentage),
      activityChange('product_uom_id', 'Unidad', before.product_uom_id, lineItem.product_uom_id),
      activityChange('notes', 'Nota', before.notes, lineItem.notes),
    ]);
    if (changes.length) {
      await this.recordActivity({
        tenantId,
        purchaseOrderId: orderId,
        type: PURCHASE_ORDER_MOVEMENT_TYPES.LINE_UPDATED,
        actorId: userId,
        description: `Se actualizó ${productName}.`,
        changes,
        metadata: { line_item_id: lineItemId, product_id: lineItem.product_id },
      });
    }
    return this.findOne(orderId, tenantId);
  }

  /**
   * Remove a line item and refresh requested_* totals on the header.
   */
  async removeLineItem(
    orderId: string,
    lineItemId: string,
    tenantId: string,
    userId: string,
  ): Promise<PurchaseOrderBatch> {
    const purchaseOrder = await this.findOne(orderId, tenantId);

    if (purchaseOrder.general_status !== 'Creada') {
      throw new BadRequestException(
        `No se puede eliminar la línea de la orden de compra con estado: ${purchaseOrder.general_status}`,
      );
    }

    const lineItem = await this.purchaseOrderDetailRepository.findOne({
      where: { id: lineItemId, purchase_order_batch_id: orderId },
    });

    if (!lineItem) {
      throw new NotFoundException(`Línea no encontrada: ${lineItemId}`);
    }
    this.assertLineOpenForEdit(lineItem);

    const productName =
      (purchaseOrder.line_items || []).find((line) => line.id === lineItemId)?.product
        ?.name ?? lineItem.product_id;

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      await queryRunner.manager.remove(PurchaseOrderBatchDetail, lineItem);
      await this.persistRequestedTotalsWithRunner(
        queryRunner,
        orderId,
        tenantId,
        userId,
      );
      await queryRunner.commitTransaction();
    } catch (e) {
      await queryRunner.rollbackTransaction();
      throw e;
    } finally {
      await queryRunner.release();
    }

    await this.realCostService.recalculateIfEnabled(tenantId, orderId);
    this.scheduleDocumentoOriginalRegen(orderId, tenantId, userId, 'remove line item');
    await this.recordActivity({
      tenantId,
      purchaseOrderId: orderId,
      type: PURCHASE_ORDER_MOVEMENT_TYPES.LINE_REMOVED,
      actorId: userId,
      description: `Se eliminó ${productName} (${Number(lineItem.quantity)} × ${Number(lineItem.unit_total)}, IVA ${Number(lineItem.iva_percentage)}%).`,
      metadata: {
        line_item_id: lineItemId,
        product_id: lineItem.product_id,
        quantity: lineItem.quantity,
        unit_total: lineItem.unit_total,
        iva_percentage: lineItem.iva_percentage,
      },
    });
    return this.findOne(orderId, tenantId);
  }
  /**
   * Regenerate DOCUMENTO_ORIGINAL for a purchase order
   */
  async regenerateDocumentoOriginal(
    id: string,
    tenantId: string,
    userId: string,
    language: PurchaseOrderDocumentLanguage,
    keepPrevious = false,
  ): Promise<{ success: boolean; message: string; document_language: PurchaseOrderDocumentLanguage; keep_previous: boolean }> {
    try {
      const purchaseOrder = await this.findOne(id, tenantId);

      if (!keepPrevious) {
        await this.deleteDocumentsByType(
          id,
          PurchaseOrderService.DOC_TYPE_DOCUMENTO_ORIGINAL,
        );
      }

      // Generate new PDF
      let pdfBuffer: Buffer;
      let s3Key: string;

      try {
        pdfBuffer = await this.pdfService.generatePdf(purchaseOrder, language);
        const uploadResult = await this.pdfService.uploadPdfToS3(
          purchaseOrder,
          pdfBuffer,
          'DOCUMENTO_ORIGINAL',
        );
        s3Key = uploadResult.s3Key;
      } catch (s3Error) {
        console.error('[PDF] S3 upload failed:', s3Error);
        throw s3Error; // Throw the error so we can see what's wrong
      }

      // Create new document record
      await this.documentsService.uploadDocument(
        id,
        PurchaseOrderService.DOC_TYPE_DOCUMENTO_ORIGINAL,
        `DOCUMENTO_ORIGINAL_${purchaseOrder.folio}_${language}.pdf`,
        s3Key,
        pdfBuffer.length,
        'application/pdf',
        userId,
        language,
      );

      return {
        success: true,
        message: 'DOCUMENTO_ORIGINAL regenerado exitosamente',
        document_language: language,
        keep_previous: keepPrevious,
      };
    } catch (error) {
      console.error('[PDF] Error regenerating DOCUMENTO_ORIGINAL:', error);
      throw error;
    }
  }

  /**
   * Regenerate DOCUMENTO_ORIGINAL preserving the previous document language.
   */
  async regenerateDocumentoOriginalPreservingLanguage(
    id: string,
    tenantId: string,
    userId: string,
  ): Promise<{ success: boolean; message: string; document_language: PurchaseOrderDocumentLanguage }> {
    const language = await this.documentsService.getLastDocumentLanguage(
      id,
      PurchaseOrderService.DOC_TYPE_DOCUMENTO_ORIGINAL,
    );
    return this.regenerateDocumentoOriginal(id, tenantId, userId, language);
  }

  /**
   * Regenerate RECEPCIÓN document for a received purchase order
   */
  async regenerateRecepcionDocument(
    id: string,
    tenantId: string,
    userId: string,
    language: PurchaseOrderDocumentLanguage,
    keepPrevious = false,
  ): Promise<{ success: boolean; message: string; document_language: PurchaseOrderDocumentLanguage; keep_previous: boolean }> {
    try {
      const purchaseOrder = await this.findOne(id, tenantId);

      // Check if PO is received
      if (purchaseOrder.general_status !== 'Recibida') {
        throw new Error('La orden de compra debe estar en estado "Recibida" para generar documento de recepción');
      }

      if (!keepPrevious) {
        await this.deleteDocumentsByType(id, PurchaseOrderService.DOC_TYPE_RECEPCION);
      }

      // Generate reception PDF
      let pdfBuffer: Buffer;
      let s3Key: string;

      try {
        pdfBuffer = await this.pdfService.generateRecepcionPdf(purchaseOrder, language);
        const uploadResult = await this.pdfService.uploadPdfToS3(
          purchaseOrder,
          pdfBuffer,
          'RECEPCION',
        );
        s3Key = uploadResult.s3Key;
      } catch (s3Error) {
        console.error('[PDF] S3 upload failed:', s3Error);
        throw s3Error; // Throw the error so we can see what's wrong
      }

      // Create new document record (RECEPCIÓN type)
      await this.documentsService.uploadDocument(
        id,
        PurchaseOrderService.DOC_TYPE_RECEPCION,
        `RECEPCION_${purchaseOrder.folio}_${language}.pdf`,
        s3Key,
        pdfBuffer.length,
        'application/pdf',
        userId,
        language,
      );

      return {
        success: true,
        message: 'Documento de RECEPCIÓN regenerado exitosamente',
        document_language: language,
        keep_previous: keepPrevious,
      };
    } catch (error) {
      console.error('[PDF] Error regenerating RECEPCIÓN document:', error);
      throw error;
    }
  }
}
