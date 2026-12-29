"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var WasteService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.WasteService = void 0;
const common_1 = require("@nestjs/common");
const company_folio_util_1 = require("../billing/utils/company-folio.util");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const inventory_batch_entity_1 = require("../../entities/purchase-orders/inventory-batch.entity");
const inventory_stock_ledger_movement_type_enum_1 = require("../../entities/inventory/inventory-stock-ledger-movement-type.enum");
const waste_record_entity_1 = require("../../entities/waste/waste-record.entity");
const waste_enums_1 = require("../../entities/waste/waste.enums");
const inventory_stock_ledger_service_1 = require("../inventory/services/inventory-stock-ledger.service");
const inventory_stock_ledger_valuation_service_1 = require("../inventory/services/inventory-stock-ledger-valuation.service");
const api_datetime_util_1 = require("../../common/utils/api-datetime.util");
const QTY_EPSILON = 0.0005;
function roundQty(value) {
    return parseFloat((Number(value) || 0).toFixed(3));
}
function roundMoney(value) {
    return Math.round((Number(value) || 0) * 100) / 100;
}
function toNumber(value) {
    const parsed = parseFloat(String(value ?? 0));
    return Number.isFinite(parsed) ? parsed : 0;
}
function toNullableNumber(value) {
    if (value === null || value === undefined || value === '')
        return null;
    const parsed = parseFloat(String(value));
    return Number.isFinite(parsed) ? parsed : null;
}
let WasteService = WasteService_1 = class WasteService {
    wasteRepo;
    stockLedger;
    stockLedgerValuation;
    dataSource;
    logger = new common_1.Logger(WasteService_1.name);
    constructor(wasteRepo, stockLedger, stockLedgerValuation, dataSource) {
        this.wasteRepo = wasteRepo;
        this.stockLedger = stockLedger;
        this.stockLedgerValuation = stockLedgerValuation;
        this.dataSource = dataSource;
    }
    async registerFromBatch(manager, params) {
        const quantity = roundQty(params.quantity);
        if (quantity <= 0) {
            throw new common_1.BadRequestException('La cantidad de merma debe ser mayor a cero');
        }
        const batch = await manager
            .createQueryBuilder(inventory_batch_entity_1.InventoryBatch, 'batch')
            .where('batch.id = :id', { id: params.batchId })
            .andWhere('batch.tenant_id = :tenantId', { tenantId: params.tenantId })
            .setLock('pessimistic_write')
            .getOne();
        if (!batch) {
            throw new common_1.NotFoundException('Lote no encontrado');
        }
        const available = roundQty(toNumber(batch.available_quantity));
        if (quantity - available > QTY_EPSILON) {
            throw new common_1.BadRequestException(`La merma (${quantity}) es mayor que la existencia del lote ${batch.batch_number} (${available})`);
        }
        batch.available_quantity = roundQty(available - quantity);
        await manager.getRepository(inventory_batch_entity_1.InventoryBatch).save(batch);
        const valuation = await this.stockLedgerValuation.resolveFromBatchId(params.tenantId, batch.id, manager);
        const purchase = batch.purchase_order_batch_id
            ? await manager.query(`SELECT id, vendor_id FROM inv_s_purchase_order_batch WHERE id = ? AND tenant_id = ? LIMIT 1`, [batch.purchase_order_batch_id, params.tenantId])
            : [];
        const purchaseRow = purchase[0];
        const purchaseRelated = !!purchaseRow &&
            (params.source === waste_enums_1.WasteSource.PURCHASE_RECEIPT || params.claimVendor === true);
        const scope = await (0, company_folio_util_1.warehouseFolioScope)(manager, params.tenantId, batch.warehouse_id);
        const number = await this.nextNumber(manager, params.tenantId, scope?.code);
        const folio = `${(0, company_folio_util_1.folioPrefix)('MER', scope)}-${String(number).padStart(6, '0')}`;
        const unitCost = valuation.unitCostMxn != null ? Number(valuation.unitCostMxn) : null;
        const occurredAt = params.occurredAt ?? new Date();
        const record = manager.getRepository(waste_record_entity_1.WasteRecord).create({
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
            resolution_status: purchaseRelated ? waste_enums_1.WasteResolutionStatus.PENDING : null,
            occurred_at: occurredAt,
            created_by: params.userId,
        });
        const saved = await manager.getRepository(waste_record_entity_1.WasteRecord).save(record);
        await this.stockLedger.append({
            tenantId: params.tenantId,
            productId: batch.product_id,
            warehouseId: batch.warehouse_id,
            uomId: batch.uom_id,
            inventoryBatchId: batch.id,
            movementType: inventory_stock_ledger_movement_type_enum_1.InventoryStockLedgerMovementType.WASTE,
            quantityDelta: -quantity,
            unitCostMxn: unitCost,
            unitSalePriceMxn: valuation.unitSalePriceMxn,
            occurredAt,
            referenceType: inventory_stock_ledger_service_1.STOCK_LEDGER_REFERENCE.WASTE_RECORD,
            referenceId: saved.id,
            referenceFolio: folio,
            createdBy: params.userId,
            notes: `Salida por merma (${waste_enums_1.WASTE_REASON_LABELS[params.reason]})${params.notes ? `: ${params.notes}` : ''}`,
        }, manager);
        return saved;
    }
    async createFromInventory(tenantId, userId, dto) {
        const id = await this.dataSource.transaction((manager) => this.registerFromBatch(manager, {
            tenantId,
            batchId: dto.inventory_batch_id,
            quantity: dto.quantity,
            source: dto.source ?? waste_enums_1.WasteSource.INVENTORY,
            reason: dto.reason,
            notes: dto.notes ?? null,
            evidenceUrl: dto.evidence_url ?? null,
            userId,
            claimVendor: dto.claim_vendor === true,
        }).then((record) => record.id));
        this.logger.log(`Merma registrada ${id} por ${userId}`);
        return this.findOne(tenantId, id);
    }
    async updateResolution(tenantId, userId, id, dto) {
        const record = await this.wasteRepo.findOne({ where: { id, tenant_id: tenantId } });
        if (!record) {
            throw new common_1.NotFoundException('Merma no encontrada');
        }
        if (!record.purchase_order_id) {
            throw new common_1.BadRequestException('Solo las mermas ligadas a una orden de compra llevan seguimiento con el proveedor');
        }
        const resolved = dto.resolution_status !== waste_enums_1.WasteResolutionStatus.PENDING;
        record.resolution_status = dto.resolution_status;
        record.resolution_date = resolved
            ? dto.resolution_date ?? new Date().toISOString().slice(0, 10)
            : null;
        record.resolution_notes = dto.resolution_notes ?? null;
        record.resolved_by = resolved ? userId : null;
        await this.wasteRepo.save(record);
        return this.findOne(tenantId, id);
    }
    async findOne(tenantId, id) {
        const rows = await this.queryRows(tenantId, 'w.id = ?', [id], 1, 0);
        if (!rows.length) {
            throw new common_1.NotFoundException('Merma no encontrada');
        }
        return rows[0];
    }
    async list(tenantId, query) {
        const { where, params } = this.buildFilters(query);
        const page = query.page ?? 1;
        const limit = query.limit ?? 50;
        const [rows, totals, byReason, bySource] = await Promise.all([
            this.queryRows(tenantId, where, params, limit, (page - 1) * limit),
            this.dataSource.query(`
        SELECT COUNT(*) AS total_records,
               COALESCE(SUM(w.total_cost), 0) AS total_cost,
               SUM(CASE WHEN w.resolution_status = 'pending' THEN 1 ELSE 0 END) AS pending_count,
               COALESCE(SUM(CASE WHEN w.resolution_status = 'pending' THEN w.total_cost ELSE 0 END), 0) AS pending_cost,
               COALESCE(SUM(CASE WHEN w.resolution_status IN ('replaced', 'credit_note') THEN w.total_cost ELSE 0 END), 0) AS recovered_cost
        FROM inv_s_waste_records w
        LEFT JOIN products p ON p.id = w.product_id
        LEFT JOIN inv_s_batches b ON b.id = w.inventory_batch_id
        WHERE w.tenant_id = ? AND ${where}
        `, [tenantId, ...params]),
            this.dataSource.query(`
        SELECT w.reason, COUNT(*) AS records, COALESCE(SUM(w.total_cost), 0) AS total_cost
        FROM inv_s_waste_records w
        LEFT JOIN products p ON p.id = w.product_id
        LEFT JOIN inv_s_batches b ON b.id = w.inventory_batch_id
        WHERE w.tenant_id = ? AND ${where}
        GROUP BY w.reason
        ORDER BY total_cost DESC
        `, [tenantId, ...params]),
            this.dataSource.query(`
        SELECT w.source, COUNT(*) AS records, COALESCE(SUM(w.total_cost), 0) AS total_cost
        FROM inv_s_waste_records w
        LEFT JOIN products p ON p.id = w.product_id
        LEFT JOIN inv_s_batches b ON b.id = w.inventory_batch_id
        WHERE w.tenant_id = ? AND ${where}
        GROUP BY w.source
        `, [tenantId, ...params]),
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
                by_reason: byReason.map((row) => ({
                    reason: row.reason,
                    label: waste_enums_1.WASTE_REASON_LABELS[row.reason] ?? row.reason,
                    records: Number(row.records ?? 0),
                    total_cost: roundMoney(toNumber(row.total_cost)),
                })),
                by_source: bySource.map((row) => ({
                    source: row.source,
                    records: Number(row.records ?? 0),
                    total_cost: roundMoney(toNumber(row.total_cost)),
                })),
            },
        };
    }
    async report(tenantId, query) {
        const { where, params } = this.buildFilters(query);
        const [byProduct, byMonth] = await Promise.all([
            this.dataSource.query(`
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
        `, [tenantId, ...params]),
            this.dataSource.query(`
        SELECT DATE_FORMAT(w.occurred_at, '%Y-%m') AS period,
               COUNT(*) AS records,
               COALESCE(SUM(w.total_cost), 0) AS total_cost
        FROM inv_s_waste_records w
        LEFT JOIN products p ON p.id = w.product_id
        LEFT JOIN inv_s_batches b ON b.id = w.inventory_batch_id
        WHERE w.tenant_id = ? AND ${where}
        GROUP BY period
        ORDER BY period ASC
        `, [tenantId, ...params]),
        ]);
        return {
            by_product: byProduct.map((row) => ({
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
            by_period: byMonth.map((row) => ({
                period: row.period,
                records: Number(row.records ?? 0),
                total_cost: roundMoney(toNumber(row.total_cost)),
            })),
        };
    }
    async listForPurchaseOrder(tenantId, purchaseOrderId) {
        return this.queryRows(tenantId, 'w.purchase_order_id = ?', [purchaseOrderId], 500, 0);
    }
    async searchBatches(tenantId, search) {
        const term = (search ?? '').trim();
        const params = [tenantId];
        let filter = '';
        if (term) {
            filter = 'AND (b.batch_number LIKE ? OR p.name LIKE ? OR p.sku LIKE ? OR b.source_tag_identifier LIKE ?)';
            const like = `%${term}%`;
            params.push(like, like, like, like);
        }
        const rows = await this.dataSource.query(`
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
      `, params);
        return rows.map((row) => ({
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
            created_at: (0, api_datetime_util_1.parseDbDateTimeAsUtc)(row.created_at),
        }));
    }
    buildFilters(query) {
        const clauses = ['1 = 1'];
        const params = [];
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
    async queryRows(tenantId, where, params, limit, offset) {
        const rows = await this.dataSource.query(`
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
      `, [tenantId, ...params, limit, offset]);
        return rows.map((row) => this.mapRow(row));
    }
    mapRow(row) {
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
            occurred_at: (0, api_datetime_util_1.parseDbDateTimeAsUtc)(row.occurred_at),
            created_by: row.created_by ?? null,
            created_by_name: row.created_by_name || null,
        };
    }
    async nextNumber(manager, tenantId, series) {
        const rows = await manager.query(`SELECT COALESCE(MAX(number), 0) AS last_number FROM inv_s_waste_records WHERE tenant_id = ?${series ? ' AND series = ?' : ''} FOR UPDATE`, series ? [tenantId, series] : [tenantId]);
        return Number(rows[0]?.last_number ?? 0) + 1;
    }
};
exports.WasteService = WasteService;
exports.WasteService = WasteService = WasteService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(waste_record_entity_1.WasteRecord)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        inventory_stock_ledger_service_1.InventoryStockLedgerService,
        inventory_stock_ledger_valuation_service_1.InventoryStockLedgerValuationService,
        typeorm_2.DataSource])
], WasteService);
//# sourceMappingURL=waste.service.js.map