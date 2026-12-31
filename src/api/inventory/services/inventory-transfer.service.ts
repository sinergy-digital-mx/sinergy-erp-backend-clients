import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, In, Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { InventoryTransfer } from '../../../entities/inventory/inventory-transfer.entity';
import { InventoryTransferLine } from '../../../entities/inventory/inventory-transfer-line.entity';
import {
  InventoryTransferStatus,
  RECEIVED_TRANSFER_STATUSES,
} from '../../../entities/inventory/inventory-transfer-status.enum';
import { ShippingInventoryTransfer } from '../../../entities/logistics/shipping-inventory-transfer.entity';
import { Shipping } from '../../../entities/logistics/shipping.entity';
import { InventoryBatch } from '../../../entities/purchase-orders/inventory-batch.entity';
import { Warehouse } from '../../../entities/warehouse/warehouse.entity';
import { BatchNumberGeneratorService } from '../../purchase-orders/services/batch-number-generator.service';
import { InventoryTransferFolioService } from './inventory-transfer-folio.service';
import { InventoryService } from '../inventory.service';
import {
  InventoryStockLedgerService,
  STOCK_LEDGER_REFERENCE,
} from './inventory-stock-ledger.service';
import { InventoryStockLedgerValuationService } from './inventory-stock-ledger-valuation.service';
import { InventoryStockLedgerMovementType } from '../../../entities/inventory/inventory-stock-ledger-movement-type.enum';
import { CreateInventoryTransferDto } from '../dto/create-inventory-transfer.dto';
import { ReceiveInventoryTransferDto } from '../dto/receive-inventory-transfer.dto';
import { QueryInventoryTransferDto } from '../dto/query-inventory-transfer.dto';
import {
  InventoryTransferLineResponseDto,
  InventoryTransferListResponseDto,
  InventoryTransferProductSummaryDto,
  InventoryTransferResponseDto,
  InventoryTransferWarehouseSummaryDto,
} from '../dto/inventory-transfer-response.dto';
import { TransferContextResponseDto } from '../dto/transfer-context-response.dto';
import { InventoryLocationFiscalDto } from '../dto/inventory-location-tree-response.dto';
import { mapBatchMeasure } from '../utils/inventory-measure.util';
import { isFiscalFlagOn } from '../../billing/utils/fiscal-tax-policy.util';
import {
  receptionQuantityError,
  receptionShortage,
  receptionStatus,
  roundTransferQty,
  transferNeedsShipping,
} from '../utils/inventory-transfer-reception.util';

type ShippingWithCount = Shipping & { transfer_count?: number | null };

interface DestinationScope {
  sourceFiscalId: string | null;
  multiFiscalTransfersEnabled: boolean;
}

@Injectable()
export class InventoryTransferService {
  private readonly logger = new Logger(InventoryTransferService.name);

  constructor(
    @InjectRepository(InventoryTransfer)
    private readonly transferRepo: Repository<InventoryTransfer>,
    @InjectRepository(InventoryBatch)
    private readonly batchRepo: Repository<InventoryBatch>,
    @InjectRepository(Warehouse)
    private readonly warehouseRepo: Repository<Warehouse>,
    @InjectRepository(ShippingInventoryTransfer)
    private readonly shippingLinkRepo: Repository<ShippingInventoryTransfer>,
    private readonly folioService: InventoryTransferFolioService,
    private readonly batchNumberGenerator: BatchNumberGeneratorService,
    private readonly inventoryService: InventoryService,
    private readonly stockLedger: InventoryStockLedgerService,
    private readonly stockLedgerValuation: InventoryStockLedgerValuationService,
    private readonly dataSource: DataSource,
  ) {}

  async getTransferContext(
    tenantId: string,
    productId: string,
    warehouseId: string,
    uomId?: string,
  ): Promise<TransferContextResponseDto> {
    const warehouse = await this.warehouseRepo.findOne({
      where: { id: warehouseId, tenant_id: tenantId },
      relations: ['billing_branch', 'billing_branch.fiscal_configuration'],
    });

    if (!warehouse) {
      throw new NotFoundException('Almacén de origen no encontrado');
    }

    const batchesQuery = this.batchRepo
      .createQueryBuilder('batch')
      .leftJoinAndSelect('batch.product', 'product')
      .leftJoinAndSelect('batch.uom', 'uom')
      .leftJoinAndSelect('batch.measure_uom', 'measure_uom')
      .leftJoinAndSelect('batch.purchase_order_batch', 'po')
      .where('batch.tenant_id = :tenantId', { tenantId })
      .andWhere('batch.product_id = :productId', { productId })
      .andWhere('batch.warehouse_id = :warehouseId', { warehouseId })
      .andWhere('batch.available_quantity > 0');
    if (uomId) {
      batchesQuery.andWhere('batch.uom_id = :uomId', { uomId });
    }
    const batches = await batchesQuery.orderBy('batch.created_at', 'ASC').getMany();

    if (batches.length === 0) {
      throw new NotFoundException(
        'No hay lotes con stock disponible para este producto en el almacén seleccionado',
      );
    }

    const first = batches[0];
    const totalAvailable = batches.reduce(
      (sum, b) => sum + parseFloat(b.available_quantity?.toString() ?? '0'),
      0,
    );
    const fiscal = warehouse.billing_branch?.fiscal_configuration ?? null;
    const locationTree = await this.inventoryService.getLocationTree(tenantId);
    const multiFiscalTransfersEnabled = isFiscalFlagOn(
      fiscal?.multi_fiscal_transfers_enabled,
      true,
    );

    return {
      product_id: first.product_id,
      product_name: first.product?.name ?? '',
      product_sku: first.product?.sku ?? '',
      uom_id: first.uom_id,
      uom_name: first.uom?.name ?? '',
      total_available_quantity: totalAvailable.toFixed(3),
      total_batches: batches.length,
      source_warehouse: {
        id: warehouse.id,
        name: warehouse.name,
        code: warehouse.code ?? null,
        billing_branch_id: warehouse.billing_branch_id ?? null,
        billing_branch: warehouse.billing_branch
          ? {
              id: warehouse.billing_branch.id,
              code: warehouse.billing_branch.code,
              city: warehouse.billing_branch.city,
              state: warehouse.billing_branch.state,
              fiscal_configuration: fiscal
                ? {
                    id: fiscal.id,
                    razon_social: fiscal.razon_social,
                    rfc: fiscal.rfc,
                  }
                : null,
            }
          : null,
      },
      destinations: this.filterDestinationTree(locationTree.data, warehouse.id, {
        sourceFiscalId:
          fiscal?.id ?? warehouse.billing_branch?.fiscal_configuration_id ?? null,
        multiFiscalTransfersEnabled,
      }),
      batches: batches.map((b) => ({
        batch_id: b.id,
        batch_number: b.batch_number,
        source_tag_identifier: b.source_tag_identifier ?? null,
        ...mapBatchMeasure(b),
        available_quantity: parseFloat(b.available_quantity?.toString() ?? '0').toFixed(3),
        initial_quantity: parseFloat(b.initial_quantity?.toString() ?? '0').toFixed(3),
        purchase_order_folio: b.purchase_order_batch?.folio ?? null,
        created_at: b.created_at,
      })),
    };
  }

  async create(
    dto: CreateInventoryTransferDto,
    tenantId: string,
    userId: string,
  ): Promise<InventoryTransferResponseDto> {
    if (dto.source_warehouse_id === dto.destination_warehouse_id) {
      throw new BadRequestException(
        'El almacén de origen y destino deben ser diferentes',
      );
    }

    const uniqueBatchIds = new Set(dto.lines.map((l) => l.inventory_batch_id));
    if (uniqueBatchIds.size !== dto.lines.length) {
      throw new BadRequestException('No se puede repetir el mismo lote en las líneas');
    }

    const totalRequested = dto.lines.reduce((sum, line) => sum + line.quantity, 0);
    if (totalRequested <= 0) {
      throw new BadRequestException('La cantidad total a transferir debe ser mayor a cero');
    }

    const qr = this.dataSource.createQueryRunner();
    await qr.connect();
    await qr.startTransaction();

    try {
      const sourceWarehouse = await qr.manager.findOne(Warehouse, {
        where: { id: dto.source_warehouse_id, tenant_id: tenantId },
        relations: ['billing_branch', 'billing_branch.fiscal_configuration'],
      });
      const destinationWarehouse = await qr.manager.findOne(Warehouse, {
        where: { id: dto.destination_warehouse_id, tenant_id: tenantId },
        relations: ['billing_branch', 'billing_branch.fiscal_configuration'],
      });

      if (!sourceWarehouse) {
        throw new NotFoundException('Almacén de origen no encontrado');
      }
      if (!destinationWarehouse) {
        throw new NotFoundException('Almacén de destino no encontrado');
      }
      if (destinationWarehouse.status !== 'active') {
        throw new BadRequestException('El almacén de destino no está activo');
      }

      this.assertTransferFiscalScope(sourceWarehouse, destinationWarehouse);

      const lockedBatches = new Map<string, InventoryBatch>();
      const orderedLines = [...dto.lines].sort((a, b) =>
        a.inventory_batch_id.localeCompare(b.inventory_batch_id),
      );
      for (const lineDto of orderedLines) {
        const sourceBatch = await qr.manager
          .createQueryBuilder(InventoryBatch, 'batch')
          .where('batch.id = :id', { id: lineDto.inventory_batch_id })
          .andWhere('batch.tenant_id = :tenantId', { tenantId })
          .setLock('pessimistic_write')
          .getOne();

        if (!sourceBatch) {
          throw new NotFoundException(`Lote no encontrado: ${lineDto.inventory_batch_id}`);
        }

        if (sourceBatch.warehouse_id !== dto.source_warehouse_id) {
          throw new BadRequestException(
            `El lote ${sourceBatch.batch_number} no pertenece al almacén de origen`,
          );
        }

        if (dto.product_id && sourceBatch.product_id !== dto.product_id) {
          throw new BadRequestException(
            `El lote ${sourceBatch.batch_number} no corresponde al producto seleccionado`,
          );
        }

        if (dto.uom_id && sourceBatch.uom_id !== dto.uom_id) {
          throw new BadRequestException(
            `El lote ${sourceBatch.batch_number} no corresponde a la unidad de medida seleccionada`,
          );
        }

        lockedBatches.set(sourceBatch.id, sourceBatch);
      }

      const productIds = new Set([...lockedBatches.values()].map((batch) => batch.product_id));
      const uomIds = new Set([...lockedBatches.values()].map((batch) => batch.uom_id));
      const headerProductId = productIds.size === 1 ? [...productIds][0] : null;
      const headerUomId = productIds.size === 1 && uomIds.size === 1 ? [...uomIds][0] : null;

      const folio = await this.folioService.generateFolio(tenantId, dto.source_warehouse_id);
      const transfer = qr.manager.create(InventoryTransfer, {
        id: uuidv4(),
        tenant_id: tenantId,
        folio,
        product_id: headerProductId,
        uom_id: headerUomId,
        source_warehouse_id: dto.source_warehouse_id,
        destination_warehouse_id: dto.destination_warehouse_id,
        total_quantity: parseFloat(totalRequested.toFixed(3)),
        status: InventoryTransferStatus.PENDING,
        notes: dto.notes ?? null,
        reception_notes: null,
        received_at: null,
        received_by: null,
        created_by: userId,
      });
      await qr.manager.save(InventoryTransfer, transfer);

      for (const lineDto of dto.lines) {
        const sourceBatch = lockedBatches.get(lineDto.inventory_batch_id);
        if (!sourceBatch) {
          throw new NotFoundException(`Lote no encontrado: ${lineDto.inventory_batch_id}`);
        }

        const available = parseFloat(sourceBatch.available_quantity.toString());
        const requested = parseFloat(lineDto.quantity.toFixed(3));

        if (requested <= 0) {
          throw new BadRequestException(
            `La cantidad del lote ${sourceBatch.batch_number} debe ser mayor a cero`,
          );
        }

        if (requested > available) {
          throw new BadRequestException(
            `Stock insuficiente en lote ${sourceBatch.batch_number}. ` +
              `Disponible: ${available}, solicitado: ${requested}`,
          );
        }

        sourceBatch.available_quantity = parseFloat((available - requested).toFixed(3)) as any;
        await qr.manager.save(InventoryBatch, sourceBatch);

        const line = qr.manager.create(InventoryTransferLine, {
          id: uuidv4(),
          inventory_transfer_id: transfer.id,
          source_inventory_batch_id: sourceBatch.id,
          quantity: requested,
          quantity_received: null,
          destination_inventory_batch_id: null,
        });
        await qr.manager.save(InventoryTransferLine, line);

        const occurredAt = line.created_at ?? new Date();
        const valuation = await this.stockLedgerValuation.resolveFromBatchId(
          tenantId,
          sourceBatch.id,
          qr.manager,
        );
        await this.stockLedger.append(
          {
            tenantId,
            productId: sourceBatch.product_id,
            warehouseId: sourceBatch.warehouse_id,
            uomId: sourceBatch.uom_id,
            inventoryBatchId: sourceBatch.id,
            movementType: InventoryStockLedgerMovementType.TRANSFER_OUT,
            quantityDelta: -requested,
            unitCostMxn: valuation.unitCostMxn,
            unitSalePriceMxn: valuation.unitSalePriceMxn,
            occurredAt,
            referenceType: STOCK_LEDGER_REFERENCE.INVENTORY_TRANSFER,
            referenceId: transfer.id,
            referenceFolio: folio,
            createdBy: userId,
          },
          qr.manager,
        );
      }

      await qr.commitTransaction();

      this.logger.log(
        `Transfer ${folio} held: ${totalRequested} units left ${dto.source_warehouse_id} pending reception at ${dto.destination_warehouse_id}`,
      );

      return this.findById(transfer.id, tenantId);
    } catch (error) {
      await qr.rollbackTransaction();
      throw error;
    } finally {
      await qr.release();
    }
  }

  async findAll(
    tenantId: string,
    filters: QueryInventoryTransferDto,
  ): Promise<InventoryTransferListResponseDto> {
    const query = this.transferRepo
      .createQueryBuilder('transfer')
      .leftJoinAndSelect('transfer.product', 'product')
      .leftJoinAndSelect('transfer.uom', 'uom')
      .leftJoinAndSelect('transfer.source_warehouse', 'source_warehouse')
      .leftJoinAndSelect('source_warehouse.billing_branch', 'source_branch')
      .leftJoinAndSelect('source_branch.fiscal_configuration', 'source_fiscal')
      .leftJoinAndSelect('transfer.destination_warehouse', 'destination_warehouse')
      .leftJoinAndSelect('destination_warehouse.billing_branch', 'dest_branch')
      .leftJoinAndSelect('dest_branch.fiscal_configuration', 'dest_fiscal')
      .leftJoinAndSelect('transfer.created_by_user', 'created_by_user')
      .leftJoinAndSelect('transfer.lines', 'lines')
      .leftJoinAndSelect('lines.source_inventory_batch', 'source_batch')
      .leftJoinAndSelect('source_batch.product', 'line_product')
      .leftJoinAndSelect('source_batch.uom', 'line_uom')
      .leftJoinAndSelect('source_batch.measure_uom', 'line_measure_uom')
      .leftJoinAndSelect('lines.destination_inventory_batch', 'dest_batch')
      .where('transfer.tenant_id = :tenantId', { tenantId });

    if (filters.status) {
      query.andWhere('transfer.status = :status', { status: filters.status });
    }

    if (filters.search) {
      query.andWhere(
        `(LOWER(transfer.folio) LIKE LOWER(:search)
          OR LOWER(COALESCE(product.name, '')) LIKE LOWER(:search)
          OR LOWER(COALESCE(product.sku, '')) LIKE LOWER(:search)
          OR LOWER(COALESCE(line_product.name, '')) LIKE LOWER(:search)
          OR LOWER(COALESCE(line_product.sku, '')) LIKE LOWER(:search))`,
        { search: `%${filters.search}%` },
      );
    }

    if (filters.product_id) {
      query.andWhere(
        '(transfer.product_id = :productId OR source_batch.product_id = :productId)',
        { productId: filters.product_id },
      );
    }

    if (filters.source_warehouse_id) {
      query.andWhere('transfer.source_warehouse_id = :sourceWarehouseId', {
        sourceWarehouseId: filters.source_warehouse_id,
      });
    }

    if (filters.destination_warehouse_id) {
      query.andWhere('transfer.destination_warehouse_id = :destinationWarehouseId', {
        destinationWarehouseId: filters.destination_warehouse_id,
      });
    }

    if (filters.source_billing_branch_id) {
      query.andWhere('source_warehouse.billing_branch_id = :sourceBranchId', {
        sourceBranchId: filters.source_billing_branch_id,
      });
    }

    if (filters.destination_billing_branch_id) {
      query.andWhere('destination_warehouse.billing_branch_id = :destBranchId', {
        destBranchId: filters.destination_billing_branch_id,
      });
    }

    if (filters.source_fiscal_configuration_id) {
      query.andWhere('source_branch.fiscal_configuration_id = :sourceFiscalId', {
        sourceFiscalId: filters.source_fiscal_configuration_id,
      });
    }

    if (filters.destination_fiscal_configuration_id) {
      query.andWhere('dest_branch.fiscal_configuration_id = :destFiscalId', {
        destFiscalId: filters.destination_fiscal_configuration_id,
      });
    }

    if (filters.created_from) {
      query.andWhere('transfer.created_at >= :createdFrom', {
        createdFrom: new Date(filters.created_from),
      });
    }

    if (filters.created_to) {
      query.andWhere('transfer.created_at <= :createdTo', {
        createdTo: new Date(filters.created_to),
      });
    }

    const sortBy = filters.sort_by || 'created_at';
    const allowedSort = ['created_at', 'folio', 'total_quantity'];
    const orderColumn = allowedSort.includes(sortBy) ? `transfer.${sortBy}` : 'transfer.created_at';
    query.orderBy(orderColumn, filters.sort_order === 'ASC' ? 'ASC' : 'DESC');

    const page = filters.page || 1;
    const limit = filters.limit || 20;
    query.skip((page - 1) * limit).take(limit);

    const [data, total] = await query.getManyAndCount();
    await this.attachShippingSummaries(data);

    return {
      data: data.map((t) => this.mapToResponseDto(t)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findById(id: string, tenantId: string): Promise<InventoryTransferResponseDto> {
    const transfer = await this.transferRepo
      .createQueryBuilder('transfer')
      .leftJoinAndSelect('transfer.product', 'product')
      .leftJoinAndSelect('transfer.uom', 'uom')
      .leftJoinAndSelect('transfer.source_warehouse', 'source_warehouse')
      .leftJoinAndSelect('source_warehouse.billing_branch', 'source_branch')
      .leftJoinAndSelect('source_branch.fiscal_configuration', 'source_fiscal')
      .leftJoinAndSelect('transfer.destination_warehouse', 'destination_warehouse')
      .leftJoinAndSelect('destination_warehouse.billing_branch', 'dest_branch')
      .leftJoinAndSelect('dest_branch.fiscal_configuration', 'dest_fiscal')
      .leftJoinAndSelect('transfer.created_by_user', 'created_by_user')
      .leftJoinAndSelect('transfer.lines', 'lines')
      .leftJoinAndSelect('lines.source_inventory_batch', 'source_batch')
      .leftJoinAndSelect('source_batch.product', 'line_product')
      .leftJoinAndSelect('source_batch.uom', 'line_uom')
      .leftJoinAndSelect('source_batch.measure_uom', 'line_measure_uom')
      .leftJoinAndSelect('lines.destination_inventory_batch', 'dest_batch')
      .where('transfer.id = :id AND transfer.tenant_id = :tenantId', { id, tenantId })
      .getOne();

    if (!transfer) {
      throw new NotFoundException('Transferencia no encontrada');
    }

    await this.attachShippingSummaries([transfer]);
    const response = this.mapToResponseDto(transfer);
    const returned = await this.returnedBatchIds(transfer);
    for (const line of response.lines) {
      const shortage = receptionShortage(Number(line.quantity), Number(line.quantity_received ?? line.quantity));
      if (shortage > 0 && returned.has(line.source_inventory_batch_id)) {
        line.quantity_returned = shortage.toFixed(3);
      }
    }
    return response;
  }

  async findPendingForShipping(
    tenantId: string,
    transferIds: string[],
    originBranchId: string,
  ): Promise<InventoryTransfer[]> {
    const uniqueIds = [...new Set(transferIds)];
    if (!uniqueIds.length) return [];

    const transfers = await this.transferRepo.find({
      where: { id: In(uniqueIds), tenant_id: tenantId },
      relations: [
        'source_warehouse',
        'source_warehouse.billing_branch',
        'destination_warehouse',
        'destination_warehouse.billing_branch',
      ],
    });
    if (transfers.length !== uniqueIds.length) {
      throw new NotFoundException('Una de las transferencias no existe');
    }

    const activeLinks = await this.shippingLinkRepo
      .createQueryBuilder('link')
      .innerJoin('link.shipping', 'shipping')
      .where('link.inventory_transfer_id IN (:...ids)', { ids: uniqueIds })
      .andWhere('link.tenant_id = :tenantId', { tenantId })
      .andWhere("shipping.status <> 'Cancelado'")
      .getMany();
    const busy = new Set(activeLinks.map((link) => link.inventory_transfer_id));

    for (const transfer of transfers) {
      if (transfer.status !== InventoryTransferStatus.PENDING) {
        throw new BadRequestException(`La transferencia ${transfer.folio} no está pendiente`);
      }
      if (transfer.source_warehouse?.billing_branch_id !== originBranchId) {
        throw new BadRequestException(`La transferencia ${transfer.folio} sale de otra sucursal`);
      }
      if (busy.has(transfer.id)) {
        throw new BadRequestException(`La transferencia ${transfer.folio} ya está en un envío`);
      }
      if (!this.transferRequiresShipping(transfer)) {
        throw new BadRequestException(
          `La transferencia ${transfer.folio} solo cambia de posición en la sucursal y no lleva envío`,
        );
      }
    }

    return transfers;
  }

  async attachToShipping(
    manager: EntityManager,
    tenantId: string,
    shippingId: string,
    transferIds: string[],
    originBranchId: string,
  ): Promise<void> {
    const uniqueIds = [...new Set(transferIds)];
    for (const transferId of uniqueIds) {
      const transfer = await manager
        .createQueryBuilder(InventoryTransfer, 'transfer')
        .where('transfer.id = :id', { id: transferId })
        .andWhere('transfer.tenant_id = :tenantId', { tenantId })
        .setLock('pessimistic_write')
        .getOne();
      if (!transfer) {
        throw new NotFoundException('Transferencia no encontrada');
      }
      if (transfer.status !== InventoryTransferStatus.PENDING) {
        throw new BadRequestException(`La transferencia ${transfer.folio} no está pendiente`);
      }

      const source = await manager.findOne(Warehouse, {
        where: { id: transfer.source_warehouse_id, tenant_id: tenantId },
        relations: ['billing_branch'],
      });
      const destination = await manager.findOne(Warehouse, {
        where: { id: transfer.destination_warehouse_id, tenant_id: tenantId },
        relations: ['billing_branch'],
      });
      if (source?.billing_branch_id !== originBranchId) {
        throw new BadRequestException(`La transferencia ${transfer.folio} sale de otra sucursal`);
      }
      if (!transferNeedsShipping(source?.billing_branch_id, destination?.billing_branch_id)) {
        throw new BadRequestException(
          `La transferencia ${transfer.folio} solo cambia de posición en la sucursal y no lleva envío`,
        );
      }

      const active = await manager
        .createQueryBuilder(ShippingInventoryTransfer, 'link')
        .innerJoin('link.shipping', 'shipping')
        .where('link.inventory_transfer_id = :id', { id: transfer.id })
        .andWhere("shipping.status <> 'Cancelado'")
        .getOne();
      if (active) {
        throw new BadRequestException(`La transferencia ${transfer.folio} ya está en un envío`);
      }

      await manager.save(
        manager.create(ShippingInventoryTransfer, {
          id: uuidv4(),
          tenant_id: tenantId,
          shipping_id: shippingId,
          inventory_transfer_id: transfer.id,
        }),
      );
      transfer.status = InventoryTransferStatus.IN_TRANSIT;
      await manager.save(InventoryTransfer, transfer);
    }
  }

  async assertReceivedBeforeClose(
    manager: EntityManager,
    tenantId: string,
    shippingId: string,
  ): Promise<void> {
    const links = await manager.find(ShippingInventoryTransfer, {
      where: { shipping_id: shippingId, tenant_id: tenantId },
      relations: ['inventory_transfer'],
    });
    const pending = links.filter(
      (link) => !RECEIVED_TRANSFER_STATUSES.includes(link.inventory_transfer?.status),
    );
    if (pending.length) {
      const folios = pending
        .map((link) => link.inventory_transfer?.folio)
        .filter(Boolean)
        .join(', ');
      throw new BadRequestException(
        `Recibe la mercancía antes de cerrar el envío${folios ? `: ${folios}` : ''}`,
      );
    }
  }

  async releaseFromCancelledShipping(
    manager: EntityManager,
    tenantId: string,
    shippingId: string,
  ): Promise<void> {
    const links = await manager.find(ShippingInventoryTransfer, {
      where: { shipping_id: shippingId, tenant_id: tenantId },
      relations: ['inventory_transfer'],
    });
    for (const link of links) {
      const transfer = link.inventory_transfer;
      if (!transfer) continue;
      // Ya recibida (antes de esta regla se podía recibir sin iniciar el viaje): se queda como está
      // y no frena la cancelación; si no, el viaje queda atorado.
      if (RECEIVED_TRANSFER_STATUSES.includes(transfer.status)) continue;
      if (transfer.status === InventoryTransferStatus.IN_TRANSIT) {
        transfer.status = InventoryTransferStatus.PENDING;
        await manager.save(InventoryTransfer, transfer);
      }
    }
  }

  async receive(
    id: string,
    dto: ReceiveInventoryTransferDto,
    tenantId: string,
    userId: string,
  ): Promise<InventoryTransferResponseDto> {
    const qr = this.dataSource.createQueryRunner();
    await qr.connect();
    await qr.startTransaction();

    try {
      const transfer = await qr.manager
        .createQueryBuilder(InventoryTransfer, 'transfer')
        .where('transfer.id = :id', { id })
        .andWhere('transfer.tenant_id = :tenantId', { tenantId })
        .setLock('pessimistic_write')
        .getOne();
      if (!transfer) {
        throw new NotFoundException('Transferencia no encontrada');
      }
      transfer.lines = await qr.manager.find(InventoryTransferLine, {
        where: { inventory_transfer_id: transfer.id },
        relations: ['source_inventory_batch'],
      });

      const sourceWarehouse = await qr.manager.findOne(Warehouse, {
        where: { id: transfer.source_warehouse_id, tenant_id: tenantId },
        relations: ['billing_branch'],
      });
      const destinationWarehouse = await qr.manager.findOne(Warehouse, {
        where: { id: transfer.destination_warehouse_id, tenant_id: tenantId },
        relations: ['billing_branch'],
      });
      const needsShipping = transferNeedsShipping(
        sourceWarehouse?.billing_branch_id,
        destinationWarehouse?.billing_branch_id,
      );
      const positionPending =
        !needsShipping && transfer.status === InventoryTransferStatus.PENDING;

      if (!positionPending && transfer.status !== InventoryTransferStatus.IN_TRANSIT) {
        throw new BadRequestException(
          needsShipping
            ? 'Solo se recibe una transferencia que ya tiene envío'
            : 'Esta transferencia ya no se puede recibir',
        );
      }

      if (!positionPending) {
        const link = await qr.manager
          .createQueryBuilder(ShippingInventoryTransfer, 'link')
          .innerJoinAndSelect('link.shipping', 'shipping')
          .where('link.inventory_transfer_id = :id', { id: transfer.id })
          .andWhere("shipping.status <> 'Cancelado'")
          .getOne();
        if (!link?.shipping || link.shipping.status === 'Completado') {
          throw new BadRequestException('El envío de esta transferencia no está abierto');
        }
        // Sin iniciar la ruta no hay entrega: recibir aquí dejaba el viaje sin poder cancelarse ni cerrarse.
        if (link.shipping.status !== 'En Ruta') {
          const trip = link.shipping.folio ? ` ${link.shipping.folio}` : '';
          // code + shipping_id: el front ofrece «Iniciar viaje y recibir».
          throw new BadRequestException({
            statusCode: 400,
            code: 'TRIP_NOT_STARTED',
            message: `El viaje${trip} no ha iniciado. Inicia la ruta para recibir la transferencia.`,
            shipping_id: link.shipping.id,
            shipping_folio: link.shipping.folio ?? null,
          });
        }
      }

      const lines = transfer.lines ?? [];
      const incoming = new Map(dto.lines.map((line) => [line.id, line.quantity_received]));
      if (incoming.size !== dto.lines.length) {
        throw new BadRequestException('No se puede repetir la misma línea');
      }
      if (lines.length !== incoming.size || lines.some((line) => !incoming.has(line.id))) {
        throw new BadRequestException('Hay que contar todas las líneas de la transferencia');
      }

      const comparisons: Array<{ shipped: number; received: number }> = [];
      for (const line of lines) {
        const shipped = parseFloat(line.quantity?.toString() ?? '0');
        const received = roundTransferQty(incoming.get(line.id) ?? 0);
        const error = receptionQuantityError(shipped, received);
        if (error) {
          throw new BadRequestException(error);
        }
        comparisons.push({ shipped, received });

        const sourceBatch = line.source_inventory_batch;
        if (!sourceBatch) {
          throw new NotFoundException('Lote origen no encontrado');
        }

        line.quantity_received = received;

        if (received > 0) {
          const destBatchNumber = await this.batchNumberGenerator.generateBatchNumber(
            transfer.destination_warehouse_id,
            tenantId,
            qr.manager,
          );
          const destinationBatch = qr.manager.create(InventoryBatch, {
            id: uuidv4(),
            tenant_id: tenantId,
            batch_number: destBatchNumber,
            source_tag_identifier: sourceBatch.source_tag_identifier,
            measure: sourceBatch.measure,
            measure_uom_id: sourceBatch.measure_uom_id,
            photo: sourceBatch.photo,
            warehouse_id: transfer.destination_warehouse_id,
            product_id: sourceBatch.product_id,
            uom_id: sourceBatch.uom_id,
            initial_quantity: received,
            available_quantity: received,
            purchase_order_batch_id: sourceBatch.purchase_order_batch_id,
            purchase_order_detail_id: sourceBatch.purchase_order_detail_id,
            pedimento_number: sourceBatch.pedimento_number,
            pedimento_entries: sourceBatch.pedimento_entries,
            transferred_from_batch_id: sourceBatch.id,
            created_by: userId,
          });
          await qr.manager.save(InventoryBatch, destinationBatch);
          line.destination_inventory_batch_id = destinationBatch.id;

          const valuation = await this.stockLedgerValuation.resolveFromBatchId(
            tenantId,
            sourceBatch.id,
            qr.manager,
          );
          await this.stockLedger.append(
            {
              tenantId,
              productId: destinationBatch.product_id,
              warehouseId: destinationBatch.warehouse_id,
              uomId: destinationBatch.uom_id,
              inventoryBatchId: destinationBatch.id,
              movementType: InventoryStockLedgerMovementType.TRANSFER_IN,
              quantityDelta: received,
              unitCostMxn: valuation.unitCostMxn,
              unitSalePriceMxn: valuation.unitSalePriceMxn,
              occurredAt: new Date(),
              referenceType: STOCK_LEDGER_REFERENCE.INVENTORY_TRANSFER,
              referenceId: transfer.id,
              referenceFolio: transfer.folio,
              createdBy: userId,
            },
            qr.manager,
          );
        }

        await qr.manager.save(InventoryTransferLine, line);

        const shortage = receptionShortage(shipped, received);
        if (shortage > 0) {
          await this.returnToSource(qr.manager, transfer, line.source_inventory_batch_id, shortage, userId);
        }
      }

      transfer.status = receptionStatus(comparisons);
      transfer.received_at = new Date();
      transfer.received_by = userId;
      transfer.reception_notes = dto.notes?.trim() || null;
      await qr.manager.save(InventoryTransfer, transfer);

      await qr.commitTransaction();
      return this.findById(transfer.id, tenantId);
    } catch (error) {
      await qr.rollbackTransaction();
      throw error;
    } finally {
      await qr.release();
    }
  }

  /** Lo que no llegó vuelve al lote de donde salió, con su movimiento en el kardex. */
  private async returnToSource(
    manager: EntityManager,
    transfer: InventoryTransfer,
    batchId: string,
    quantity: number,
    userId: string,
  ): Promise<void> {
    // Se lee otra vez con candado: el lote pudo venderse mientras la mercancía viajaba.
    const batch = await manager
      .createQueryBuilder(InventoryBatch, 'batch')
      .where('batch.id = :id', { id: batchId })
      .andWhere('batch.tenant_id = :tenantId', { tenantId: transfer.tenant_id })
      .setLock('pessimistic_write')
      .getOne();
    if (!batch) {
      throw new NotFoundException('Lote origen no encontrado');
    }
    const available = parseFloat(batch.available_quantity?.toString() ?? '0');
    batch.available_quantity = roundTransferQty(available + quantity);
    await manager.save(InventoryBatch, batch);

    const valuation = await this.stockLedgerValuation.resolveFromBatchId(
      transfer.tenant_id,
      batch.id,
      manager,
    );
    await this.stockLedger.append(
      {
        tenantId: transfer.tenant_id,
        productId: batch.product_id,
        warehouseId: batch.warehouse_id,
        uomId: batch.uom_id,
        inventoryBatchId: batch.id,
        movementType: InventoryStockLedgerMovementType.TRANSFER_IN,
        quantityDelta: quantity,
        unitCostMxn: valuation.unitCostMxn,
        unitSalePriceMxn: valuation.unitSalePriceMxn,
        occurredAt: new Date(),
        referenceType: STOCK_LEDGER_REFERENCE.INVENTORY_TRANSFER,
        referenceId: transfer.id,
        referenceFolio: transfer.folio,
        createdBy: userId,
        notes: 'Faltante al recibir: regresó al origen',
      },
      manager,
    );
  }

  /**
   * Lotes de origen a los que sí se les regresó el faltante. Se lee del kardex porque
   * las recepciones anteriores al 2026-12-31 quedaron con diferencia y sin devolución.
   */
  private async returnedBatchIds(transfer: InventoryTransfer): Promise<Set<string>> {
    const batchIds = [...new Set((transfer.lines ?? []).map((line) => line.source_inventory_batch_id))];
    if (transfer.status !== InventoryTransferStatus.RECEIVED_WITH_DIFFERENCE || !batchIds.length) {
      return new Set();
    }
    const rows: Array<{ batch_id: string }> = await this.transferRepo.manager.query(
      `SELECT DISTINCT inventory_batch_id AS batch_id FROM inv_s_stock_ledger
       WHERE tenant_id = ? AND reference_type = ? AND reference_id = ? AND movement_type = ?
         AND inventory_batch_id IN (${batchIds.map(() => '?').join(', ')})`,
      [
        transfer.tenant_id,
        STOCK_LEDGER_REFERENCE.INVENTORY_TRANSFER,
        transfer.id,
        InventoryStockLedgerMovementType.TRANSFER_IN,
        ...batchIds,
      ],
    );
    return new Set(rows.map((row) => row.batch_id));
  }

  async cancel(
    id: string,
    tenantId: string,
    userId: string,
  ): Promise<InventoryTransferResponseDto> {
    const qr = this.dataSource.createQueryRunner();
    await qr.connect();
    await qr.startTransaction();

    try {
      const transfer = await qr.manager
        .createQueryBuilder(InventoryTransfer, 'transfer')
        .where('transfer.id = :id', { id })
        .andWhere('transfer.tenant_id = :tenantId', { tenantId })
        .setLock('pessimistic_write')
        .getOne();
      if (!transfer) {
        throw new NotFoundException('Transferencia no encontrada');
      }
      transfer.lines = await qr.manager.find(InventoryTransferLine, {
        where: { inventory_transfer_id: transfer.id },
      });
      if (transfer.status !== InventoryTransferStatus.PENDING) {
        throw new BadRequestException(
          'Solo se puede cancelar una transferencia pendiente, sin envío',
        );
      }

      for (const line of transfer.lines ?? []) {
        const sourceBatch = await qr.manager
          .createQueryBuilder(InventoryBatch, 'batch')
          .where('batch.id = :id', { id: line.source_inventory_batch_id })
          .setLock('pessimistic_write')
          .getOne();
        if (!sourceBatch) {
          throw new NotFoundException('Lote origen no encontrado');
        }
        const quantity = parseFloat(line.quantity?.toString() ?? '0');
        const available = parseFloat(sourceBatch.available_quantity?.toString() ?? '0');
        sourceBatch.available_quantity = parseFloat((available + quantity).toFixed(3)) as any;
        await qr.manager.save(InventoryBatch, sourceBatch);

        const valuation = await this.stockLedgerValuation.resolveFromBatchId(
          tenantId,
          sourceBatch.id,
          qr.manager,
        );
        await this.stockLedger.append(
          {
            tenantId,
            productId: sourceBatch.product_id,
            warehouseId: sourceBatch.warehouse_id,
            uomId: sourceBatch.uom_id,
            inventoryBatchId: sourceBatch.id,
            movementType: InventoryStockLedgerMovementType.TRANSFER_IN,
            quantityDelta: quantity,
            unitCostMxn: valuation.unitCostMxn,
            unitSalePriceMxn: valuation.unitSalePriceMxn,
            occurredAt: new Date(),
            referenceType: STOCK_LEDGER_REFERENCE.INVENTORY_TRANSFER,
            referenceId: transfer.id,
            referenceFolio: transfer.folio,
            createdBy: userId,
            notes: 'Cancelación de transferencia pendiente',
          },
          qr.manager,
        );
      }

      transfer.status = InventoryTransferStatus.CANCELLED;
      await qr.manager.save(InventoryTransfer, transfer);

      await qr.commitTransaction();
      return this.findById(transfer.id, tenantId);
    } catch (error) {
      await qr.rollbackTransaction();
      throw error;
    } finally {
      await qr.release();
    }
  }

  private mapToResponseDto(transfer: InventoryTransfer): InventoryTransferResponseDto {
    const products = this.buildProductSummaries(transfer);
    const single = products.length === 1 ? products[0] : null;

    return {
      id: transfer.id,
      folio: transfer.folio,
      product_id: transfer.product_id ?? single?.product_id ?? null,
      product_name: single?.product_name ?? transfer.product?.name ?? '',
      product_sku: single?.product_sku ?? transfer.product?.sku ?? '',
      uom_id: transfer.uom_id ?? single?.uom_id ?? null,
      uom_name: single?.uom_name ?? transfer.uom?.name ?? '',
      products,
      products_count: products.length,
      source_warehouse: this.mapWarehouseSummary(
        transfer.source_warehouse,
        transfer.source_warehouse_id,
      ),
      destination_warehouse: this.mapWarehouseSummary(
        transfer.destination_warehouse,
        transfer.destination_warehouse_id,
      ),
      total_quantity: parseFloat(transfer.total_quantity?.toString() ?? '0').toFixed(3),
      status: transfer.status,
      notes: transfer.notes,
      reception_notes: transfer.reception_notes ?? null,
      received_at: transfer.received_at ?? null,
      shipping_id: this.activeShipping(transfer)?.id ?? null,
      shipping_status: this.activeShipping(transfer)?.status ?? null,
      shipping_date: this.shippingDate(this.activeShipping(transfer)),
      shipping_driver_name: this.shippingDriverName(this.activeShipping(transfer)),
      shipping_truck_name: this.activeShipping(transfer)?.truck?.name ?? null,
      shipping_transfer_count: this.shippingTransferCount(this.activeShipping(transfer)),
      created_by_user: {
        id: transfer.created_by,
        name: [transfer.created_by_user?.first_name, transfer.created_by_user?.last_name]
          .filter(Boolean)
          .join(' ')
          .trim(),
        email: transfer.created_by_user?.email ?? '',
      },
      created_at: transfer.created_at,
      lines: (transfer.lines ?? []).map((line) => this.mapLine(line, transfer)),
    };
  }

  private mapLine(
    line: InventoryTransferLine,
    transfer: InventoryTransfer,
  ): InventoryTransferLineResponseDto {
    const batch = line.source_inventory_batch;
    const measure = batch
      ? mapBatchMeasure(batch)
      : { measure_label: null };
    return {
      id: line.id,
      product_id: batch?.product_id ?? transfer.product_id ?? '',
      product_name: batch?.product?.name ?? transfer.product?.name ?? '',
      product_sku: batch?.product?.sku ?? transfer.product?.sku ?? '',
      uom_id: batch?.uom_id ?? transfer.uom_id ?? '',
      uom_name: batch?.uom?.name ?? transfer.uom?.name ?? '',
      source_inventory_batch_id: line.source_inventory_batch_id,
      source_batch_id: line.source_inventory_batch_id,
      source_batch_number: batch?.batch_number ?? '',
      destination_inventory_batch_id: line.destination_inventory_batch_id,
      destination_batch_id: line.destination_inventory_batch_id,
      destination_batch_number: line.destination_inventory_batch?.batch_number ?? '',
      quantity: parseFloat(line.quantity?.toString() ?? '0').toFixed(3),
      quantity_received:
        line.quantity_received == null
          ? null
          : parseFloat(line.quantity_received.toString()).toFixed(3),
      quantity_returned: null,
      measure_label: measure.measure_label ?? null,
      created_at: line.created_at,
    };
  }

  private buildProductSummaries(
    transfer: InventoryTransfer,
  ): InventoryTransferProductSummaryDto[] {
    const groups = new Map<
      string,
      InventoryTransferProductSummaryDto & { quantityNumber: number }
    >();

    for (const line of transfer.lines ?? []) {
      const batch = line.source_inventory_batch;
      const productId = batch?.product_id ?? transfer.product_id ?? '';
      const uomId = batch?.uom_id ?? transfer.uom_id ?? '';
      const key = `${productId}:${uomId}`;
      const quantity = parseFloat(line.quantity?.toString() ?? '0');
      const current = groups.get(key);
      if (current) {
        current.quantityNumber += quantity;
        current.lines_count += 1;
        current.quantity = current.quantityNumber.toFixed(3);
        continue;
      }
      groups.set(key, {
        product_id: productId,
        product_name: batch?.product?.name ?? transfer.product?.name ?? '',
        product_sku: batch?.product?.sku ?? transfer.product?.sku ?? '',
        uom_id: uomId,
        uom_name: batch?.uom?.name ?? transfer.uom?.name ?? '',
        quantity: quantity.toFixed(3),
        quantityNumber: quantity,
        lines_count: 1,
      });
    }

    if (groups.size === 0 && transfer.product_id) {
      return [
        {
          product_id: transfer.product_id,
          product_name: transfer.product?.name ?? '',
          product_sku: transfer.product?.sku ?? '',
          uom_id: transfer.uom_id ?? '',
          uom_name: transfer.uom?.name ?? '',
          quantity: parseFloat(transfer.total_quantity?.toString() ?? '0').toFixed(3),
          lines_count: 0,
        },
      ];
    }

    return [...groups.values()].map((group) => ({
      product_id: group.product_id,
      product_name: group.product_name,
      product_sku: group.product_sku,
      uom_id: group.uom_id,
      uom_name: group.uom_name,
      quantity: group.quantity,
      lines_count: group.lines_count,
    }));
  }

  private async attachShippingSummaries(transfers: InventoryTransfer[]): Promise<void> {
    if (!transfers.length) return;

    const links = await this.shippingLinkRepo.find({
      where: { inventory_transfer_id: In(transfers.map((transfer) => transfer.id)) },
      relations: ['shipping', 'shipping.driver', 'shipping.truck'],
    });

    const activeShippingIds = [
      ...new Set(
        links
          .filter((link) => link.shipping && link.shipping.status !== 'Cancelado')
          .map((link) => link.shipping_id),
      ),
    ];
    const counts = new Map<string, number>();
    if (activeShippingIds.length) {
      const rows = await this.shippingLinkRepo
        .createQueryBuilder('link')
        .select('link.shipping_id', 'shipping_id')
        .addSelect('COUNT(link.id)', 'total')
        .where('link.shipping_id IN (:...ids)', { ids: activeShippingIds })
        .groupBy('link.shipping_id')
        .getRawMany<{ shipping_id: string | null; total: string | number }>();
      for (const row of rows) {
        const shippingId = row.shipping_id;
        if (!shippingId) continue;
        counts.set(shippingId, Number(row.total) || 0);
      }
    }

    for (const link of links) {
      if (!link.shipping) continue;
      (link.shipping as ShippingWithCount).transfer_count =
        counts.get(link.shipping_id) ?? 0;
    }

    const byTransfer = new Map<string, ShippingInventoryTransfer[]>();
    for (const link of links) {
      const list = byTransfer.get(link.inventory_transfer_id) ?? [];
      list.push(link);
      byTransfer.set(link.inventory_transfer_id, list);
    }
    for (const transfer of transfers) {
      transfer.shipping_links = byTransfer.get(transfer.id) ?? [];
    }
  }

  private shippingDriverName(shipping: Shipping | null): string | null {
    const driver = shipping?.driver;
    if (!driver) return null;
    const name = [driver.first_name, driver.last_name].filter(Boolean).join(' ').trim();
    return name || driver.email || null;
  }

  private shippingTransferCount(shipping: Shipping | null): number | null {
    if (!shipping) return null;
    const count = (shipping as ShippingWithCount).transfer_count;
    return count == null ? null : count;
  }

  private activeShipping(transfer: InventoryTransfer): Shipping | null {
    const link = (transfer.shipping_links ?? []).find(
      (item) => item.shipping && item.shipping.status !== 'Cancelado',
    );
    return link?.shipping ?? null;
  }

  private shippingDate(shipping: Shipping | null): string | null {
    if (!shipping?.shipping_date) return null;
    const value = shipping.shipping_date as Date | string;
    if (typeof value === 'string') return value.slice(0, 10);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
  }

  private transferRequiresShipping(transfer: InventoryTransfer): boolean {
    return transferNeedsShipping(
      transfer.source_warehouse?.billing_branch_id,
      transfer.destination_warehouse?.billing_branch_id,
    );
  }

  private assertTransferFiscalScope(source: Warehouse, destination: Warehouse): void {
    const sourceFiscalId =
      source.billing_branch?.fiscal_configuration?.id ??
      source.billing_branch?.fiscal_configuration_id ??
      null;
    const destinationFiscalId =
      destination.billing_branch?.fiscal_configuration?.id ??
      destination.billing_branch?.fiscal_configuration_id ??
      null;
    if (!sourceFiscalId || !destinationFiscalId) {
      throw new BadRequestException('El almacén de origen y destino deben tener razón social');
    }
    if (sourceFiscalId === destinationFiscalId) {
      return;
    }
    if (
      !isFiscalFlagOn(
        source.billing_branch?.fiscal_configuration?.multi_fiscal_transfers_enabled,
        true,
      )
    ) {
      throw new BadRequestException(
        'Esta razón social solo puede transferir dentro de la misma razón social',
      );
    }
  }

  /** Quita el almacén origen y nodos vacíos del árbol destino. */
  private filterDestinationTree(
    fiscals: InventoryLocationFiscalDto[],
    sourceWarehouseId: string,
    scope?: DestinationScope,
  ): InventoryLocationFiscalDto[] {
    const sameFiscalOnly =
      scope && !scope.multiFiscalTransfersEnabled && !!scope.sourceFiscalId;
    return fiscals
      .filter((fiscal) => fiscal.status === 'active')
      .filter((fiscal) => !sameFiscalOnly || fiscal.id === scope?.sourceFiscalId)
      .map((fiscal) => ({
        ...fiscal,
        branches: fiscal.branches
          .filter((branch) => branch.status === 1)
          .map((branch) => ({
            ...branch,
            warehouses: branch.warehouses.filter(
              (warehouse) =>
                warehouse.status === 'active' && warehouse.id !== sourceWarehouseId,
            ),
          }))
          .filter((branch) => branch.warehouses.length > 0),
      }))
      .filter((fiscal) => fiscal.branches.length > 0);
  }

  private mapWarehouseSummary(
    warehouse: Warehouse | undefined,
    fallbackId: string,
  ): InventoryTransferWarehouseSummaryDto {
    const branch = warehouse?.billing_branch ?? null;
    const fiscal = branch?.fiscal_configuration ?? null;

    return {
      id: warehouse?.id ?? fallbackId,
      name: warehouse?.name ?? '',
      code: warehouse?.code ?? null,
      billing_branch_id: warehouse?.billing_branch_id ?? branch?.id ?? null,
      billing_branch_code: branch?.code ?? null,
      billing_branch_city: branch?.city ?? null,
      billing_branch_state: branch?.state ?? null,
      fiscal_configuration_id: fiscal?.id ?? branch?.fiscal_configuration_id ?? null,
      fiscal_razon_social: fiscal?.razon_social ?? null,
      fiscal_rfc: fiscal?.rfc ?? null,
    };
  }
}
