import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { folioPrefix, warehouseFolioScope } from '../billing/utils/company-folio.util';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { InventoryBatch } from '../../entities/purchase-orders/inventory-batch.entity';
import { InventoryStockLedgerMovementType } from '../../entities/inventory/inventory-stock-ledger-movement-type.enum';
import { WasteRecord } from '../../entities/waste/waste-record.entity';
import {
  WASTE_REASON_LABELS,
  WasteReason,
  WasteResolutionStatus,
  WasteSource,
} from '../../entities/waste/waste.enums';
import {
  InventoryStockLedgerService,
  STOCK_LEDGER_REFERENCE,
} from '../inventory/services/inventory-stock-ledger.service';
import { InventoryStockLedgerValuationService } from '../inventory/services/inventory-stock-ledger-valuation.service';
import { parseDbDateTimeAsUtc } from '../../common/utils/api-datetime.util';
import {
  CreateWasteDto,
  UpdateWasteResolutionDto,
  WasteListQueryDto,
  WasteReportQueryDto,
} from './dto/waste.dto';

const QTY_EPSILON = 0.0005;

function roundQty(value: number): number {
  return parseFloat((Number(value) || 0).toFixed(3));
}

function roundMoney(value: number): number {
  return Math.round((Number(value) || 0) * 100) / 100;
}

function toNumber(value: unknown): number {
  const parsed = parseFloat(String(value ?? 0));
  return Number.isFinite(parsed) ? parsed : 0;
}

function toNullableNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = parseFloat(String(value));
  return Number.isFinite(parsed) ? parsed : null;
}

/** Parámetros para sacar merma de un lote dentro de una transacción. */
export type RegisterWasteFromBatchParams = {
  tenantId: string;
  batchId: string;
  /** Cantidad en la UOM base del lote. */
  quantity: number;
  source: WasteSource;
  reason: WasteReason;
  notes?: string | null;
  evidenceUrl?: string | null;
  userId: string;
  purchaseOrderReceptionId?: string | null;
  /** Abrir seguimiento con el proveedor si el lote viene de una OC. */
  claimVendor?: boolean;
  occurredAt?: Date;
};

export type WasteRow = {
  id: string;
  folio: string;
  number: number;
  source: WasteSource;
  reason: WasteReason;
  product_id: string;
  product_name: string | null;
  product_sku: string | null;
  inventory_batch_id: string | null;
  batch_number: string | null;
  warehouse_id: string;
  warehouse_name: string | null;
  quantity: number;
  uom_id: string;
  uom_name: string | null;
  unit_cost: number | null;
  total_cost: number | null;
  notes: string | null;
  evidence_url: string | null;
  purchase_order_id: string | null;
  purchase_order_folio: string | null;
  purchase_order_reception_id: string | null;
  vendor_id: string | null;
  vendor_name: string | null;
  resolution_status: WasteResolutionStatus | null;
  resolution_date: string | null;
  resolution_notes: string | null;
  occurred_at: Date | null;
  created_by: string | null;
  created_by_name: string | null;
};

/**
 * Mermas: registro, consulta, reporte y seguimiento con proveedor.
 * Toda merma de un lote descuenta existencia y deja salida "waste" en el kardex.
 */
@Injectable()
export class WasteService {
  private readonly logger = new Logger(WasteService.name);

  constructor(
    @InjectRepository(WasteRecord)
    private readonly wasteRepo: Repository<WasteRecord>,
    private readonly stockLedger: InventoryStockLedgerService,
    private readonly stockLedgerValuation: InventoryStockLedgerValuationService,
    private readonly dataSource: DataSource,
  ) {}

  /**
   * Saca merma de un lote: descuenta existencia, escribe la salida en el kardex
   * y guarda el registro. Debe correr dentro de la transacción del llamador.
   */
  async registerFromBatch(
    manager: EntityManager,
    params: RegisterWasteFromBatchParams,
  ): Promise<WasteRecord> {
    const quantity = roundQty(params.quantity);
    if (quantity <= 0) {
      throw new BadRequestException('La cantidad de merma debe ser mayor a cero');
    }

    const batch = await manager
      .createQueryBuilder(InventoryBatch, 'batch')
      .where('batch.id = :id', { id: params.batchId })
      .andWhere('batch.tenant_id = :tenantId', { tenantId: params.tenantId })
      .setLock('pessimistic_write')
      .getOne();
    if (!batch) {
      throw new NotFoundException('Lote no encontrado');
    }

    const available = roundQty(toNumber(batch.available_quantity));
    if (quantity - available > QTY_EPSILON) {
      throw new BadRequestException(
        `La merma (${quantity}) es mayor que la existencia del lote ${batch.batch_number} (${available})`,
      );
    }

    batch.available_quantity = roundQty(available - quantity);
    await manager.getRepository(InventoryBatch).save(batch);

    const valuation = await this.stockLedgerValuation.resolveFromBatchId(
      params.tenantId,
      batch.id,
      manager,
    );

    const purchase = batch.purchase_order_batch_id
      ? await manager.query(
          `SELECT id, vendor_id FROM inv_s_purchase_order_batch WHERE id = ? AND tenant_id = ? LIMIT 1`,
          [batch.purchase_order_batch_id, params.tenantId],
        )
      : [];
    const purchaseRow: { id: string; vendor_id: string | null } | undefined = purchase[0];
    const purchaseRelated =
      !!purchaseRow &&
      (params.source === WasteSource.PURCHASE_RECEIPT || params.claimVendor === true);

    const scope = await warehouseFolioScope(manager, params.tenantId, batch.warehouse_id);
    const number = await this.nextNumber(manager, params.tenantId, scope?.code);
    const folio = `${folioPrefix('MER', scope)}-${String(number).padStart(6, '0')}`;
    const unitCost = valuation.unitCostMxn != null ? Number(valuation.unitCostMxn) : null;
    const occurredAt = params.occurredAt ?? new Date();

    const record = manager.getRepository(WasteRecord).create({
      tenant_id: params.tenantId,
      number,
      series: scope?.code ?? '',
      folio,
      source: params.source,
      product_id: batch.product_id,
      inventory_batch_id: batch.id,
      warehouse_id: batch.warehouse_id,
      quantity,
      uom_id: batch.uom_id,
      unit_cost: unitCost,
      total_cost: unitCost != null ? roundMoney(unitCost * quantity) : null,
      reason: params.reason,
      notes: params.notes ?? null,
      evidence_url: params.evidenceUrl ?? null,
      purchase_order_id: purchaseRow?.id ?? null,
      purchase_order_detail_id: batch.purchase_order_detail_id ?? null,
      purchase_order_reception_id: params.purchaseOrderReceptionId ?? null,
      vendor_id: purchaseRow?.vendor_id ?? null,
      resolution_status: purchaseRelated ? WasteResolutionStatus.PENDING : null,
      occurred_at: occurredAt,
      created_by: params.userId,
    });
    const saved = await manager.getRepository(WasteRecord).save(record);

    await this.stockLedger.append(
      {
        tenantId: params.tenantId,
        productId: batch.product_id,
        warehouseId: batch.warehouse_id,
        uomId: batch.uom_id,
        inventoryBatchId: batch.id,
        movementType: InventoryStockLedgerMovementType.WASTE,
        quantityDelta: -quantity,
        unitCostMxn: unitCost,
        unitSalePriceMxn: valuation.unitSalePriceMxn,
        occurredAt,
        referenceType: STOCK_LEDGER_REFERENCE.WASTE_RECORD,
        referenceId: saved.id,
        referenceFolio: folio,
        createdBy: params.userId,
        notes: `Salida por merma (${WASTE_REASON_LABELS[params.reason]})${params.notes ? `: ${params.notes}` : ''}`,
      },
      manager,
    );

    return saved;
  }

  /** Merma de un lote en inventario, desde el módulo de Mermas. */
  async createFromInventory(
    tenantId: string,
    userId: string,
    dto: CreateWasteDto,
  ): Promise<WasteRow> {
    const id = await this.dataSource.transaction((manager) =>
      this.registerFromBatch(manager, {
        tenantId,
        batchId: dto.inventory_batch_id,
        quantity: dto.quantity,
        source: dto.source ?? WasteSource.INVENTORY,
        reason: dto.reason,
        notes: dto.notes ?? null,
        evidenceUrl: dto.evidence_url ?? null,
        userId,
        claimVendor: dto.claim_vendor === true,
      }).then((record) => record.id),
    );
    this.logger.log(`Merma registrada ${id} por ${userId}`);
    return this.findOne(tenantId, id);
  }

  async updateResolution(
    tenantId: string,
    userId: string,
    id: string,
    dto: UpdateWasteResolutionDto,
  ): Promise<WasteRow> {
    const record = await this.wasteRepo.findOne({ where: { id, tenant_id: tenantId } });
    if (!record) {
      throw new NotFoundException('Merma no encontrada');
    }
    if (!record.purchase_order_id) {
      throw new BadRequestException(
        'Solo las mermas ligadas a una orden de compra llevan seguimiento con el proveedor',
      );
    }
    const resolved = dto.resolution_status !== WasteResolutionStatus.PENDING;
    record.resolution_status = dto.resolution_status;
    record.resolution_date = resolved
      ? dto.resolution_date ?? new Date().toISOString().slice(0, 10)
      : null;
    record.resolution_notes = dto.resolution_notes ?? null;
    record.resolved_by = resolved ? userId : null;
    await this.wasteRepo.save(record);
    return this.findOne(tenantId, id);
  }

  async findOne(tenantId: string, id: string): Promise<WasteRow> {
    const rows = await this.queryRows(tenantId, 'w.id = ?', [id], 1, 0);
    if (!rows.length) {
      throw new NotFoundException('Merma no encontrada');
    }
    return rows[0];
  }

  /** Listado con filtros, paginación y totales del periodo filtrado. */
  async list(tenantId: string, query: WasteListQueryDto) {
    const { where, params } = this.buildFilters(query);
    const page = query.page ?? 1;
    const limit = query.limit ?? 50;

    const [rows, totals, byReason, bySource] = await Promise.all([
      this.queryRows(tenantId, where, params, limit, (page - 1) * limit),
      this.dataSource.query(
        `
        SELECT COUNT(*) AS total_records,
               COALESCE(SUM(w.total_cost), 0) AS total_cost,
               SUM(CASE WHEN w.resolution_status = 'pending' THEN 1 ELSE 0 END) AS pending_count,
               COALESCE(SUM(CASE WHEN w.resolution_status = 'pending' THEN w.total_cost ELSE 0 END), 0) AS pending_cost,
               COALESCE(SUM(CASE WHEN w.resolution_status IN ('replaced', 'credit_note') THEN w.total_cost ELSE 0 END), 0) AS recovered_cost
        FROM inv_s_waste_records w
        LEFT JOIN products p ON p.id = w.product_id
        LEFT JOIN inv_s_batches b ON b.id = w.inventory_batch_id
        WHERE w.tenant_id = ? AND ${where}
        `,
        [tenantId, ...params],
      ),
      this.dataSource.query(
        `
        SELECT w.reason, COUNT(*) AS records, COALESCE(SUM(w.total_cost), 0) AS total_cost
        FROM inv_s_waste_records w
        LEFT JOIN products p ON p.id = w.product_id
        LEFT JOIN inv_s_batches b ON b.id = w.inventory_batch_id
        WHERE w.tenant_id = ? AND ${where}
        GROUP BY w.reason
        ORDER BY total_cost DESC
        `,
        [tenantId, ...params],
      ),
      this.dataSource.query(
        `
        SELECT w.source, COUNT(*) AS records, COALESCE(SUM(w.total_cost), 0) AS total_cost
        FROM inv_s_waste_records w
        LEFT JOIN products p ON p.id = w.product_id
        LEFT JOIN inv_s_batches b ON b.id = w.inventory_batch_id
        WHERE w.tenant_id = ? AND ${where}
        GROUP BY w.source
        `,
        [tenantId, ...params],
      ),
    ]);

    const summary = totals[0] ?? {};
    const total = Number(summary.total_records ?? 0);
    return {
      data: rows,
      total,
      page,
      limit,
      stats: {
        total_records: total,
        total_cost: roundMoney(toNumber(summary.total_cost)),
        pending_count: Number(summary.pending_count ?? 0),
        pending_cost: roundMoney(toNumber(summary.pending_cost)),
        recovered_cost: roundMoney(toNumber(summary.recovered_cost)),
        by_reason: byReason.map((row: any) => ({
          reason: row.reason as WasteReason,
          label: WASTE_REASON_LABELS[row.reason as WasteReason] ?? row.reason,
          records: Number(row.records ?? 0),
          total_cost: roundMoney(toNumber(row.total_cost)),
        })),
        by_source: bySource.map((row: any) => ({
          source: row.source as WasteSource,
          records: Number(row.records ?? 0),
          total_cost: roundMoney(toNumber(row.total_cost)),
        })),
      },
    };
  }

  /** Reporte por producto y por mes en el periodo. */
  async report(tenantId: string, query: WasteReportQueryDto) {
    const { where, params } = this.buildFilters(query);
    const [byProduct, byMonth] = await Promise.all([
      this.dataSource.query(
        `
        SELECT w.product_id, p.name AS product_name, p.sku AS product_sku,
               u.name AS uom_name,
               COUNT(*) AS records,
               COALESCE(SUM(w.quantity), 0) AS quantity,
               COALESCE(SUM(w.total_cost), 0) AS total_cost,
               SUM(CASE WHEN w.reason = 'quality' THEN w.total_cost ELSE 0 END) AS cost_quality,
               SUM(CASE WHEN w.reason = 'expiration' THEN w.total_cost ELSE 0 END) AS cost_expiration,
               SUM(CASE WHEN w.reason = 'damage' THEN w.total_cost ELSE 0 END) AS cost_damage,
               SUM(CASE WHEN w.reason = 'return' THEN w.total_cost ELSE 0 END) AS cost_return,
               SUM(CASE WHEN w.reason = 'other' THEN w.total_cost ELSE 0 END) AS cost_other
        FROM inv_s_waste_records w
        LEFT JOIN products p ON p.id = w.product_id
        LEFT JOIN uom_catalog u ON u.id = w.uom_id
        LEFT JOIN inv_s_batches b ON b.id = w.inventory_batch_id
        WHERE w.tenant_id = ? AND ${where}
        GROUP BY w.product_id, p.name, p.sku, u.name
        ORDER BY total_cost DESC
        LIMIT 500
        `,
        [tenantId, ...params],
      ),
      this.dataSource.query(
        `
        SELECT DATE_FORMAT(w.occurred_at, '%Y-%m') AS period,
               COUNT(*) AS records,
               COALESCE(SUM(w.total_cost), 0) AS total_cost
        FROM inv_s_waste_records w
        LEFT JOIN products p ON p.id = w.product_id
        LEFT JOIN inv_s_batches b ON b.id = w.inventory_batch_id
        WHERE w.tenant_id = ? AND ${where}
        GROUP BY period
        ORDER BY period ASC
        `,
        [tenantId, ...params],
      ),
    ]);

    return {
      by_product: byProduct.map((row: any) => ({
        product_id: row.product_id,
        product_name: row.product_name ?? null,
        product_sku: row.product_sku ?? null,
        uom_name: row.uom_name ?? null,
        records: Number(row.records ?? 0),
        quantity: roundQty(toNumber(row.quantity)),
        total_cost: roundMoney(toNumber(row.total_cost)),
        cost_by_reason: {
          quality: roundMoney(toNumber(row.cost_quality)),
          expiration: roundMoney(toNumber(row.cost_expiration)),
          damage: roundMoney(toNumber(row.cost_damage)),
          return: roundMoney(toNumber(row.cost_return)),
          other: roundMoney(toNumber(row.cost_other)),
        },
      })),
      by_period: byMonth.map((row: any) => ({
        period: row.period,
        records: Number(row.records ?? 0),
        total_cost: roundMoney(toNumber(row.total_cost)),
      })),
    };
  }

  /** Mermas de una OC (pestaña Recepciones de la orden). */
  async listForPurchaseOrder(tenantId: string, purchaseOrderId: string): Promise<WasteRow[]> {
    return this.queryRows(tenantId, 'w.purchase_order_id = ?', [purchaseOrderId], 500, 0);
  }

  /** Lotes con existencia para capturar merma (buscador del diálogo). */
  async searchBatches(tenantId: string, search: string | undefined) {
    const term = (search ?? '').trim();
    const params: unknown[] = [tenantId];
    let filter = '';
    if (term) {
      filter = 'AND (b.batch_number LIKE ? OR p.name LIKE ? OR p.sku LIKE ? OR b.source_tag_identifier LIKE ?)';
      const like = `%${term}%`;
      params.push(like, like, like, like);
    }
    const rows = await this.dataSource.query(
      `
      SELECT b.id, b.batch_number, b.source_tag_identifier, b.available_quantity,
             b.product_id, p.name AS product_name, p.sku AS product_sku,
             b.warehouse_id, wh.name AS warehouse_name,
             b.uom_id, u.name AS uom_name,
             b.purchase_order_batch_id, pob.folio AS purchase_order_folio,
             b.created_at
      FROM inv_s_batches b
      JOIN products p ON p.id = b.product_id
      LEFT JOIN warehouses wh ON wh.id = b.warehouse_id
      LEFT JOIN uom_catalog u ON u.id = b.uom_id
      LEFT JOIN inv_s_purchase_order_batch pob ON pob.id = b.purchase_order_batch_id
      WHERE b.tenant_id = ? AND b.available_quantity > 0 ${filter}
      ORDER BY b.created_at DESC
      LIMIT 30
      `,
      params,
    );
    return rows.map((row: any) => ({
      id: row.id,
      batch_number: row.batch_number,
      source_tag_identifier: row.source_tag_identifier ?? null,
      available_quantity: roundQty(toNumber(row.available_quantity)),
      product_id: row.product_id,
      product_name: row.product_name ?? null,
      product_sku: row.product_sku ?? null,
      warehouse_id: row.warehouse_id,
      warehouse_name: row.warehouse_name ?? null,
      uom_id: row.uom_id,
      uom_name: row.uom_name ?? null,
      purchase_order_id: row.purchase_order_batch_id ?? null,
      purchase_order_folio: row.purchase_order_folio ?? null,
      created_at: parseDbDateTimeAsUtc(row.created_at),
    }));
  }

  private buildFilters(query: Partial<WasteListQueryDto>): { where: string; params: unknown[] } {
    const clauses: string[] = ['1 = 1'];
    const params: unknown[] = [];
    if (query.from) {
      clauses.push('w.occurred_at >= ?');
      params.push(`${query.from.slice(0, 10)} 00:00:00`);
    }
    if (query.to) {
      clauses.push('w.occurred_at < DATE_ADD(?, INTERVAL 1 DAY)');
      params.push(`${query.to.slice(0, 10)} 00:00:00`);
    }
    if (query.source) {
      clauses.push('w.source = ?');
      params.push(query.source);
    }
    if (query.reason) {
      clauses.push('w.reason = ?');
      params.push(query.reason);
    }
    if (query.resolution_status) {
      clauses.push('w.resolution_status = ?');
      params.push(query.resolution_status);
    }
    if (query.warehouse_id) {
      clauses.push('w.warehouse_id = ?');
      params.push(query.warehouse_id);
    }
    if (query.product_id) {
      clauses.push('w.product_id = ?');
      params.push(query.product_id);
    }
    if (query.search) {
      const like = `%${query.search}%`;
      clauses.push('(w.folio LIKE ? OR p.name LIKE ? OR p.sku LIKE ? OR b.batch_number LIKE ?)');
      params.push(like, like, like, like);
    }
    return { where: clauses.join(' AND '), params };
  }

  private async queryRows(
    tenantId: string,
    where: string,
    params: unknown[],
    limit: number,
    offset: number,
  ): Promise<WasteRow[]> {
    const rows = await this.dataSource.query(
      `
      SELECT w.*, p.name AS product_name, p.sku AS product_sku,
             b.batch_number, wh.name AS warehouse_name, u.name AS uom_name,
             pob.folio AS purchase_order_folio, v.name AS vendor_name,
             TRIM(CONCAT(COALESCE(cu.first_name, ''), ' ', COALESCE(cu.last_name, ''))) AS created_by_name
      FROM inv_s_waste_records w
      LEFT JOIN products p ON p.id = w.product_id
      LEFT JOIN inv_s_batches b ON b.id = w.inventory_batch_id
      LEFT JOIN warehouses wh ON wh.id = w.warehouse_id
      LEFT JOIN uom_catalog u ON u.id = w.uom_id
      LEFT JOIN inv_s_purchase_order_batch pob ON pob.id = w.purchase_order_id
      LEFT JOIN vendors v ON v.id = w.vendor_id
      LEFT JOIN users cu ON cu.id = w.created_by
      WHERE w.tenant_id = ? AND ${where}
      ORDER BY w.occurred_at DESC, w.number DESC
      LIMIT ? OFFSET ?
      `,
      [tenantId, ...params, limit, offset],
    );
    return rows.map((row: any) => this.mapRow(row));
  }

  private mapRow(row: any): WasteRow {
    return {
      id: row.id,
      folio: row.folio,
      number: Number(row.number),
      source: row.source,
      reason: row.reason,
      product_id: row.product_id,
      product_name: row.product_name ?? null,
      product_sku: row.product_sku ?? null,
      inventory_batch_id: row.inventory_batch_id ?? null,
      batch_number: row.batch_number ?? null,
      warehouse_id: row.warehouse_id,
      warehouse_name: row.warehouse_name ?? null,
      quantity: roundQty(toNumber(row.quantity)),
      uom_id: row.uom_id,
      uom_name: row.uom_name ?? null,
      unit_cost: toNullableNumber(row.unit_cost),
      total_cost: toNullableNumber(row.total_cost),
      notes: row.notes ?? null,
      evidence_url: row.evidence_url ?? null,
      purchase_order_id: row.purchase_order_id ?? null,
      purchase_order_folio: row.purchase_order_folio ?? null,
      purchase_order_reception_id: row.purchase_order_reception_id ?? null,
      vendor_id: row.vendor_id ?? null,
      vendor_name: row.vendor_name ?? null,
      resolution_status: row.resolution_status ?? null,
      resolution_date: row.resolution_date
        ? String(row.resolution_date instanceof Date ? row.resolution_date.toISOString() : row.resolution_date).slice(0, 10)
        : null,
      resolution_notes: row.resolution_notes ?? null,
      occurred_at: parseDbDateTimeAsUtc(row.occurred_at),
      created_by: row.created_by ?? null,
      created_by_name: row.created_by_name || null,
    };
  }

  private async nextNumber(manager: EntityManager, tenantId: string, series?: string): Promise<number> {
    const rows = await manager.query(
      `SELECT COALESCE(MAX(number), 0) AS last_number FROM inv_s_waste_records WHERE tenant_id = ?${series ? ' AND series = ?' : ''} FOR UPDATE`,
      series ? [tenantId, series] : [tenantId],
    );
    return Number(rows[0]?.last_number ?? 0) + 1;
  }
}
