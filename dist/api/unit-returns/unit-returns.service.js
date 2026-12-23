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
var UnitReturnsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.UnitReturnsService = exports.SALES_ORDER_DELIVERY_STATUS = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const shipping_entity_1 = require("../../entities/logistics/shipping.entity");
const shipping_stop_entity_1 = require("../../entities/logistics/shipping-stop.entity");
const shipping_stop_line_entity_1 = require("../../entities/logistics/shipping-stop-line.entity");
const sales_order_redelivery_service_1 = require("../sales-orders/services/sales-order-redelivery.service");
const current_delivery_util_1 = require("../sales-orders/utils/current-delivery.util");
const sales_order_entity_1 = require("../../entities/sales-orders/sales-order.entity");
const sales_order_detail_entity_1 = require("../../entities/sales-orders/sales-order-detail.entity");
const sales_order_batch_allocation_entity_1 = require("../../entities/sales-orders/sales-order-batch-allocation.entity");
const inventory_batch_entity_1 = require("../../entities/purchase-orders/inventory-batch.entity");
const product_item_kind_enum_1 = require("../../entities/products/product-item-kind.enum");
const inventory_stock_ledger_movement_type_enum_1 = require("../../entities/inventory/inventory-stock-ledger-movement-type.enum");
const waste_enums_1 = require("../../entities/waste/waste.enums");
const inventory_stock_ledger_service_1 = require("../inventory/services/inventory-stock-ledger.service");
const inventory_stock_ledger_valuation_service_1 = require("../inventory/services/inventory-stock-ledger-valuation.service");
const stock_ledger_valuation_util_1 = require("../inventory/utils/stock-ledger-valuation.util");
const inventory_transfer_service_1 = require("../inventory/services/inventory-transfer.service");
const waste_service_1 = require("../waste/waste.service");
const shipping_delivery_service_1 = require("../shippings/services/shipping-delivery.service");
const QTY_EPSILON = 0.0005;
exports.SALES_ORDER_DELIVERY_STATUS = {
    delivered: 'Entregada',
    partial: 'Entregada parcial',
    not_delivered: 'No entregada',
};
let UnitReturnsService = UnitReturnsService_1 = class UnitReturnsService {
    shippingRepo;
    stopRepo;
    dataSource;
    delivery;
    stockLedger;
    stockLedgerValuation;
    transfers;
    waste;
    redeliveries;
    logger = new common_1.Logger(UnitReturnsService_1.name);
    constructor(shippingRepo, stopRepo, dataSource, delivery, stockLedger, stockLedgerValuation, transfers, waste, redeliveries) {
        this.shippingRepo = shippingRepo;
        this.stopRepo = stopRepo;
        this.dataSource = dataSource;
        this.delivery = delivery;
        this.stockLedger = stockLedger;
        this.stockLedgerValuation = stockLedgerValuation;
        this.transfers = transfers;
        this.waste = waste;
        this.redeliveries = redeliveries;
    }
    async list(tenantId, query) {
        const page = Math.max(1, Number(query.page) || 1);
        const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
        const status = query.status ?? 'pending';
        const qb = this.shippingRepo
            .createQueryBuilder('shipping')
            .leftJoinAndSelect('shipping.truck', 'truck')
            .leftJoinAndSelect('shipping.driver', 'driver')
            .leftJoinAndSelect('shipping.origin_billing_branch', 'branch')
            .where('shipping.tenant_id = :tenantId', { tenantId })
            .andWhere('EXISTS (SELECT 1 FROM shipping_stops s WHERE s.shipping_id = shipping.id)');
        if (status === 'pending') {
            qb.andWhere('shipping.status = :inRoute', { inRoute: 'En Ruta' });
        }
        else if (status === 'closed') {
            qb.andWhere('shipping.returned_at IS NOT NULL');
        }
        else {
            qb.andWhere(new typeorm_2.Brackets((w) => w
                .where('shipping.status = :inRoute', { inRoute: 'En Ruta' })
                .orWhere('shipping.returned_at IS NOT NULL')));
        }
        if (query.billing_branch_id) {
            qb.andWhere('shipping.origin_billing_branch_id = :branch', {
                branch: query.billing_branch_id,
            });
        }
        if (query.driver_id) {
            qb.andWhere('shipping.driver_id = :driver', { driver: query.driver_id });
        }
        if (query.date_from) {
            qb.andWhere('shipping.shipping_date >= :from', { from: query.date_from });
        }
        if (query.date_to) {
            qb.andWhere('shipping.shipping_date <= :to', { to: query.date_to });
        }
        qb.orderBy(status === 'closed' ? 'shipping.returned_at' : 'shipping.shipping_date', 'DESC')
            .addOrderBy('shipping.created_at', 'DESC')
            .skip((page - 1) * limit)
            .take(limit);
        const [rows, total] = await qb.getManyAndCount();
        const progress = await this.delivery.progressByShipping(tenantId, rows.map((r) => r.id));
        const totalPages = Math.max(1, Math.ceil(total / limit));
        return {
            data: rows.map((row) => {
                const driver = row.driver;
                return {
                    id: row.id,
                    shipping_date: row.shipping_date,
                    status: row.status,
                    driver_id: row.driver_id,
                    driver_name: driver
                        ? [driver.first_name, driver.last_name].filter(Boolean).join(' ').trim() ||
                            driver.email
                        : null,
                    truck_name: row.truck?.name ?? null,
                    truck_placa: row.truck?.placa ?? null,
                    origin_billing_branch_id: row.origin_billing_branch_id,
                    origin_billing_branch_name: row.origin_billing_branch?.code ?? null,
                    returned_at: row.returned_at,
                    return_started_at: row.return_started_at ?? null,
                    folio: row.folio ?? null,
                    progress: progress.get(row.id) ?? null,
                };
            }),
            total,
            page,
            limit,
            totalPages,
            hasNext: page < totalPages,
            hasPrev: page > 1,
        };
    }
    async stats(tenantId, query) {
        const params = [tenantId];
        let branchSql = '';
        if (query.billing_branch_id) {
            branchSql = ' AND sh.origin_billing_branch_id = ?';
            params.push(query.billing_branch_id);
        }
        const rows = await this.dataSource.query(`
      SELECT
        COUNT(DISTINCT CASE WHEN sh.status = 'En Ruta' THEN sh.id END) AS in_route,
        SUM(CASE WHEN sh.status = 'En Ruta' THEN 1 ELSE 0 END) AS stops_total,
        SUM(CASE WHEN sh.status = 'En Ruta'
                  AND COALESCE(st.approved_status, st.delivery_status) IN ('delivered', 'partial')
            THEN 1 ELSE 0 END) AS stops_delivered,
        SUM(CASE WHEN sh.status = 'En Ruta' AND st.delivery_status IS NOT NULL
                  AND st.approved_status IS NULL THEN 1 ELSE 0 END) AS pending_approval,
        COUNT(DISTINCT CASE WHEN sh.returned_at >= CURDATE() THEN sh.id END) AS closed_today
      FROM shippings sh
      JOIN shipping_stops st ON st.shipping_id = sh.id
      WHERE sh.tenant_id = ?${branchSql}
        AND (sh.status = 'En Ruta' OR sh.returned_at >= CURDATE())
      `, params);
        const ready = await this.dataSource.query(`
      SELECT COUNT(*) AS total FROM shippings sh
      WHERE sh.tenant_id = ?${branchSql}
        AND sh.status = 'En Ruta'
        AND EXISTS (SELECT 1 FROM shipping_stops s WHERE s.shipping_id = sh.id)
        AND NOT EXISTS (
          SELECT 1 FROM shipping_stops s WHERE s.shipping_id = sh.id AND s.approved_status IS NULL
        )
      `, params);
        const row = rows[0] ?? {};
        return {
            in_route: Number(row.in_route ?? 0),
            stops_total: Number(row.stops_total ?? 0),
            stops_delivered: Number(row.stops_delivered ?? 0),
            pending_approval: Number(row.pending_approval ?? 0),
            ready_to_close: Number(ready[0]?.total ?? 0),
            closed_today: Number(row.closed_today ?? 0),
        };
    }
    findOne(id, tenantId) {
        return this.view(id, tenantId);
    }
    async view(id, tenantId) {
        const [view, managed] = await Promise.all([
            this.delivery.getShipmentView(id, tenantId),
            this.redeliveries.isEnabled(tenantId),
        ]);
        return { ...view, redelivery_enabled: managed };
    }
    async start(id, tenantId, userId) {
        const shipping = await this.getOpenShipping(id, tenantId);
        if (shipping.status !== 'En Ruta') {
            throw new common_1.BadRequestException('El viaje todavía no sale a ruta');
        }
        if (!shipping.return_started_at) {
            await this.markStarted(shipping, userId);
            await this.delivery.emitChange(tenantId, id, { return_started: true, source: 'operator' });
        }
        return this.view(id, tenantId);
    }
    async markStarted(shipping, userId) {
        await this.shippingRepo.update({ id: shipping.id, tenant_id: shipping.tenant_id }, { return_started_at: new Date(), return_started_by: userId });
    }
    async approveStop(shippingId, stopId, tenantId, userId, dto) {
        const shipping = await this.getOpenShipping(shippingId, tenantId);
        const stop = await this.stopRepo.findOne({
            where: { id: stopId, shipping_id: shipping.id, tenant_id: tenantId },
        });
        if (!stop)
            throw new common_1.NotFoundException('Parada no encontrada');
        const details = await this.goodsDetails(this.dataSource.manager, stop);
        const lineRepo = this.dataSource.getRepository(shipping_stop_line_entity_1.ShippingStopLine);
        const existing = await lineRepo.find({
            where: { tenant_id: tenantId, shipping_stop_id: stop.id },
        });
        const decisions = this.decide(dto, stop, details, existing);
        const managed = !!stop.redelivery_id || (await this.redeliveries.isEnabled(tenantId));
        const actions = this.pendingActions(dto, decisions, managed);
        const reasons = new Map((dto.lines ?? []).map((l) => [l.sales_order_detail_id, l]));
        if (!shipping.return_started_at)
            await this.markStarted(shipping, userId);
        await this.dataSource.transaction(async (manager) => {
            const repo = manager.getRepository(shipping_stop_line_entity_1.ShippingStopLine);
            for (const d of decisions) {
                const row = existing.find((l) => l.sales_order_detail_id === d.detail.id) ??
                    repo.create({
                        tenant_id: tenantId,
                        shipping_stop_id: stop.id,
                        sales_order_detail_id: d.detail.id,
                        product_id: d.detail.product_id,
                    });
                row.ordered_quantity = d.ordered;
                row.delivered_quantity = d.delivered;
                row.returned_good_quantity = d.good;
                row.returned_damaged_quantity = d.damaged;
                row.pending_action = actions.get(d.detail.id) ?? null;
                const given = d.good + d.damaged > QTY_EPSILON ? reasons.get(d.detail.id) : undefined;
                row.approved_reason = given?.reason ?? null;
                row.approved_notes = given?.reason_notes?.trim() || null;
                await repo.save(row);
            }
            await manager.update(shipping_stop_entity_1.ShippingStop, { id: stop.id }, {
                approved_status: dto.status,
                approval_notes: dto.notes?.trim() || null,
                approved_at: new Date(),
                approved_by: userId,
            });
        });
        await this.delivery.emitChange(tenantId, shipping.id, {
            stop_id: stop.id,
            sales_order_id: stop.sales_order_id,
            approved_status: dto.status,
            source: 'operator',
        });
        return this.view(shipping.id, tenantId);
    }
    async reopenStop(shippingId, stopId, tenantId) {
        const shipping = await this.getOpenShipping(shippingId, tenantId);
        const result = await this.stopRepo.update({ id: stopId, shipping_id: shipping.id, tenant_id: tenantId }, { approved_status: null, approval_notes: null, approved_at: null, approved_by: null });
        if (!result.affected)
            throw new common_1.NotFoundException('Parada no encontrada');
        await this.delivery.emitChange(tenantId, shipping.id, { stop_id: stopId, source: 'operator' });
        return this.view(shipping.id, tenantId);
    }
    pendingActions(dto, decisions, managed) {
        const result = new Map();
        if (!managed)
            return result;
        const input = new Map((dto.lines ?? []).map((l) => [l.sales_order_detail_id, l.pending_action]));
        for (const { detail, good, damaged } of decisions) {
            if (good + damaged <= QTY_EPSILON)
                continue;
            const action = input.get(detail.id);
            if (!action) {
                throw new common_1.BadRequestException(`${this.label(detail)}: indica si se le lleva después o ya no lo quiere`);
            }
            result.set(detail.id, action);
        }
        return result;
    }
    decide(dto, stop, details, existing) {
        const input = new Map((dto.lines ?? []).map((l) => [l.sales_order_detail_id, l]));
        let anyDelivered = false;
        let anyReturned = false;
        const decisions = details.map((detail) => {
            const ordered = (0, shipping_delivery_service_1.toQty)(detail.quantity);
            if (dto.status === 'delivered') {
                return { detail, ordered, delivered: ordered, good: 0, damaged: 0 };
            }
            const given = input.get(detail.id);
            let delivered;
            let good;
            let damaged;
            if (given) {
                delivered = (0, shipping_delivery_service_1.toQty)(given.delivered_quantity);
                good = (0, shipping_delivery_service_1.toQty)(given.returned_good_quantity);
                damaged = (0, shipping_delivery_service_1.toQty)(given.returned_damaged_quantity);
            }
            else {
                const reported = existing.find((l) => l.sales_order_detail_id === detail.id);
                delivered =
                    dto.status === 'not_delivered'
                        ? 0
                        : (0, shipping_delivery_service_1.toQty)(reported?.reported_delivered_quantity ?? ordered);
                const returned = (0, shipping_delivery_service_1.toQty)(ordered - delivered);
                const damagedByDefault = (reported?.reported_reason ?? stop.delivery_reason) === 'damaged';
                good = damagedByDefault ? 0 : returned;
                damaged = damagedByDefault ? returned : 0;
            }
            if (dto.status === 'not_delivered' && delivered > QTY_EPSILON) {
                throw new common_1.BadRequestException(`${this.label(detail)}: una orden no entregada no puede tener cantidad entregada`);
            }
            if (Math.abs(delivered + good + damaged - ordered) > QTY_EPSILON) {
                throw new common_1.BadRequestException(`${this.label(detail)}: entregado + devuelto debe sumar ${ordered}`);
            }
            if (delivered > QTY_EPSILON)
                anyDelivered = true;
            if (good + damaged > QTY_EPSILON)
                anyReturned = true;
            return { detail, ordered, delivered, good, damaged };
        });
        if (dto.status === 'partial' && (!anyDelivered || !anyReturned)) {
            throw new common_1.BadRequestException('En una entrega parcial debe haber algo entregado y algo devuelto');
        }
        return decisions;
    }
    async close(id, tenantId, userId, dto) {
        const shipping = await this.getOpenShipping(id, tenantId);
        const stops = await this.stopRepo.find({
            where: { shipping_id: shipping.id, tenant_id: tenantId },
            relations: ['sales_order'],
        });
        if (!stops.length) {
            throw new common_1.BadRequestException('El envío no tiene órdenes que revisar');
        }
        const pending = stops.filter((s) => !s.approved_status);
        if (pending.length) {
            throw new common_1.BadRequestException(pending.length === 1
                ? 'Falta aprobar 1 orden antes de cerrar'
                : `Faltan aprobar ${pending.length} órdenes antes de cerrar`);
        }
        const warnings = [];
        const managed = await this.redeliveries.isEnabled(tenantId);
        const followUps = [];
        await this.dataSource.transaction(async (manager) => {
            const locked = await manager.findOne(shipping_entity_1.Shipping, {
                where: { id: shipping.id, tenant_id: tenantId },
                lock: { mode: 'pessimistic_write' },
            });
            if (!locked || !shipping_entity_1.ACTIVE_SHIPPING_STATUSES.includes(locked.status)) {
                throw new common_1.BadRequestException('El envío ya fue cerrado');
            }
            await this.transfers.assertReceivedBeforeClose(manager, tenantId, shipping.id);
            for (const stop of stops) {
                const folio = (0, current_delivery_util_1.deliveryFolio)(stop.sales_order?.folio ?? null, stop.redelivery_number);
                const lines = await manager.find(shipping_stop_line_entity_1.ShippingStopLine, {
                    where: { tenant_id: tenantId, shipping_stop_id: stop.id },
                });
                for (const line of lines) {
                    const good = (0, shipping_delivery_service_1.toQty)(line.returned_good_quantity);
                    const damaged = (0, shipping_delivery_service_1.toQty)(line.returned_damaged_quantity);
                    if (good <= QTY_EPSILON && damaged <= QTY_EPSILON)
                        continue;
                    const detail = await manager.findOne(sales_order_detail_entity_1.SalesOrderDetail, {
                        where: { id: line.sales_order_detail_id },
                        relations: ['product'],
                    });
                    if (!detail)
                        continue;
                    const factor = this.baseFactor(detail);
                    let restocked = 0;
                    if (good > QTY_EPSILON) {
                        const portions = await this.returnToBatches(manager, tenantId, detail, good * factor, userId, folio, stop.sales_order_id, 'Devolución en buen estado (retorno de unidad)');
                        const back = portions.reduce((sum, p) => sum + p.quantityBase, 0);
                        restocked += back / factor;
                        if (good * factor - back > QTY_EPSILON) {
                            warnings.push(`${folio ?? 'OV'} · ${this.label(detail)}: ${(0, shipping_delivery_service_1.toQty)(good - back / factor)} no regresó al inventario (sin lote asignado)`);
                        }
                    }
                    if (damaged > QTY_EPSILON) {
                        const portions = await this.returnToBatches(manager, tenantId, detail, damaged * factor, userId, folio, stop.sales_order_id, 'Devolución en mal estado (retorno de unidad)');
                        let wasteId = null;
                        for (const portion of portions) {
                            const record = await this.waste.registerFromBatch(manager, {
                                tenantId,
                                batchId: portion.batchId,
                                quantity: portion.quantityBase,
                                source: waste_enums_1.WasteSource.RETURN,
                                reason: (line.reported_reason ?? stop.delivery_reason) === 'damaged' ? waste_enums_1.WasteReason.DAMAGE : waste_enums_1.WasteReason.RETURN,
                                notes: `Devolución de ${folio ?? 'orden de venta'} en retorno de unidad`,
                                userId,
                            });
                            wasteId = wasteId ?? record.id;
                        }
                        const wasted = portions.reduce((sum, p) => sum + p.quantityBase, 0);
                        line.waste_status = damaged * factor - wasted > QTY_EPSILON ? 'pending' : 'registered';
                        line.waste_reference_id = wasteId;
                        if (line.waste_status === 'pending') {
                            warnings.push(`${folio ?? 'OV'} · ${this.label(detail)}: merma pendiente de registrar (sin lote asignado)`);
                        }
                    }
                    line.restocked_quantity = (0, shipping_delivery_service_1.toQty)(restocked);
                    await manager.save(shipping_stop_line_entity_1.ShippingStopLine, line);
                }
                const followUp = await this.redeliveries.resolveStop(manager, {
                    tenantId,
                    userId,
                    stop,
                    lines,
                    enabled: managed,
                });
                if (followUp) {
                    followUps.push(followUp);
                    continue;
                }
                await manager.update(sales_order_entity_1.SalesOrder, { id: stop.sales_order_id, tenant_id: tenantId }, { general_status: exports.SALES_ORDER_DELIVERY_STATUS[stop.approved_status] });
            }
            await manager.update(shipping_entity_1.Shipping, { id: shipping.id }, {
                status: 'Completado',
                returned_at: new Date(),
                returned_by: userId,
                return_notes: dto.notes?.trim() || null,
                edited_by: userId,
            });
        });
        for (const followUp of followUps) {
            warnings.push(...(await this.redeliveries.afterCommit(followUp)));
        }
        if (warnings.length) {
            this.logger.warn(`Retorno ${shipping.id}: ${warnings.join(' | ')}`);
        }
        await this.delivery.emitChange(tenantId, shipping.id, { closed: true, source: 'operator' });
        const view = await this.view(shipping.id, tenantId);
        return { ...view, warnings };
    }
    async returnToBatches(manager, tenantId, detail, quantityBase, userId, folio, salesOrderId, notes) {
        let remaining = parseFloat(quantityBase.toFixed(3));
        const portions = [];
        const allocations = await manager.find(sales_order_batch_allocation_entity_1.SalesOrderBatchAllocation, {
            where: { sales_order_detail_id: detail.id, delivered_at: (0, typeorm_2.IsNull)() },
            order: { created_at: 'DESC' },
        });
        const unitPrice = parseFloat(String(detail.unit_price ?? 0));
        const discountUnit = parseFloat(String(detail.discount_unit ?? 0));
        const saleUnit = Number.isFinite(unitPrice)
            ? (0, stock_ledger_valuation_util_1.roundStockMoney)(Math.max(0, unitPrice - (Number.isFinite(discountUnit) ? discountUnit : 0)))
            : null;
        for (const alloc of allocations) {
            if (remaining <= QTY_EPSILON)
                break;
            const allocated = parseFloat(String(alloc.quantity_allocated ?? 0));
            if (allocated <= 0)
                continue;
            const take = parseFloat(Math.min(allocated, remaining).toFixed(3));
            const batch = await manager.findOne(inventory_batch_entity_1.InventoryBatch, {
                where: { id: alloc.inventory_batch_id },
                lock: { mode: 'pessimistic_write' },
            });
            if (!batch || batch.tenant_id !== tenantId)
                continue;
            batch.available_quantity = parseFloat((parseFloat(String(batch.available_quantity)) + take).toFixed(3));
            await manager.save(inventory_batch_entity_1.InventoryBatch, batch);
            const left = parseFloat((allocated - take).toFixed(3));
            if (left <= QTY_EPSILON) {
                await manager.delete(sales_order_batch_allocation_entity_1.SalesOrderBatchAllocation, alloc.id);
            }
            else {
                await manager.update(sales_order_batch_allocation_entity_1.SalesOrderBatchAllocation, { id: alloc.id }, { quantity_allocated: left });
            }
            const valuation = await this.stockLedgerValuation.resolveFromBatchId(tenantId, batch.id, manager);
            await this.stockLedger.append({
                tenantId,
                productId: batch.product_id,
                warehouseId: batch.warehouse_id,
                uomId: batch.uom_id,
                inventoryBatchId: batch.id,
                movementType: inventory_stock_ledger_movement_type_enum_1.InventoryStockLedgerMovementType.SALE_REVERSAL,
                quantityDelta: take,
                unitCostMxn: valuation.unitCostMxn,
                unitSalePriceMxn: saleUnit,
                occurredAt: new Date(),
                referenceType: inventory_stock_ledger_service_1.STOCK_LEDGER_REFERENCE.SALES_ORDER,
                referenceId: salesOrderId,
                referenceFolio: folio,
                createdBy: userId,
                notes,
            }, manager);
            portions.push({ batchId: batch.id, quantityBase: take });
            remaining = parseFloat((remaining - take).toFixed(3));
        }
        return portions;
    }
    async getOpenShipping(id, tenantId) {
        const shipping = await this.shippingRepo.findOne({ where: { id, tenant_id: tenantId } });
        if (!shipping)
            throw new common_1.NotFoundException('Envío no encontrado');
        if (!shipping_entity_1.ACTIVE_SHIPPING_STATUSES.includes(shipping.status)) {
            throw new common_1.BadRequestException(`El envío está ${shipping.status}; ya no se puede modificar`);
        }
        return shipping;
    }
    async goodsDetails(manager, stop) {
        const redelivery = stop.redelivery_id
            ? (await (0, current_delivery_util_1.redeliveriesById)(manager, [stop.redelivery_id])).get(stop.redelivery_id) ?? { lines: [] }
            : null;
        const details = (0, current_delivery_util_1.applyRedelivery)(await manager.find(sales_order_detail_entity_1.SalesOrderDetail, {
            where: { sales_order_id: stop.sales_order_id },
            relations: ['product'],
        }), redelivery);
        return details.filter((d) => d.product?.item_kind !== product_item_kind_enum_1.ProductItemKind.Service);
    }
    baseFactor(detail) {
        const qty = parseFloat(String(detail.quantity ?? 0));
        const base = parseFloat(String(detail.quantity_base_uom ?? 0));
        if (qty > 0 && base > 0)
            return base / qty;
        return 1;
    }
    label(detail) {
        return detail.custom_description?.trim() || detail.product?.name || 'Producto';
    }
};
exports.UnitReturnsService = UnitReturnsService;
exports.UnitReturnsService = UnitReturnsService = UnitReturnsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(shipping_entity_1.Shipping)),
    __param(1, (0, typeorm_1.InjectRepository)(shipping_stop_entity_1.ShippingStop)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.DataSource,
        shipping_delivery_service_1.ShippingDeliveryService,
        inventory_stock_ledger_service_1.InventoryStockLedgerService,
        inventory_stock_ledger_valuation_service_1.InventoryStockLedgerValuationService,
        inventory_transfer_service_1.InventoryTransferService,
        waste_service_1.WasteService,
        sales_order_redelivery_service_1.SalesOrderRedeliveryService])
], UnitReturnsService);
//# sourceMappingURL=unit-returns.service.js.map