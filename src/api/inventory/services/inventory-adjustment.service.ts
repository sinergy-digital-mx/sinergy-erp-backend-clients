import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, DataSource, EntityManager, In, Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { InventoryAdjustment } from '../../../entities/inventory/inventory-adjustment.entity';
import { InventoryAdjustmentLine } from '../../../entities/inventory/inventory-adjustment-line.entity';
import {
  INVENTORY_ADJUSTMENT_BATCH_TAG,
  INVENTORY_ADJUSTMENT_LINE_TYPE_LABELS,
  INVENTORY_ADJUSTMENT_REASON_LABELS,
  INVENTORY_ADJUSTMENT_STATUS_LABELS,
  InventoryAdjustmentLineType,
  InventoryAdjustmentReason,
  InventoryAdjustmentStatus,
} from '../../../entities/inventory/inventory-adjustment.enums';
import { InventoryBatch } from '../../../entities/purchase-orders/inventory-batch.entity';
import { Product } from '../../../entities/products/product.entity';
import { ProductUoM } from '../../../entities/products/product-uom.entity';
import { ProductItemKind } from '../../../entities/products/product-item-kind.enum';
import { User } from '../../../entities/users/user.entity';
import { Warehouse } from '../../../entities/warehouse/warehouse.entity';
import { InventoryStockLedgerMovementType } from '../../../entities/inventory/inventory-stock-ledger-movement-type.enum';
import { S3Service } from '../../../common/services/s3.service';
import { BatchNumberGeneratorService } from '../../purchase-orders/services/batch-number-generator.service';
import {
  ADJUSTMENT_EVIDENCE_MAX_BYTES,
  ADJUSTMENT_EVIDENCE_MIME_TYPES,
  CreateInventoryAdjustmentDto,
  InventoryAdjustmentActionDto,
  InventoryAdjustmentBatchLookupDto,
  InventoryAdjustmentLineDto,
  InventoryAdjustmentProductLookupDto,
  InventoryAdjustmentSummaryQueryDto,
  QueryInventoryAdjustmentDto,
  RejectInventoryAdjustmentDto,
  UpdateInventoryAdjustmentDto,
} from '../dto/inventory-adjustment.dto';
import {
  InventoryStockLedgerService,
  STOCK_LEDGER_REFERENCE,
} from './inventory-stock-ledger.service';
import { InventoryStockLedgerValuationService } from './inventory-stock-ledger-valuation.service';
import {
  computeReclassifiedUnitCost,
  roundAdjustmentMoney,
  roundAdjustmentQty,
} from '../utils/inventory-adjustment.util';

const OPEN_STATUSES = [InventoryAdjustmentStatus.DRAFT, InventoryAdjustmentStatus.SUBMITTED];

type EvidenceFile = { buffer: Buffer; originalname: string; mimetype: string; size: number };

/**
 * Ajustes de inventario (AJI): entradas manuales y reclasificaciones.
 * Borrador → en autorización → autorizado (aplica lotes y kardex en una transacción).
 */
@Injectable()
export class InventoryAdjustmentService {
  private readonly logger = new Logger(InventoryAdjustmentService.name);

  constructor(
    @InjectRepository(InventoryAdjustment)
    private readonly adjustmentRepo: Repository<InventoryAdjustment>,
    @InjectRepository(InventoryAdjustmentLine)
    private readonly lineRepo: Repository<InventoryAdjustmentLine>,
    @InjectRepository(InventoryBatch)
    private readonly batchRepo: Repository<InventoryBatch>,
    @InjectRepository(Product)
    private readonly productRepo: Repository<Product>,
    @InjectRepository(ProductUoM)
    private readonly productUomRepo: Repository<ProductUoM>,
    @InjectRepository(Warehouse)
    private readonly warehouseRepo: Repository<Warehouse>,
    private readonly stockLedger: InventoryStockLedgerService,
    private readonly valuation: InventoryStockLedgerValuationService,
    private readonly batchNumberGenerator: BatchNumberGeneratorService,
    private readonly s3: S3Service,
    private readonly dataSource: DataSource,
  ) {}

  // ---------------------------------------------------------------------------
  // Consultas
  // ---------------------------------------------------------------------------

  async findAll(tenantId: string, filters: QueryInventoryAdjustmentDto) {
    const query = this.adjustmentRepo
      .createQueryBuilder('adj')
      .leftJoinAndSelect('adj.warehouse', 'warehouse')
      .leftJoinAndSelect('warehouse.billing_branch', 'branch')
      .leftJoinAndSelect('branch.fiscal_configuration', 'fiscal')
      .leftJoinAndSelect('adj.created_by_user', 'created_by_user')
      .leftJoinAndSelect('adj.authorized_by_user', 'authorized_by_user')
      .where('adj.tenant_id = :tenantId', { tenantId });

    if (filters.status) {
      query.andWhere('adj.status = :status', { status: filters.status });
    }
    if (filters.warehouse_id) {
      query.andWhere('adj.warehouse_id = :warehouseId', { warehouseId: filters.warehouse_id });
    }
    if (filters.billing_branch_id) {
      query.andWhere('warehouse.billing_branch_id = :branchId', { branchId: filters.billing_branch_id });
    }
    if (filters.fiscal_configuration_id) {
      query.andWhere('branch.fiscal_configuration_id = :fiscalId', {
        fiscalId: filters.fiscal_configuration_id,
      });
    }
    if (filters.created_from) {
      query.andWhere('adj.created_at >= :from', { from: new Date(filters.created_from) });
    }
    if (filters.created_to) {
      query.andWhere('adj.created_at <= :to', { to: new Date(filters.created_to) });
    }
    if (filters.batch_id) {
      query.andWhere(
        `EXISTS (SELECT 1 FROM inv_s_inventory_adjustment_lines bl
          WHERE bl.inventory_adjustment_id = adj.id
            AND (bl.source_batch_id = :batchId OR bl.created_batch_id = :batchId))`,
        { batchId: filters.batch_id },
      );
    }
    const search = filters.search?.trim();
    if (search) {
      query.andWhere(
        new Brackets((qb) => {
          qb.where('adj.folio LIKE :search', { search: `%${search}%` }).orWhere(
            `EXISTS (SELECT 1 FROM inv_s_inventory_adjustment_lines sl
              INNER JOIN products sp ON sp.id = sl.product_id
              WHERE sl.inventory_adjustment_id = adj.id
                AND (sp.name LIKE :search OR sp.sku LIKE :search))`,
            { search: `%${search}%` },
          );
        }),
      );
    }

    const page = filters.page || 1;
    const limit = filters.limit || 20;
    query.orderBy('adj.created_at', 'DESC').skip((page - 1) * limit).take(limit);

    const [rows, total] = await query.getManyAndCount();
    const linesByAdjustment = await this.loadListLines(rows.map((row) => row.id));

    return {
      data: rows.map((row) => this.mapAdjustment(row, linesByAdjustment.get(row.id) ?? [], false)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 0,
    };
  }

  async findById(id: string, tenantId: string) {
    const adjustment = await this.adjustmentRepo
      .createQueryBuilder('adj')
      .leftJoinAndSelect('adj.warehouse', 'warehouse')
      .leftJoinAndSelect('warehouse.billing_branch', 'branch')
      .leftJoinAndSelect('branch.fiscal_configuration', 'fiscal')
      .leftJoinAndSelect('adj.created_by_user', 'created_by_user')
      .leftJoinAndSelect('adj.submitted_by_user', 'submitted_by_user')
      .leftJoinAndSelect('adj.authorized_by_user', 'authorized_by_user')
      .leftJoinAndSelect('adj.rejected_by_user', 'rejected_by_user')
      .leftJoinAndSelect('adj.cancelled_by_user', 'cancelled_by_user')
      .leftJoinAndSelect('adj.lines', 'lines')
      .leftJoinAndSelect('lines.product', 'product')
      .leftJoinAndSelect('lines.uom', 'uom')
      .leftJoinAndSelect('lines.source_batch', 'source_batch')
      .leftJoinAndSelect('source_batch.product', 'source_product')
      .leftJoinAndSelect('source_batch.uom', 'source_uom')
      .leftJoinAndSelect('lines.created_batch', 'created_batch')
      .where('adj.id = :id AND adj.tenant_id = :tenantId', { id, tenantId })
      .orderBy('lines.created_at', 'ASC')
      .getOne();

    if (!adjustment) {
      throw new NotFoundException('Ajuste no encontrado');
    }

    const lines = adjustment.lines ?? [];
    const sourceCosts = await this.loadSourceUnitCosts(
      tenantId,
      lines
        .filter((line) => adjustment.status !== InventoryAdjustmentStatus.POSTED && line.source_batch_id)
        .map((line) => line.source_batch_id as string),
    );
    return this.mapAdjustment(adjustment, lines, true, sourceCosts);
  }

  /** Productos del catálogo (con sus unidades) para el renglón. Incluye productos sin lotes. */
  async lookupProducts(tenantId: string, filters: InventoryAdjustmentProductLookupDto) {
    const query = this.productRepo
      .createQueryBuilder('product')
      .where('product.tenant_id = :tenantId', { tenantId })
      .andWhere('product.is_active = 1')
      .andWhere('(product.item_kind IS NULL OR product.item_kind <> :service)', {
        service: ProductItemKind.Service,
      });

    const search = filters.search?.trim();
    if (search) {
      query.andWhere(
        new Brackets((qb) => {
          qb.where('product.name LIKE :search', { search: `%${search}%` })
            .orWhere('product.sku LIKE :search', { search: `%${search}%` })
            .orWhere('product.external_sku LIKE :search', { search: `%${search}%` });
        }),
      );
    }

    const products = await query.orderBy('product.name', 'ASC').take(30).getMany();
    if (!products.length) {
      return { data: [] };
    }

    const uoms = await this.productUomRepo.find({
      where: { product_id: In(products.map((product) => product.id)) },
      relations: ['uom'],
    });
    const uomsByProduct = new Map<string, ProductUoM[]>();
    for (const uom of uoms) {
      const list = uomsByProduct.get(uom.product_id) ?? [];
      list.push(uom);
      uomsByProduct.set(uom.product_id, list);
    }

    return {
      data: products.map((product) => ({
        id: product.id,
        name: product.name,
        sku: product.sku,
        uoms: (uomsByProduct.get(product.id) ?? [])
          .sort((a, b) => Number(b.is_base) - Number(a.is_base))
          .map((uom) => ({
            uom_id: uom.uom_catalog_id,
            name: uom.uom?.name ?? '',
            is_base: Boolean(uom.is_base),
          })),
      })),
    };
  }

  /** Lotes con existencia del almacén, para elegir el origen de una reclasificación. */
  async lookupSourceBatches(tenantId: string, filters: InventoryAdjustmentBatchLookupDto) {
    await this.requireWarehouse(tenantId, filters.warehouse_id);
    const query = this.batchRepo
      .createQueryBuilder('batch')
      .leftJoinAndSelect('batch.product', 'product')
      .leftJoinAndSelect('batch.uom', 'uom')
      .where('batch.tenant_id = :tenantId', { tenantId })
      .andWhere('batch.warehouse_id = :warehouseId', { warehouseId: filters.warehouse_id })
      .andWhere('batch.available_quantity > 0');

    const search = filters.search?.trim();
    if (search) {
      query.andWhere(
        new Brackets((qb) => {
          qb.where('batch.batch_number LIKE :search', { search: `%${search}%` })
            .orWhere('product.name LIKE :search', { search: `%${search}%` })
            .orWhere('product.sku LIKE :search', { search: `%${search}%` });
        }),
      );
    }

    const batches = await query.orderBy('product.name', 'ASC').addOrderBy('batch.created_at', 'ASC').take(40).getMany();
    const costs = await this.loadSourceUnitCosts(tenantId, batches.map((batch) => batch.id));

    return {
      data: batches.map((batch) => ({
        id: batch.id,
        batch_number: batch.batch_number,
        product_id: batch.product_id,
        product_name: batch.product?.name ?? '',
        product_sku: batch.product?.sku ?? '',
        uom_id: batch.uom_id,
        uom_name: batch.uom?.name ?? '',
        available_quantity: this.formatQty(batch.available_quantity),
        unit_cost_mxn: this.formatMoney(costs.get(batch.id) ?? null),
      })),
    };
  }

  /** Resumen mensual de ajustes autorizados (para contabilidad). */
  async monthlySummary(tenantId: string, filters: InventoryAdjustmentSummaryQueryDto) {
    const months = filters.months || 6;
    const start = new Date();
    start.setUTCDate(1);
    start.setUTCHours(0, 0, 0, 0);
    start.setUTCMonth(start.getUTCMonth() - (months - 1));

    const params: unknown[] = [tenantId, start];
    let fiscalFilter = '';
    if (filters.fiscal_configuration_id) {
      fiscalFilter = 'AND bb.fiscal_configuration_id = ?';
      params.push(filters.fiscal_configuration_id);
    }

    const rows: Array<{
      month: string;
      adjustments: string;
      manual_lines: string;
      manual_value: string | null;
      reclass_lines: string;
      reclass_value: string | null;
    }> = await this.dataSource.query(
      `
      SELECT
        DATE_FORMAT(a.authorized_at, '%Y-%m') AS month,
        COUNT(DISTINCT a.id) AS adjustments,
        SUM(CASE WHEN l.line_type = 'manual_entry' THEN 1 ELSE 0 END) AS manual_lines,
        SUM(CASE WHEN l.line_type = 'manual_entry' THEN l.quantity * COALESCE(l.unit_cost_mxn, 0) ELSE 0 END) AS manual_value,
        SUM(CASE WHEN l.line_type = 'reclassification' THEN 1 ELSE 0 END) AS reclass_lines,
        SUM(CASE WHEN l.line_type = 'reclassification' THEN l.quantity * COALESCE(l.unit_cost_mxn, 0) ELSE 0 END) AS reclass_value
      FROM inv_s_inventory_adjustments a
      INNER JOIN inv_s_inventory_adjustment_lines l ON l.inventory_adjustment_id = a.id
      INNER JOIN warehouses w ON w.id = a.warehouse_id
      LEFT JOIN billing_branches bb ON bb.id = w.billing_branch_id
      WHERE a.tenant_id = ?
        AND a.status = 'posted'
        AND a.authorized_at >= ?
        ${fiscalFilter}
      GROUP BY DATE_FORMAT(a.authorized_at, '%Y-%m')
      ORDER BY month DESC
      `,
      params,
    );

    const byMonth = new Map(rows.map((row) => [row.month, row]));
    const data: Array<Record<string, unknown>> = [];
    for (let index = 0; index < months; index++) {
      const date = new Date(start);
      date.setUTCMonth(start.getUTCMonth() + (months - 1 - index));
      const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
      const row = byMonth.get(key);
      const manualValue = this.parseNumber(row?.manual_value);
      const reclassValue = this.parseNumber(row?.reclass_value);
      data.push({
        month: key,
        adjustments: Number(row?.adjustments ?? 0),
        manual_entry_lines: Number(row?.manual_lines ?? 0),
        manual_entry_value_mxn: this.formatMoney(manualValue),
        reclassification_lines: Number(row?.reclass_lines ?? 0),
        reclassification_value_mxn: this.formatMoney(reclassValue),
        total_value_mxn: this.formatMoney(manualValue + reclassValue),
      });
    }

    return { data };
  }

  // ---------------------------------------------------------------------------
  // Borrador
  // ---------------------------------------------------------------------------

  async create(dto: CreateInventoryAdjustmentDto, tenantId: string, userId: string) {
    await this.requireWarehouse(tenantId, dto.warehouse_id);

    for (let attempt = 0; attempt < 3; attempt++) {
      const folio = await this.generateFolio(tenantId);
      try {
        const saved = await this.adjustmentRepo.save(
          this.adjustmentRepo.create({
            id: uuidv4(),
            tenant_id: tenantId,
            folio,
            warehouse_id: dto.warehouse_id,
            status: InventoryAdjustmentStatus.DRAFT,
            notes: this.cleanText(dto.notes),
            created_by: userId,
          }),
        );
        return this.findById(saved.id, tenantId);
      } catch (error) {
        if (!String((error as Error)?.message ?? '').includes('Duplicate') || attempt === 2) {
          throw error;
        }
      }
    }
    throw new BadRequestException('No se pudo generar el folio del ajuste');
  }

  async update(id: string, dto: UpdateInventoryAdjustmentDto, tenantId: string) {
    const adjustment = await this.requireAdjustment(id, tenantId);
    this.assertStatus(adjustment, [InventoryAdjustmentStatus.DRAFT], 'editar');
    if (dto.notes !== undefined) {
      adjustment.notes = this.cleanText(dto.notes);
    }
    await this.adjustmentRepo.save(adjustment);
    return this.findById(id, tenantId);
  }

  async addLine(id: string, dto: InventoryAdjustmentLineDto, tenantId: string) {
    const adjustment = await this.requireAdjustment(id, tenantId);
    this.assertStatus(adjustment, [InventoryAdjustmentStatus.DRAFT], 'agregar renglones a');
    const values = await this.validateLine(adjustment, dto, tenantId);
    await this.lineRepo.save(
      this.lineRepo.create({ id: uuidv4(), inventory_adjustment_id: adjustment.id, ...values }),
    );
    return this.findById(id, tenantId);
  }

  async updateLine(id: string, lineId: string, dto: InventoryAdjustmentLineDto, tenantId: string) {
    const adjustment = await this.requireAdjustment(id, tenantId);
    this.assertStatus(adjustment, [InventoryAdjustmentStatus.DRAFT], 'editar renglones de');
    const line = await this.requireLine(adjustment.id, lineId);
    const values = await this.validateLine(adjustment, dto, tenantId);
    Object.assign(line, values);
    await this.lineRepo.save(line);
    return this.findById(id, tenantId);
  }

  async removeLine(id: string, lineId: string, tenantId: string) {
    const adjustment = await this.requireAdjustment(id, tenantId);
    this.assertStatus(adjustment, [InventoryAdjustmentStatus.DRAFT], 'quitar renglones de');
    const line = await this.requireLine(adjustment.id, lineId);
    const photo = line.evidence_photo;
    await this.lineRepo.delete({ id: line.id });
    if (photo) {
      await this.safeDeleteFile(photo);
    }
    return this.findById(id, tenantId);
  }

  async uploadEvidence(id: string, lineId: string, file: EvidenceFile | undefined, tenantId: string) {
    const adjustment = await this.requireAdjustment(id, tenantId);
    this.assertStatus(adjustment, [InventoryAdjustmentStatus.DRAFT], 'cambiar la evidencia de');
    const line = await this.requireLine(adjustment.id, lineId);
    if (!file?.buffer?.length) {
      throw new BadRequestException('Adjunta una foto');
    }
    if (!ADJUSTMENT_EVIDENCE_MIME_TYPES.includes(file.mimetype)) {
      throw new BadRequestException('La evidencia debe ser una imagen JPG, PNG o WEBP');
    }
    if (file.size > ADJUSTMENT_EVIDENCE_MAX_BYTES) {
      throw new BadRequestException('La foto no debe pasar de 10 MB');
    }

    const key = await this.s3.uploadEntityFile(
      tenantId,
      'inventory-adjustments',
      adjustment.id,
      'evidence',
      file.buffer,
      file.originalname || 'evidencia.jpg',
      file.mimetype,
    );
    const previous = line.evidence_photo;
    line.evidence_photo = key;
    await this.lineRepo.save(line);
    if (previous) {
      await this.safeDeleteFile(previous);
    }
    return this.findById(id, tenantId);
  }

  async removeEvidence(id: string, lineId: string, tenantId: string) {
    const adjustment = await this.requireAdjustment(id, tenantId);
    this.assertStatus(adjustment, [InventoryAdjustmentStatus.DRAFT], 'cambiar la evidencia de');
    const line = await this.requireLine(adjustment.id, lineId);
    const previous = line.evidence_photo;
    if (previous) {
      line.evidence_photo = null;
      await this.lineRepo.save(line);
      await this.safeDeleteFile(previous);
    }
    return this.findById(id, tenantId);
  }

  async evidenceUrl(id: string, lineId: string, tenantId: string) {
    const adjustment = await this.requireAdjustment(id, tenantId);
    const line = await this.requireLine(adjustment.id, lineId);
    if (!line.evidence_photo) {
      throw new NotFoundException('El renglón no tiene foto de evidencia');
    }
    return { url: await this.s3.getSignedUrl(line.evidence_photo, 900) };
  }

  // ---------------------------------------------------------------------------
  // Flujo
  // ---------------------------------------------------------------------------

  async submit(id: string, tenantId: string, userId: string) {
    const adjustment = await this.requireAdjustment(id, tenantId);
    this.assertStatus(adjustment, [InventoryAdjustmentStatus.DRAFT], 'enviar');
    const lines = await this.lineRepo.find({ where: { inventory_adjustment_id: adjustment.id } });
    if (!lines.length) {
      throw new BadRequestException('Agrega al menos un renglón');
    }
    await this.assertSourceAvailability(lines, tenantId, this.dataSource.manager);

    adjustment.status = InventoryAdjustmentStatus.SUBMITTED;
    adjustment.submitted_by = userId;
    adjustment.submitted_at = new Date();
    await this.adjustmentRepo.save(adjustment);
    return this.findById(id, tenantId);
  }

  async authorize(id: string, dto: InventoryAdjustmentActionDto, tenantId: string, userId: string) {
    await this.requireAdjustment(id, tenantId);
    const qr = this.dataSource.createQueryRunner();
    await qr.connect();
    await qr.startTransaction();

    try {
      const manager = qr.manager;
      const locked = await manager
        .createQueryBuilder(InventoryAdjustment, 'adj')
        .where('adj.id = :id AND adj.tenant_id = :tenantId', { id, tenantId })
        .setLock('pessimistic_write')
        .getOne();
      if (!locked) {
        throw new NotFoundException('Ajuste no encontrado');
      }
      if (locked.status !== InventoryAdjustmentStatus.SUBMITTED) {
        throw new BadRequestException('Solo se puede autorizar un ajuste en autorización');
      }

      const lines = await manager.find(InventoryAdjustmentLine, {
        where: { inventory_adjustment_id: locked.id },
        order: { created_at: 'ASC' },
      });
      if (!lines.length) {
        throw new BadRequestException('El ajuste no tiene renglones');
      }

      const authorizedAt = new Date();
      for (const line of lines) {
        await this.applyLine(locked, line, tenantId, userId, authorizedAt, manager);
      }

      locked.status = InventoryAdjustmentStatus.POSTED;
      locked.authorized_by = userId;
      locked.authorized_at = authorizedAt;
      locked.authorization_notes = this.cleanText(dto.notes);
      await manager.save(InventoryAdjustment, locked);

      await qr.commitTransaction();
      this.logger.log(`Ajuste ${locked.folio} autorizado por ${userId}`);
    } catch (error) {
      await qr.rollbackTransaction();
      throw error;
    } finally {
      await qr.release();
    }

    return this.findById(id, tenantId);
  }

  async reject(id: string, dto: RejectInventoryAdjustmentDto, tenantId: string, userId: string) {
    const adjustment = await this.requireAdjustment(id, tenantId);
    this.assertStatus(adjustment, [InventoryAdjustmentStatus.SUBMITTED], 'rechazar');
    adjustment.status = InventoryAdjustmentStatus.DRAFT;
    adjustment.rejected_by = userId;
    adjustment.rejected_at = new Date();
    adjustment.rejection_reason = dto.reason.trim();
    adjustment.submitted_by = null;
    adjustment.submitted_at = null;
    await this.adjustmentRepo.save(adjustment);
    return this.findById(id, tenantId);
  }

  async cancel(id: string, dto: InventoryAdjustmentActionDto, tenantId: string, userId: string) {
    const adjustment = await this.requireAdjustment(id, tenantId);
    this.assertStatus(adjustment, OPEN_STATUSES, 'cancelar');
    adjustment.status = InventoryAdjustmentStatus.CANCELLED;
    adjustment.cancelled_by = userId;
    adjustment.cancelled_at = new Date();
    adjustment.cancellation_reason = this.cleanText(dto.notes);
    await this.adjustmentRepo.save(adjustment);
    return this.findById(id, tenantId);
  }

  // ---------------------------------------------------------------------------
  // Aplicación (dentro de la transacción de autorizar)
  // ---------------------------------------------------------------------------

  private async applyLine(
    adjustment: InventoryAdjustment,
    line: InventoryAdjustmentLine,
    tenantId: string,
    userId: string,
    occurredAt: Date,
    manager: EntityManager,
  ): Promise<void> {
    const quantity = roundAdjustmentQty(this.parseNumber(line.quantity));
    const reasonLabel = INVENTORY_ADJUSTMENT_REASON_LABELS[line.reason] ?? line.reason;
    const ledgerNotes = line.notes ? `${reasonLabel}: ${line.notes}` : reasonLabel;

    let unitCost: number | null;
    let movementType: InventoryStockLedgerMovementType;
    let source: InventoryBatch | null = null;

    if (line.line_type === InventoryAdjustmentLineType.RECLASSIFICATION) {
      source = await manager
        .createQueryBuilder(InventoryBatch, 'batch')
        .where('batch.id = :id AND batch.tenant_id = :tenantId', {
          id: line.source_batch_id,
          tenantId,
        })
        .setLock('pessimistic_write')
        .getOne();
      if (!source) {
        throw new NotFoundException('No se encontró el lote de origen');
      }
      if (source.warehouse_id !== adjustment.warehouse_id) {
        throw new BadRequestException(`El lote ${source.batch_number} ya no está en el almacén del ajuste`);
      }

      const sourceQty = roundAdjustmentQty(this.parseNumber(line.source_quantity));
      const before = roundAdjustmentQty(this.parseNumber(source.available_quantity));
      if (sourceQty <= 0 || sourceQty - before > 0.0005) {
        throw new BadRequestException(
          `El lote ${source.batch_number} solo tiene ${this.formatQty(before)} disponibles; el ajuste pide ${this.formatQty(sourceQty)}. Corrige el renglón y vuelve a enviarlo.`,
        );
      }

      const sourceValuation = await this.valuation.resolveFromBatchId(tenantId, source.id, manager);
      unitCost = computeReclassifiedUnitCost(sourceValuation.unitCostMxn, sourceQty, quantity);

      const after = roundAdjustmentQty(before - sourceQty);
      source.available_quantity = after;
      await manager.save(InventoryBatch, source);
      line.source_quantity_before_post = before;
      line.source_quantity_after_post = after;

      await this.stockLedger.append(
        {
          tenantId,
          productId: source.product_id,
          warehouseId: source.warehouse_id,
          uomId: source.uom_id,
          inventoryBatchId: source.id,
          movementType: InventoryStockLedgerMovementType.RECLASSIFICATION,
          quantityDelta: -sourceQty,
          unitCostMxn: sourceValuation.unitCostMxn,
          unitSalePriceMxn: sourceValuation.unitSalePriceMxn,
          occurredAt,
          referenceType: STOCK_LEDGER_REFERENCE.INVENTORY_ADJUSTMENT,
          referenceId: adjustment.id,
          referenceFolio: adjustment.folio,
          createdBy: userId,
          notes: ledgerNotes,
        },
        manager,
      );
      movementType = InventoryStockLedgerMovementType.RECLASSIFICATION;
    } else {
      unitCost = roundAdjustmentMoney(this.parseNumber(line.unit_cost_mxn));
      if (!(unitCost > 0)) {
        throw new BadRequestException('La entrada manual necesita costo unitario');
      }
      movementType = InventoryStockLedgerMovementType.MANUAL_ENTRY;
    }

    const batchNumber = await this.batchNumberGenerator.generateBatchNumber(
      adjustment.warehouse_id,
      tenantId,
      manager,
    );
    const created = manager.create(InventoryBatch, {
      id: uuidv4(),
      tenant_id: tenantId,
      batch_number: batchNumber,
      source_tag_identifier: INVENTORY_ADJUSTMENT_BATCH_TAG,
      warehouse_id: adjustment.warehouse_id,
      product_id: line.product_id,
      uom_id: line.uom_id,
      initial_quantity: quantity,
      available_quantity: quantity,
      pedimento_number: source?.pedimento_number ?? null,
      pedimento_entries: source?.pedimento_entries ?? null,
      unit_cost_mxn: unitCost,
      created_by: adjustment.created_by,
    } as Partial<InventoryBatch>);
    await manager.save(InventoryBatch, created);

    const createdValuation = await this.valuation.resolveFromBatchId(tenantId, created.id, manager);
    await this.stockLedger.append(
      {
        tenantId,
        productId: created.product_id,
        warehouseId: created.warehouse_id,
        uomId: created.uom_id,
        inventoryBatchId: created.id,
        movementType,
        quantityDelta: quantity,
        unitCostMxn: unitCost,
        unitSalePriceMxn: createdValuation.unitSalePriceMxn,
        occurredAt,
        referenceType: STOCK_LEDGER_REFERENCE.INVENTORY_ADJUSTMENT,
        referenceId: adjustment.id,
        referenceFolio: adjustment.folio,
        createdBy: userId,
        notes: ledgerNotes,
      },
      manager,
    );

    line.created_batch_id = created.id;
    line.unit_cost_mxn = unitCost;
    await manager.save(InventoryAdjustmentLine, line);
  }

  // ---------------------------------------------------------------------------
  // Validaciones
  // ---------------------------------------------------------------------------

  private async validateLine(
    adjustment: InventoryAdjustment,
    dto: InventoryAdjustmentLineDto,
    tenantId: string,
  ): Promise<Partial<InventoryAdjustmentLine>> {
    const notes = this.cleanText(dto.notes);
    if (dto.reason === InventoryAdjustmentReason.OTHER && !notes) {
      throw new BadRequestException('Escribe una nota cuando el motivo es "Otro"');
    }

    const product = await this.productRepo.findOne({
      where: { id: dto.product_id, tenant_id: tenantId },
    });
    if (!product) {
      throw new NotFoundException('Producto no encontrado');
    }
    if (!product.is_active) {
      throw new BadRequestException(`El producto ${product.sku} está inactivo`);
    }
    if (product.item_kind === ProductItemKind.Service) {
      throw new BadRequestException(`${product.name} es un servicio y no lleva inventario`);
    }

    const uomId = await this.resolveUom(product, dto.uom_id ?? null);
    const quantity = roundAdjustmentQty(Number(dto.quantity));
    if (!(quantity > 0)) {
      throw new BadRequestException('La cantidad que entra debe ser mayor a cero');
    }

    if (dto.line_type === InventoryAdjustmentLineType.RECLASSIFICATION) {
      if (!dto.source_batch_id) {
        throw new BadRequestException('Elige el lote de origen');
      }
      const sourceQty = roundAdjustmentQty(Number(dto.source_quantity ?? 0));
      if (!(sourceQty > 0)) {
        throw new BadRequestException('Captura cuánto sale del lote de origen');
      }
      const source = await this.batchRepo.findOne({
        where: { id: dto.source_batch_id, tenant_id: tenantId },
      });
      if (!source) {
        throw new NotFoundException('Lote de origen no encontrado');
      }
      if (source.warehouse_id !== adjustment.warehouse_id) {
        throw new BadRequestException(`El lote ${source.batch_number} no está en el almacén del ajuste`);
      }
      const available = roundAdjustmentQty(this.parseNumber(source.available_quantity));
      if (sourceQty - available > 0.0005) {
        throw new BadRequestException(
          `El lote ${source.batch_number} solo tiene ${this.formatQty(available)} disponibles`,
        );
      }
      if (source.product_id === product.id && source.uom_id === uomId) {
        throw new BadRequestException(
          'El lote de origen ya es de ese producto y unidad; elige el producto correcto',
        );
      }
      return {
        line_type: dto.line_type,
        reason: dto.reason,
        notes,
        source_batch_id: source.id,
        source_quantity: sourceQty,
        product_id: product.id,
        uom_id: uomId,
        quantity,
        unit_cost_mxn: null,
      };
    }

    const unitCost = roundAdjustmentMoney(Number(dto.unit_cost_mxn ?? 0));
    if (!(unitCost > 0)) {
      throw new BadRequestException('Captura el costo unitario de la entrada manual');
    }
    return {
      line_type: dto.line_type,
      reason: dto.reason,
      notes,
      source_batch_id: null,
      source_quantity: null,
      product_id: product.id,
      uom_id: uomId,
      quantity,
      unit_cost_mxn: unitCost,
    };
  }

  private async resolveUom(product: Product, uomId: string | null): Promise<string> {
    const uoms = await this.productUomRepo.find({ where: { product_id: product.id } });
    if (!uoms.length) {
      throw new BadRequestException(
        `${product.name} no tiene unidad de medida configurada; configúrala en el producto`,
      );
    }
    if (uomId) {
      if (!uoms.some((uom) => uom.uom_catalog_id === uomId)) {
        throw new BadRequestException(`La unidad elegida no está configurada en ${product.name}`);
      }
      return uomId;
    }
    return (uoms.find((uom) => uom.is_base) ?? uoms[0]).uom_catalog_id;
  }

  /** La suma pedida por lote de origen no debe pasar de su existencia actual. */
  private async assertSourceAvailability(
    lines: InventoryAdjustmentLine[],
    tenantId: string,
    manager: EntityManager,
  ): Promise<void> {
    const requested = new Map<string, number>();
    for (const line of lines) {
      if (line.line_type !== InventoryAdjustmentLineType.RECLASSIFICATION || !line.source_batch_id) {
        continue;
      }
      requested.set(
        line.source_batch_id,
        (requested.get(line.source_batch_id) ?? 0) + this.parseNumber(line.source_quantity),
      );
    }
    if (!requested.size) {
      return;
    }
    const batches = await manager.find(InventoryBatch, {
      where: { id: In([...requested.keys()]), tenant_id: tenantId },
    });
    for (const batch of batches) {
      const asked = roundAdjustmentQty(requested.get(batch.id) ?? 0);
      const available = roundAdjustmentQty(this.parseNumber(batch.available_quantity));
      if (asked - available > 0.0005) {
        throw new BadRequestException(
          `El lote ${batch.batch_number} solo tiene ${this.formatQty(available)} disponibles; los renglones piden ${this.formatQty(asked)}`,
        );
      }
    }
    if (batches.length !== requested.size) {
      throw new BadRequestException('Uno de los lotes de origen ya no existe');
    }
  }

  // ---------------------------------------------------------------------------
  // Utilidades
  // ---------------------------------------------------------------------------

  private async loadSourceUnitCosts(tenantId: string, batchIds: string[]): Promise<Map<string, number | null>> {
    const map = new Map<string, number | null>();
    for (const batchId of [...new Set(batchIds)]) {
      const valuation = await this.valuation.resolveFromBatchId(tenantId, batchId, this.dataSource.manager);
      map.set(batchId, valuation.unitCostMxn);
    }
    return map;
  }

  private async loadListLines(ids: string[]): Promise<Map<string, InventoryAdjustmentLine[]>> {
    const map = new Map<string, InventoryAdjustmentLine[]>();
    if (!ids.length) {
      return map;
    }
    const lines = await this.lineRepo.find({
      where: { inventory_adjustment_id: In(ids) },
      relations: ['product'],
      order: { created_at: 'ASC' },
    });
    for (const line of lines) {
      const list = map.get(line.inventory_adjustment_id) ?? [];
      list.push(line);
      map.set(line.inventory_adjustment_id, list);
    }
    return map;
  }

  private mapAdjustment(
    adjustment: InventoryAdjustment,
    lines: InventoryAdjustmentLine[],
    detailed: boolean,
    sourceCosts: Map<string, number | null> = new Map(),
  ) {
    const mappedLines = lines.map((line) => this.mapLine(line, sourceCosts));
    const valueIn = mappedLines.reduce((sum, line) => sum + (line.value_in_mxn_number ?? 0), 0);
    const valueOut = mappedLines.reduce((sum, line) => sum + (line.value_out_mxn_number ?? 0), 0);
    const products = [...new Set(mappedLines.map((line) => line.product_name).filter(Boolean))];

    return {
      id: adjustment.id,
      folio: adjustment.folio,
      status: adjustment.status,
      status_label: INVENTORY_ADJUSTMENT_STATUS_LABELS[adjustment.status] ?? adjustment.status,
      warehouse: this.mapWarehouse(adjustment.warehouse, adjustment.warehouse_id),
      notes: adjustment.notes,
      created_by_user: this.mapUser(adjustment.created_by_user, adjustment.created_by),
      created_at: adjustment.created_at,
      submitted_by_user: this.mapUser(adjustment.submitted_by_user, adjustment.submitted_by),
      submitted_at: adjustment.submitted_at,
      authorized_by_user: this.mapUser(adjustment.authorized_by_user, adjustment.authorized_by),
      authorized_at: adjustment.authorized_at,
      authorization_notes: adjustment.authorization_notes,
      rejected_by_user: this.mapUser(adjustment.rejected_by_user, adjustment.rejected_by),
      rejected_at: adjustment.rejected_at,
      rejection_reason: adjustment.rejection_reason,
      cancelled_by_user: this.mapUser(adjustment.cancelled_by_user, adjustment.cancelled_by),
      cancelled_at: adjustment.cancelled_at,
      cancellation_reason: adjustment.cancellation_reason,
      totals: {
        lines: mappedLines.length,
        reclassification_lines: mappedLines.filter(
          (line) => line.line_type === InventoryAdjustmentLineType.RECLASSIFICATION,
        ).length,
        manual_entry_lines: mappedLines.filter(
          (line) => line.line_type === InventoryAdjustmentLineType.MANUAL_ENTRY,
        ).length,
        value_in_mxn: this.formatMoney(valueIn),
        value_out_mxn: this.formatMoney(valueOut),
        products,
      },
      lines: detailed
        ? mappedLines.map(({ value_in_mxn_number, value_out_mxn_number, ...line }) => line)
        : [],
    };
  }

  private mapLine(line: InventoryAdjustmentLine, sourceCosts: Map<string, number | null>) {
    const quantity = this.parseNumber(line.quantity);
    const sourceQty = line.source_quantity == null ? null : this.parseNumber(line.source_quantity);
    const isReclass = line.line_type === InventoryAdjustmentLineType.RECLASSIFICATION;

    let unitCost = line.unit_cost_mxn == null ? null : this.parseNumber(line.unit_cost_mxn);
    let estimated = false;
    let sourceUnitCost: number | null = null;
    if (isReclass && line.source_batch_id) {
      sourceUnitCost = sourceCosts.get(line.source_batch_id) ?? null;
      if (unitCost == null && sourceQty != null) {
        unitCost = computeReclassifiedUnitCost(sourceUnitCost, sourceQty, quantity);
        estimated = unitCost != null;
      }
    }
    const valueIn = unitCost == null ? null : roundAdjustmentMoney(unitCost * quantity);
    const valueOut = isReclass ? valueIn : null;
    const source = line.source_batch;

    return {
      id: line.id,
      line_type: line.line_type,
      line_type_label: INVENTORY_ADJUSTMENT_LINE_TYPE_LABELS[line.line_type] ?? line.line_type,
      reason: line.reason,
      reason_label: INVENTORY_ADJUSTMENT_REASON_LABELS[line.reason] ?? line.reason,
      notes: line.notes,
      source_batch: line.source_batch_id
        ? {
            id: line.source_batch_id,
            batch_number: source?.batch_number ?? '',
            product_id: source?.product_id ?? '',
            product_name: source?.product?.name ?? '',
            product_sku: source?.product?.sku ?? '',
            uom_id: source?.uom_id ?? '',
            uom_name: source?.uom?.name ?? '',
            available_quantity: source ? this.formatQty(source.available_quantity) : null,
            unit_cost_mxn: this.formatMoney(sourceUnitCost),
          }
        : null,
      source_quantity: sourceQty == null ? null : this.formatQty(sourceQty),
      product_id: line.product_id,
      product_name: line.product?.name ?? '',
      product_sku: line.product?.sku ?? '',
      uom_id: line.uom_id,
      uom_name: line.uom?.name ?? '',
      quantity: this.formatQty(quantity),
      unit_cost_mxn: this.formatMoney(unitCost),
      unit_cost_estimated: estimated,
      value_in_mxn: this.formatMoney(valueIn),
      has_evidence: Boolean(line.evidence_photo),
      created_batch: line.created_batch_id
        ? { id: line.created_batch_id, batch_number: line.created_batch?.batch_number ?? '' }
        : null,
      source_quantity_before_post:
        line.source_quantity_before_post == null ? null : this.formatQty(line.source_quantity_before_post),
      source_quantity_after_post:
        line.source_quantity_after_post == null ? null : this.formatQty(line.source_quantity_after_post),
      created_at: line.created_at,
      value_in_mxn_number: valueIn,
      value_out_mxn_number: valueOut,
    };
  }

  private mapWarehouse(warehouse: Warehouse | undefined, fallbackId: string) {
    const branch = warehouse?.billing_branch ?? null;
    const fiscal = branch?.fiscal_configuration ?? null;
    return {
      id: warehouse?.id ?? fallbackId,
      name: warehouse?.name ?? '',
      code: warehouse?.code ?? null,
      billing_branch_id: warehouse?.billing_branch_id ?? branch?.id ?? null,
      billing_branch_code: branch?.code ?? null,
      billing_branch_city: branch?.city ?? null,
      fiscal_configuration_id: fiscal?.id ?? branch?.fiscal_configuration_id ?? null,
      fiscal_razon_social: fiscal?.razon_social ?? null,
      fiscal_rfc: fiscal?.rfc ?? null,
    };
  }

  private mapUser(user: User | null | undefined, fallbackId: string | null) {
    if (!fallbackId) {
      return null;
    }
    return {
      id: fallbackId,
      name: [user?.first_name, user?.last_name].filter(Boolean).join(' ').trim(),
      email: user?.email ?? '',
    };
  }

  private async generateFolio(tenantId: string): Promise<string> {
    const result = await this.adjustmentRepo
      .createQueryBuilder('adj')
      .select("MAX(CAST(SUBSTRING_INDEX(adj.folio, '-', -1) AS UNSIGNED))", 'maxSeq')
      .where('adj.tenant_id = :tenantId', { tenantId })
      .andWhere("adj.folio LIKE 'AJI-%'")
      .getRawOne<{ maxSeq: string | null }>();
    const next = (result?.maxSeq ? Number(result.maxSeq) : 0) + 1;
    return `AJI-${String(next).padStart(6, '0')}`;
  }

  private async requireWarehouse(tenantId: string, warehouseId: string): Promise<Warehouse> {
    const warehouse = await this.warehouseRepo.findOne({ where: { id: warehouseId, tenant_id: tenantId } });
    if (!warehouse) {
      throw new NotFoundException('Almacén no encontrado');
    }
    if (warehouse.status !== 'active') {
      throw new BadRequestException('El almacén no está activo');
    }
    return warehouse;
  }

  private async requireAdjustment(id: string, tenantId: string): Promise<InventoryAdjustment> {
    const adjustment = await this.adjustmentRepo.findOne({ where: { id, tenant_id: tenantId } });
    if (!adjustment) {
      throw new NotFoundException('Ajuste no encontrado');
    }
    return adjustment;
  }

  private async requireLine(adjustmentId: string, lineId: string): Promise<InventoryAdjustmentLine> {
    const line = await this.lineRepo.findOne({
      where: { id: lineId, inventory_adjustment_id: adjustmentId },
    });
    if (!line) {
      throw new NotFoundException('Renglón no encontrado');
    }
    return line;
  }

  private assertStatus(
    adjustment: InventoryAdjustment,
    allowed: InventoryAdjustmentStatus[],
    action: string,
  ): void {
    if (!allowed.includes(adjustment.status)) {
      const label = INVENTORY_ADJUSTMENT_STATUS_LABELS[adjustment.status] ?? adjustment.status;
      throw new BadRequestException(`No se puede ${action} un ajuste ${label.toLowerCase()}`);
    }
  }

  private async safeDeleteFile(key: string): Promise<void> {
    try {
      await this.s3.deleteFile(key);
    } catch (error) {
      this.logger.warn(`No se pudo borrar la evidencia ${key}: ${(error as Error)?.message}`);
    }
  }

  private cleanText(value?: string | null): string | null {
    const trimmed = value?.trim();
    return trimmed ? trimmed : null;
  }

  private parseNumber(value: unknown): number {
    const parsed = parseFloat(String(value ?? 0));
    return Number.isFinite(parsed) ? parsed : 0;
  }

  private formatQty(value: unknown): string {
    return roundAdjustmentQty(this.parseNumber(value)).toFixed(3);
  }

  private formatMoney(value: number | null): string | null {
    return value == null || !Number.isFinite(value) ? null : roundAdjustmentMoney(value).toFixed(4);
  }
}
