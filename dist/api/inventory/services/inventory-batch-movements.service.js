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
Object.defineProperty(exports, "__esModule", { value: true });
exports.InventoryBatchMovementsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const inventory_audit_line_entity_1 = require("../../../entities/inventory/inventory-audit-line.entity");
const inventory_audit_status_enum_1 = require("../../../entities/inventory/inventory-audit-status.enum");
const inventory_transfer_line_entity_1 = require("../../../entities/inventory/inventory-transfer-line.entity");
const inventory_batch_entity_1 = require("../../../entities/purchase-orders/inventory-batch.entity");
const sales_order_batch_allocation_entity_1 = require("../../../entities/sales-orders/sales-order-batch-allocation.entity");
const user_entity_1 = require("../../../entities/users/user.entity");
const inventory_batch_movements_1 = require("../constants/inventory-batch-movements");
const api_datetime_util_1 = require("../../../common/utils/api-datetime.util");
const user_display_name_util_1 = require("../utils/user-display-name.util");
const waste_enums_1 = require("../../../entities/waste/waste.enums");
const inventory_adjustment_enums_1 = require("../../../entities/inventory/inventory-adjustment.enums");
function formatQty(value) {
    const parsed = parseFloat(String(value ?? 0));
    return (Number.isFinite(parsed) ? parsed : 0).toFixed(3);
}
function customerName(customer) {
    if (!customer) {
        return null;
    }
    if (customer.company_name?.trim()) {
        return customer.company_name.trim();
    }
    const person = [customer.name, customer.lastname].filter(Boolean).join(' ').trim();
    return person || null;
}
let InventoryBatchMovementsService = class InventoryBatchMovementsService {
    batchRepo;
    transferLineRepo;
    auditLineRepo;
    allocationRepo;
    userRepo;
    constructor(batchRepo, transferLineRepo, auditLineRepo, allocationRepo, userRepo) {
        this.batchRepo = batchRepo;
        this.transferLineRepo = transferLineRepo;
        this.auditLineRepo = auditLineRepo;
        this.allocationRepo = allocationRepo;
        this.userRepo = userRepo;
    }
    async list(batchId, tenantId) {
        const batch = await this.batchRepo.findOne({
            where: { id: batchId, tenant_id: tenantId },
            relations: ['product', 'uom', 'warehouse', 'purchase_order_batch', 'transferred_from_batch'],
        });
        if (!batch) {
            throw new common_1.NotFoundException(`Lote no encontrado: ${batchId}`);
        }
        const data = await this.listForLoadedBatch(batch);
        return { data, total: data.length };
    }
    async listForLoadedBatch(batch) {
        const [transfers, audits, sales] = await Promise.all([
            this.transferLineRepo
                .createQueryBuilder('line')
                .leftJoinAndSelect('line.inventory_transfer', 'transfer')
                .leftJoinAndSelect('transfer.created_by_user', 'transfer_user')
                .leftJoinAndSelect('transfer.source_warehouse', 'source_wh')
                .leftJoinAndSelect('source_wh.billing_branch', 'source_branch')
                .leftJoinAndSelect('transfer.destination_warehouse', 'dest_wh')
                .leftJoinAndSelect('dest_wh.billing_branch', 'dest_branch')
                .leftJoinAndSelect('line.source_inventory_batch', 'source_batch')
                .leftJoinAndSelect('line.destination_inventory_batch', 'dest_batch')
                .where('line.source_inventory_batch_id = :batchId', { batchId: batch.id })
                .orWhere('line.destination_inventory_batch_id = :destId', { destId: batch.id })
                .orderBy('line.created_at', 'ASC')
                .getMany(),
            this.auditLineRepo
                .createQueryBuilder('line')
                .leftJoinAndSelect('line.inventory_audit', 'audit')
                .leftJoinAndSelect('audit.authorized_by_user', 'authorized')
                .leftJoinAndSelect('line.counted_by_user', 'counted')
                .where('line.inventory_batch_id = :batchId', { batchId: batch.id })
                .andWhere('audit.status = :status', { status: inventory_audit_status_enum_1.InventoryAuditStatus.POSTED })
                .orderBy('audit.authorized_at', 'ASC')
                .getMany(),
            this.allocationRepo
                .createQueryBuilder('alloc')
                .leftJoinAndSelect('alloc.sales_order_detail', 'detail')
                .leftJoinAndSelect('detail.sales_order', 'so')
                .leftJoinAndSelect('so.customer', 'customer')
                .leftJoinAndSelect('so.creator', 'so_creator')
                .where('alloc.inventory_batch_id = :batchId', { batchId: batch.id })
                .orderBy('alloc.created_at', 'ASC')
                .getMany(),
        ]);
        const actorIds = new Set();
        if (batch.created_by) {
            actorIds.add(batch.created_by);
        }
        for (const alloc of sales) {
            if (alloc.created_by) {
                actorIds.add(alloc.created_by);
            }
        }
        const extraUsers = actorIds.size
            ? await this.userRepo.find({ where: { id: (0, typeorm_2.In)([...actorIds]) } })
            : [];
        const userById = new Map(extraUsers.map((user) => [user.id, user]));
        const uom = batch.uom?.name ?? '';
        const movements = [];
        const inboundTransfer = transfers.find((line) => line.destination_inventory_batch_id === batch.id);
        const adjustmentRows = await this.loadAdjustmentRows(batch);
        const originAdjustment = adjustmentRows.find((row) => row.created_batch_id === batch.id) ?? null;
        movements.push(originAdjustment
            ? this.buildAdjustmentOriginMovement(batch, originAdjustment, uom)
            : this.buildOriginMovement(batch, inboundTransfer ?? null, userById, uom));
        for (const row of adjustmentRows) {
            if (row.source_batch_id !== batch.id) {
                continue;
            }
            const qty = formatQty(row.source_quantity);
            const reasonLabel = inventory_adjustment_enums_1.INVENTORY_ADJUSTMENT_REASON_LABELS[row.reason] ?? row.reason;
            movements.push(this.movement({
                id: `reclassified_out:${row.line_id}`,
                occurred_at: row.authorized_at,
                type: inventory_batch_movements_1.INVENTORY_BATCH_MOVEMENT_TYPES.RECLASSIFIED_OUT,
                direction: 'out',
                quantity: qty,
                description: `Salieron ${qty} ${uom} por reclasificación ${row.folio} hacia ${row.product_name ?? 'otro producto'} (lote ${row.created_batch_number ?? '—'}). ${reasonLabel}${row.notes ? `: ${row.notes}` : ''}.`,
                actor_id: row.created_by,
                actor_name: row.creator_name?.trim() || null,
                authorized_by_id: row.authorized_by,
                authorized_by_name: row.authorizer_name?.trim() || null,
                authorized_at: row.authorized_at,
                metadata: {
                    adjustment_id: row.adjustment_id,
                    adjustment_folio: row.folio,
                    related_batch_id: row.created_batch_id,
                    related_batch_number: row.created_batch_number,
                    reason: row.reason,
                    uom_name: uom,
                },
            }));
        }
        for (const line of transfers) {
            if (line.destination_inventory_batch_id === batch.id) {
                continue;
            }
            const qty = formatQty(line.quantity);
            const destNo = line.destination_inventory_batch?.batch_number ?? '';
            const destWh = line.inventory_transfer?.destination_warehouse?.name ?? '';
            const destBranch = line.inventory_transfer?.destination_warehouse?.billing_branch?.code ?? '';
            movements.push(this.movement({
                id: `transfer_out:${line.id}`,
                occurred_at: line.created_at,
                type: inventory_batch_movements_1.INVENTORY_BATCH_MOVEMENT_TYPES.TRANSFER_OUT,
                direction: 'out',
                quantity: qty,
                description: `Salieron ${qty} ${uom} hacia el lote ${destNo} (${destBranch ? `${destBranch} · ` : ''}${destWh}). Folio ${line.inventory_transfer?.folio ?? ''}.`,
                actor_id: line.inventory_transfer?.created_by ?? null,
                actor_name: (0, user_display_name_util_1.formatUserDisplayName)(line.inventory_transfer?.created_by_user ?? null),
                metadata: {
                    transfer_id: line.inventory_transfer_id,
                    transfer_folio: line.inventory_transfer?.folio ?? null,
                    related_batch_id: line.destination_inventory_batch_id,
                    related_batch_number: destNo,
                    warehouse_name: destWh,
                    sucursal: destBranch || null,
                    uom_name: uom,
                },
            }));
        }
        if (transfers.some((line) => line.source_inventory_batch_id === batch.id && line.quantity_received != null && Number(line.quantity_received) < Number(line.quantity))) {
            for (const row of await this.loadReceptionReturns(batch)) {
                const qty = formatQty(row.quantity);
                movements.push(this.movement({
                    id: `transfer_return:${row.id}`,
                    occurred_at: row.occurred_at,
                    type: inventory_batch_movements_1.INVENTORY_BATCH_MOVEMENT_TYPES.TRANSFER_IN,
                    direction: 'in',
                    quantity: qty,
                    description: `Regresaron ${qty} ${uom} que faltaron al recibir la transferencia ${row.folio ?? ''}.`,
                    actor_id: row.created_by,
                    actor_name: row.creator_name?.trim() || null,
                    metadata: { transfer_id: row.transfer_id, transfer_folio: row.folio, uom_name: uom },
                }));
            }
        }
        for (const alloc of sales) {
            const so = alloc.sales_order_detail?.sales_order;
            const folio = so?.folio ?? '';
            const qty = formatQty(alloc.quantity_allocated);
            const client = customerName(so?.customer ?? null);
            movements.push(this.movement({
                id: `sold:${alloc.id}`,
                occurred_at: alloc.created_at,
                type: inventory_batch_movements_1.INVENTORY_BATCH_MOVEMENT_TYPES.STOCK_SOLD,
                direction: 'out',
                quantity: qty,
                description: `Salieron ${qty} ${uom} por la venta ${folio}${client ? ` (${client})` : ''}.`,
                actor_id: alloc.created_by ?? so?.created_by ?? null,
                actor_name: (0, user_display_name_util_1.formatUserDisplayName)(userById.get(alloc.created_by) ?? null) ??
                    (0, user_display_name_util_1.formatUserDisplayName)(so?.creator ?? null),
                metadata: {
                    allocation_id: alloc.id,
                    sales_order_id: so?.id ?? alloc.sales_order_detail?.sales_order_id ?? null,
                    sales_order_folio: folio,
                    sales_order_type: so?.sales_order_type ?? null,
                    customer_name: client,
                    uom_name: uom,
                },
            }));
        }
        for (const line of audits) {
            const before = line.quantity_before_post;
            const after = line.quantity_after_post;
            const variance = formatQty(line.variance);
            const signed = parseFloat(variance);
            movements.push(this.movement({
                id: `audit:${line.id}`,
                occurred_at: line.inventory_audit?.authorized_at ?? line.updated_at,
                type: inventory_batch_movements_1.INVENTORY_BATCH_MOVEMENT_TYPES.INVENTORY_ADJUSTED,
                direction: 'adjust',
                quantity: variance,
                description: `Ajuste ${line.inventory_audit?.folio ?? ''}: ${before ?? '—'} → ${after ?? '—'} ${uom}${line.reason ? `. ${line.reason}` : ''}.`,
                actor_id: line.counted_by ?? null,
                actor_name: (0, user_display_name_util_1.formatUserDisplayName)(line.counted_by_user ?? null),
                authorized_by_id: line.inventory_audit?.authorized_by ?? null,
                authorized_by_name: (0, user_display_name_util_1.formatUserDisplayName)(line.inventory_audit?.authorized_by_user ?? null),
                authorized_at: line.inventory_audit?.authorized_at ?? null,
                changes: [
                    {
                        field: 'available_quantity',
                        field_label: 'Existencia',
                        from: before === null || before === undefined ? null : formatQty(before),
                        to: after === null || after === undefined ? null : formatQty(after),
                    },
                ],
                metadata: {
                    audit_id: line.inventory_audit_id,
                    audit_folio: line.inventory_audit?.folio ?? null,
                    reason: line.reason,
                    variance,
                    increased: signed > 0,
                    uom_name: uom,
                },
            }));
        }
        const wasteRows = await this.loadWasteRows(batch);
        for (const row of wasteRows) {
            const qty = formatQty(row.quantity);
            const folio = row.folio ?? '';
            const reasonLabel = waste_enums_1.WASTE_REASON_LABELS[row.reason] ?? row.reason;
            movements.push(this.movement({
                id: `waste:${row.id}`,
                occurred_at: row.occurred_at,
                type: inventory_batch_movements_1.INVENTORY_BATCH_MOVEMENT_TYPES.WASTE_OUT,
                direction: 'out',
                quantity: qty,
                description: `Salieron ${qty} ${uom} por merma ${folio} (${reasonLabel})${row.source === 'purchase_receipt' ? ' al recibir la compra' : ''}${row.notes ? `. ${row.notes}` : ''}.`,
                actor_id: row.created_by ?? null,
                actor_name: row.actor_name?.trim() || null,
                metadata: {
                    waste_id: row.id,
                    waste_folio: folio || null,
                    reason: row.reason,
                    source: row.source,
                    uom_name: uom,
                },
            }));
        }
        movements.sort((a, b) => {
            const delta = new Date(b.occurred_at).getTime() - new Date(a.occurred_at).getTime();
            if (delta !== 0) {
                return delta;
            }
            return a.id.localeCompare(b.id);
        });
        return movements;
    }
    loadReceptionReturns(batch) {
        return this.batchRepo.manager.query(`SELECT k.id, k.occurred_at, k.quantity_delta AS quantity, k.reference_id AS transfer_id,
              k.reference_folio AS folio, k.created_by,
              TRIM(CONCAT(COALESCE(u.first_name, ''), ' ', COALESCE(u.last_name, ''))) AS creator_name
       FROM inv_s_stock_ledger k
       INNER JOIN inv_s_inventory_transfers t ON t.id = k.reference_id AND t.status = 'received_with_difference'
       LEFT JOIN users u ON u.id = k.created_by
       WHERE k.tenant_id = ? AND k.inventory_batch_id = ? AND t.source_warehouse_id = k.warehouse_id
         AND k.reference_type = 'inventory_transfer' AND k.movement_type = 'transfer_in'
       ORDER BY k.occurred_at ASC`, [batch.tenant_id, batch.id]);
    }
    async loadAdjustmentRows(batch) {
        const tag = batch.source_tag_identifier?.trim().toUpperCase() ?? '';
        try {
            return await this.batchRepo.manager.query(`
        SELECT l.id AS line_id, a.id AS adjustment_id, a.folio, l.line_type, l.reason, l.notes,
               l.source_batch_id, l.source_quantity, sb.batch_number AS source_batch_number,
               sp.name AS source_product_name,
               l.created_batch_id, cb.batch_number AS created_batch_number,
               p.name AS product_name, l.quantity, a.authorized_at,
               a.created_by,
               TRIM(CONCAT(COALESCE(cu.first_name, ''), ' ', COALESCE(cu.last_name, ''))) AS creator_name,
               a.authorized_by,
               TRIM(CONCAT(COALESCE(au.first_name, ''), ' ', COALESCE(au.last_name, ''))) AS authorizer_name
        FROM inv_s_inventory_adjustment_lines l
        INNER JOIN inv_s_inventory_adjustments a ON a.id = l.inventory_adjustment_id
        LEFT JOIN inv_s_batches sb ON sb.id = l.source_batch_id
        LEFT JOIN products sp ON sp.id = sb.product_id
        LEFT JOIN inv_s_batches cb ON cb.id = l.created_batch_id
        LEFT JOIN products p ON p.id = l.product_id
        LEFT JOIN users cu ON cu.id = a.created_by
        LEFT JOIN users au ON au.id = a.authorized_by
        WHERE a.tenant_id = ? AND a.status = 'posted'
          AND (l.source_batch_id = ? ${tag === inventory_adjustment_enums_1.INVENTORY_ADJUSTMENT_BATCH_TAG ? 'OR l.created_batch_id = ?' : ''})
        ORDER BY a.authorized_at ASC
        `, tag === inventory_adjustment_enums_1.INVENTORY_ADJUSTMENT_BATCH_TAG
                ? [batch.tenant_id, batch.id, batch.id]
                : [batch.tenant_id, batch.id]);
        }
        catch (error) {
            if (String(error?.message ?? '').includes("doesn't exist")) {
                return [];
            }
            throw error;
        }
    }
    buildAdjustmentOriginMovement(batch, row, uom) {
        const qty = formatQty(batch.initial_quantity);
        const reasonLabel = inventory_adjustment_enums_1.INVENTORY_ADJUSTMENT_REASON_LABELS[row.reason] ?? row.reason;
        const isReclass = row.line_type === 'reclassification';
        const warehouseName = batch.warehouse?.name ?? '';
        return this.movement({
            id: `${isReclass ? 'reclassified_in' : 'manual_entry'}:${row.line_id}`,
            occurred_at: row.authorized_at,
            type: isReclass
                ? inventory_batch_movements_1.INVENTORY_BATCH_MOVEMENT_TYPES.RECLASSIFIED_IN
                : inventory_batch_movements_1.INVENTORY_BATCH_MOVEMENT_TYPES.MANUAL_ENTRY,
            direction: 'in',
            quantity: qty,
            description: isReclass
                ? `Entraron ${qty} ${uom} por reclasificación ${row.folio} desde el lote ${row.source_batch_number ?? '—'} (${row.source_product_name ?? 'otro producto'}). ${reasonLabel}${row.notes ? `: ${row.notes}` : ''}.`
                : `Entraron ${qty} ${uom} por entrada manual ${row.folio} en ${warehouseName || 'almacén'}. ${reasonLabel}${row.notes ? `: ${row.notes}` : ''}.`,
            actor_id: row.created_by,
            actor_name: row.creator_name?.trim() || null,
            authorized_by_id: row.authorized_by,
            authorized_by_name: row.authorizer_name?.trim() || null,
            authorized_at: row.authorized_at,
            metadata: {
                adjustment_id: row.adjustment_id,
                adjustment_folio: row.folio,
                related_batch_id: row.source_batch_id,
                related_batch_number: row.source_batch_number,
                reason: row.reason,
                warehouse_name: warehouseName || null,
                uom_name: uom,
            },
        });
    }
    async loadWasteRows(batch) {
        try {
            return await this.batchRepo.manager.query(`
        SELECT w.id, w.folio, w.quantity, w.reason, w.source, w.notes, w.occurred_at, w.created_by,
               TRIM(CONCAT(COALESCE(u.first_name, ''), ' ', COALESCE(u.last_name, ''))) AS actor_name
        FROM inv_s_waste_records w
        LEFT JOIN users u ON u.id = w.created_by
        WHERE w.tenant_id = ? AND w.inventory_batch_id = ?
        ORDER BY w.occurred_at ASC
        `, [batch.tenant_id, batch.id]);
        }
        catch (error) {
            if (String(error?.message ?? '').includes("doesn't exist")) {
                return [];
            }
            throw error;
        }
    }
    buildOriginMovement(batch, inbound, userById, uom) {
        const qty = formatQty(batch.initial_quantity);
        const actorId = batch.created_by;
        const actorName = (0, user_display_name_util_1.formatUserDisplayName)(userById.get(actorId) ?? null);
        const warehouseName = batch.warehouse?.name ?? '';
        if (inbound || batch.transferred_from_batch_id) {
            const sourceNo = inbound?.source_inventory_batch?.batch_number ??
                batch.transferred_from_batch?.batch_number ??
                '';
            const sourceWh = inbound?.inventory_transfer?.source_warehouse?.name ?? '';
            const folio = inbound?.inventory_transfer?.folio ?? '';
            return this.movement({
                id: inbound ? `transfer_in:${inbound.id}` : `created:${batch.id}`,
                occurred_at: inbound?.created_at ?? batch.created_at,
                type: inventory_batch_movements_1.INVENTORY_BATCH_MOVEMENT_TYPES.TRANSFER_IN,
                direction: 'in',
                quantity: formatQty(inbound?.quantity ?? batch.initial_quantity),
                description: `Entraron ${formatQty(inbound?.quantity ?? batch.initial_quantity)} ${uom} desde el lote ${sourceNo}${sourceWh ? ` (${sourceWh})` : ''}${folio ? `. Folio ${folio}` : ''}.`,
                actor_id: inbound?.inventory_transfer?.created_by ?? actorId,
                actor_name: (0, user_display_name_util_1.formatUserDisplayName)(inbound?.inventory_transfer?.created_by_user ?? null) ?? actorName,
                metadata: {
                    transfer_id: inbound?.inventory_transfer_id ?? null,
                    transfer_folio: folio || null,
                    related_batch_id: inbound?.source_inventory_batch_id ?? batch.transferred_from_batch_id,
                    related_batch_number: sourceNo || null,
                    warehouse_name: sourceWh || warehouseName,
                    uom_name: uom,
                },
            });
        }
        if (batch.purchase_order_batch_id) {
            const folio = batch.purchase_order_batch?.folio ?? '';
            return this.movement({
                id: `purchase:${batch.id}`,
                occurred_at: batch.created_at,
                type: inventory_batch_movements_1.INVENTORY_BATCH_MOVEMENT_TYPES.PURCHASE_RECEIVED,
                direction: 'in',
                quantity: qty,
                description: `Entraron ${qty} ${uom} por la orden de compra ${folio || 'sin folio'} en ${warehouseName || 'almacén'}.`,
                actor_id: actorId,
                actor_name: actorName,
                metadata: {
                    purchase_order_id: batch.purchase_order_batch_id,
                    purchase_order_folio: folio || null,
                    warehouse_name: warehouseName || null,
                    uom_name: uom,
                },
            });
        }
        const tag = batch.source_tag_identifier?.trim() ?? '';
        if (tag.toUpperCase() === 'IMPORTACION') {
            return this.movement({
                id: `imported:${batch.id}`,
                occurred_at: batch.created_at,
                type: inventory_batch_movements_1.INVENTORY_BATCH_MOVEMENT_TYPES.IMPORTED,
                direction: 'in',
                quantity: qty,
                description: `Entraron ${qty} ${uom} por importación en ${warehouseName || 'almacén'}.`,
                actor_id: actorId,
                actor_name: actorName,
                metadata: {
                    source_tag_identifier: tag,
                    warehouse_name: warehouseName || null,
                    uom_name: uom,
                },
            });
        }
        return this.movement({
            id: `created:${batch.id}`,
            occurred_at: batch.created_at,
            type: inventory_batch_movements_1.INVENTORY_BATCH_MOVEMENT_TYPES.CREATED,
            direction: 'in',
            quantity: qty,
            description: `Se creó el lote ${batch.batch_number} con ${qty} ${uom} en ${warehouseName || 'almacén'}${tag ? ` (tag ${tag})` : ''}.`,
            actor_id: actorId,
            actor_name: actorName,
            metadata: {
                source_tag_identifier: tag || null,
                warehouse_name: warehouseName || null,
                uom_name: uom,
            },
        });
    }
    movement(input) {
        return {
            id: input.id,
            occurred_at: (0, api_datetime_util_1.parseDbDateTimeAsUtc)(input.occurred_at) ?? new Date(0),
            type: input.type,
            type_label: inventory_batch_movements_1.INVENTORY_BATCH_MOVEMENT_TYPE_LABELS[input.type],
            title: inventory_batch_movements_1.INVENTORY_BATCH_MOVEMENT_TYPE_LABELS[input.type],
            description: input.description,
            direction: input.direction,
            quantity: input.quantity,
            actor_id: input.actor_id,
            actor_name: input.actor_name,
            authorized_by_id: input.authorized_by_id ?? null,
            authorized_by_name: input.authorized_by_name ?? null,
            authorized_at: input.authorized_at ?? null,
            changes: input.changes ?? [],
            metadata: input.metadata ?? {},
        };
    }
};
exports.InventoryBatchMovementsService = InventoryBatchMovementsService;
exports.InventoryBatchMovementsService = InventoryBatchMovementsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(inventory_batch_entity_1.InventoryBatch)),
    __param(1, (0, typeorm_1.InjectRepository)(inventory_transfer_line_entity_1.InventoryTransferLine)),
    __param(2, (0, typeorm_1.InjectRepository)(inventory_audit_line_entity_1.InventoryAuditLine)),
    __param(3, (0, typeorm_1.InjectRepository)(sales_order_batch_allocation_entity_1.SalesOrderBatchAllocation)),
    __param(4, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], InventoryBatchMovementsService);
//# sourceMappingURL=inventory-batch-movements.service.js.map