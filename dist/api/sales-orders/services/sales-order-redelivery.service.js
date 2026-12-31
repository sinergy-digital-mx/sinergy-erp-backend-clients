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
var SalesOrderRedeliveryService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SalesOrderRedeliveryService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const control_desk_job_entity_1 = require("../../../entities/control-desk/control-desk-job.entity");
const shipping_stop_line_entity_1 = require("../../../entities/logistics/shipping-stop-line.entity");
const sales_order_entity_1 = require("../../../entities/sales-orders/sales-order.entity");
const sales_order_batch_allocation_entity_1 = require("../../../entities/sales-orders/sales-order-batch-allocation.entity");
const sales_order_delivery_drop_entity_1 = require("../../../entities/sales-orders/sales-order-delivery-drop.entity");
const sales_order_detail_entity_1 = require("../../../entities/sales-orders/sales-order-detail.entity");
const sales_order_redelivery_entity_1 = require("../../../entities/sales-orders/sales-order-redelivery.entity");
const sales_order_redelivery_line_entity_1 = require("../../../entities/sales-orders/sales-order-redelivery-line.entity");
const customer_credit_ledger_service_1 = require("../../accounting/services/customer-credit-ledger.service");
const customer_debt_ledger_service_1 = require("../../accounting/services/customer-debt-ledger.service");
const electronic_invoice_service_1 = require("../../electronic-invoicing/services/electronic-invoice.service");
const control_desk_settings_service_1 = require("../../realtime/control-desk-settings.service");
const realtime_gateway_1 = require("../../realtime/realtime.gateway");
const planner_week_util_1 = require("../../planner/planner-week.util");
const current_delivery_util_1 = require("../utils/current-delivery.util");
const credit_note_util_1 = require("../utils/credit-note.util");
const order_document_service_1 = require("./order-document.service");
const sales_order_fulfillment_service_1 = require("./sales-order-fulfillment.service");
const sales_order_service_1 = require("./sales-order.service");
const EPSILON = 0.0005;
const round3 = (value) => parseFloat(value.toFixed(3));
const round2 = (value) => Math.round((value + Number.EPSILON) * 100) / 100;
let SalesOrderRedeliveryService = SalesOrderRedeliveryService_1 = class SalesOrderRedeliveryService {
    dataSource;
    settings;
    salesOrders;
    fulfillment;
    invoices;
    debtLedger;
    creditLedger;
    realtime;
    documents;
    logger = new common_1.Logger(SalesOrderRedeliveryService_1.name);
    constructor(dataSource, settings, salesOrders, fulfillment, invoices, debtLedger, creditLedger, realtime, documents) {
        this.dataSource = dataSource;
        this.settings = settings;
        this.salesOrders = salesOrders;
        this.fulfillment = fulfillment;
        this.invoices = invoices;
        this.debtLedger = debtLedger;
        this.creditLedger = creditLedger;
        this.realtime = realtime;
        this.documents = documents;
    }
    async isEnabled(tenantId) {
        return !!(await this.settings.get(tenantId)).redelivery_on_return;
    }
    async resolveStop(manager, params) {
        const { tenantId, userId, stop, lines, enabled } = params;
        if (!enabled && !stop.redelivery_id && !lines.some((line) => line.pending_action))
            return null;
        const order = await this.lockOrder(manager, tenantId, stop.sales_order_id);
        const details = await manager.find(sales_order_detail_entity_1.SalesOrderDetail, { where: { sales_order_id: order.id } });
        const byId = new Map(details.map((detail) => [detail.id, detail]));
        const redeliver = [];
        const drop = [];
        for (const line of lines) {
            const quantity = round3(Number(line.returned_good_quantity ?? 0) + Number(line.returned_damaged_quantity ?? 0));
            const detail = byId.get(line.sales_order_detail_id);
            if (quantity <= EPSILON || !detail)
                continue;
            if (!line.pending_action) {
                throw new common_1.BadRequestException(`${order.folio}: falta decidir si lo que faltó se lleva después o ya no lo quiere. Reabre la orden y vuelve a aprobarla.`);
            }
            const item = {
                detailId: detail.id,
                quantity,
                quantityBase: round3(quantity * this.baseFactor(detail)),
                reason: line.approved_reason ?? line.reported_reason ?? stop.delivery_reason ?? null,
            };
            (line.pending_action === 'redeliver' ? redeliver : drop).push(item);
        }
        if (stop.redelivery_id) {
            const missing = await manager.find(sales_order_redelivery_line_entity_1.SalesOrderRedeliveryLine, { where: { redelivery_id: stop.redelivery_id } });
            for (const line of missing) {
                if (Number(line.missing_quantity) <= EPSILON)
                    continue;
                const current = [...drop, ...redeliver].find((item) => item.detailId === line.sales_order_detail_id);
                if (current) {
                    current.quantity = round3(current.quantity + Number(line.missing_quantity));
                    current.quantityBase = round3(current.quantityBase + Number(line.missing_quantity_base));
                }
                else {
                    redeliver.push({
                        detailId: line.sales_order_detail_id,
                        quantity: Number(line.missing_quantity),
                        quantityBase: Number(line.missing_quantity_base),
                        reason: 'missing',
                    });
                }
            }
            await manager.update(sales_order_redelivery_entity_1.SalesOrderRedelivery, { id: stop.redelivery_id }, { status: 'done', closed_at: new Date() });
        }
        const followUp = await this.applyDrops(manager, tenantId, userId, order, details, drop, 'return', stop.id);
        if (redeliver.length) {
            followUp.redelivery = await this.openNext(manager, tenantId, userId, order, redeliver, stop.id);
        }
        else {
            await manager.update(sales_order_entity_1.SalesOrder, { id: order.id, tenant_id: tenantId }, { general_status: await this.finalStatus(manager, order.id), delivery_date_pending: false, updated_by: userId });
        }
        return followUp;
    }
    async afterCommit(followUp) {
        const { tenantId, userId, order } = followUp;
        const warnings = [];
        if (followUp.debtReduction > 0 && followUp.sourceId) {
            await this.debtLedger
                .captureDeliveryDrop({
                tenantId,
                salesOrderId: order.id,
                dropId: followUp.sourceId,
                amount: followUp.debtReduction,
                userId,
            })
                .catch((error) => this.logger.error(`Flujo de deuda ${order.folio}: ${error.message}`));
        }
        if (followUp.customerCredit > 0 && followUp.sourceId && order.fiscal_configuration_id) {
            await this.creditLedger
                .recordCredit({
                tenantId,
                customerId: order.customer_id,
                fiscalConfigurationId: order.fiscal_configuration_id,
                currency: 'MXN',
                amount: followUp.customerCredit,
                salesOrderId: order.id,
                electronicInvoiceId: followUp.sourceId,
                notes: `Producto no entregado de ${order.folio}`,
                userId,
            })
                .catch((error) => {
                this.logger.error(`Saldo a favor ${order.folio}: ${error.message}`);
                warnings.push(`${order.folio}: no se pudo registrar el saldo a favor de $${followUp.customerCredit.toFixed(2)}`);
            });
        }
        if (followUp.redelivery) {
            const folio = (0, current_delivery_util_1.deliveryFolio)(order.folio, followUp.redelivery.number);
            await this.salesOrders.holdCreatedOrder(order.id, tenantId, userId).catch((error) => {
                this.logger.error(`${folio}: ${error.message}`);
                warnings.push(`${folio}: no se apartó inventario. Usa «Reservar ahora» en la orden.`);
            });
            await this.documents.createForRedelivery(tenantId, userId, order.id, followUp.redelivery.id).catch((error) => {
                this.logger.error(`N de ${folio}: ${error.message}`);
                warnings.push(`${folio}: no se generó su notificación (N). Sale con el documento de la orden.`);
            });
            this.realtime.emitToTenant(tenantId, 'sales-order:backorder', {
                id: order.id,
                folio,
                parent_folio: order.folio,
                products: followUp.redelivery.products,
                kind: 'redelivery',
            });
        }
        return warnings;
    }
    async cancelOpen(salesOrderId, tenantId, userId) {
        const followUp = await this.dataSource.transaction(async (manager) => {
            const order = await this.lockOrder(manager, tenantId, salesOrderId);
            const redelivery = await (0, current_delivery_util_1.openRedelivery)(manager, order.id);
            if (!redelivery)
                throw new common_1.BadRequestException(`${order.folio} no tiene otra entrega pendiente.`);
            const folio = (0, current_delivery_util_1.deliveryFolio)(order.folio, redelivery.number);
            const [trip] = await manager.query(`SELECT sh.folio FROM shipping_stops st JOIN shippings sh ON sh.id = st.shipping_id
          WHERE st.redelivery_id = ? AND sh.status <> 'Cancelado' LIMIT 1`, [redelivery.id]);
            if (trip) {
                throw new common_1.BadRequestException(`${folio} ya va en el viaje ${trip.folio ?? ''}. Quítala del viaje primero.`);
            }
            const details = await manager.find(sales_order_detail_entity_1.SalesOrderDetail, { where: { sales_order_id: order.id } });
            const allocations = details.length
                ? await manager.find(sales_order_batch_allocation_entity_1.SalesOrderBatchAllocation, {
                    where: { sales_order_detail_id: (0, typeorm_1.In)(details.map((detail) => detail.id)), delivered_at: (0, typeorm_1.IsNull)() },
                })
                : [];
            await this.fulfillment.releaseAllocations(allocations, manager);
            await manager.delete(control_desk_job_entity_1.ControlDeskJob, { sales_order_id: order.id, tenant_id: tenantId });
            await manager.query(`DELETE FROM planner_placements WHERE tenant_id = ? AND sales_order_id = ?`, [
                tenantId,
                order.id,
            ]);
            await manager.update(sales_order_redelivery_entity_1.SalesOrderRedelivery, { id: redelivery.id }, { status: 'cancelled', closed_at: new Date() });
            await manager.query(`UPDATE order_documents SET cancelled_at = NOW(), cancelled_by = ? WHERE redelivery_id = ? AND cancelled_at IS NULL`, [userId, redelivery.id]);
            const items = redelivery.lines.map((line) => ({
                detailId: line.sales_order_detail_id,
                quantity: round3(Number(line.quantity) + Number(line.missing_quantity)),
                quantityBase: round3(Number(line.quantity_base) + Number(line.missing_quantity_base)),
                reason: line.reason,
            }));
            const result = await this.applyDrops(manager, tenantId, userId, order, details, items, 'redelivery_cancelled', redelivery.id);
            await manager.update(sales_order_entity_1.SalesOrder, { id: order.id, tenant_id: tenantId }, { general_status: await this.finalStatus(manager, order.id), delivery_date_pending: false, updated_by: userId });
            return result;
        });
        await this.afterCommit(followUp);
        return this.forOrder(salesOrderId, tenantId);
    }
    async applyPendingDrops(salesOrderId, tenantId, userId) {
        const followUp = await this.dataSource.transaction(async (manager) => {
            const order = await this.lockOrder(manager, tenantId, salesOrderId);
            if (await this.isInvoiced(tenantId, order.id)) {
                throw new common_1.BadRequestException(`${order.folio} tiene factura vigente: la diferencia va con nota de crédito.`);
            }
            const drops = await manager.find(sales_order_delivery_drop_entity_1.SalesOrderDeliveryDrop, {
                where: { tenant_id: tenantId, sales_order_id: order.id, status: 'credit_note' },
            });
            if (!drops.length)
                throw new common_1.BadRequestException(`${order.folio} no tiene diferencias pendientes.`);
            const details = await manager.find(sales_order_detail_entity_1.SalesOrderDetail, { where: { sales_order_id: order.id } });
            const effect = await this.lowerTotal(manager, tenantId, userId, order, details, drops);
            await manager.update(sales_order_delivery_drop_entity_1.SalesOrderDeliveryDrop, { id: (0, typeorm_1.In)(drops.map((row) => row.id)) }, { status: 'applied', applied_at: new Date() });
            return this.followUp(tenantId, userId, order, { ...effect, sourceId: drops[0].id });
        });
        await this.afterCommit(followUp);
        return this.forOrder(salesOrderId, tenantId);
    }
    async forOrder(salesOrderId, tenantId) {
        const manager = this.dataSource.manager;
        const [redeliveries, drops, details] = await Promise.all([
            manager.find(sales_order_redelivery_entity_1.SalesOrderRedelivery, {
                where: { tenant_id: tenantId, sales_order_id: salesOrderId },
                relations: ['lines'],
                order: { number: 'ASC' },
            }),
            manager.find(sales_order_delivery_drop_entity_1.SalesOrderDeliveryDrop, {
                where: { tenant_id: tenantId, sales_order_id: salesOrderId },
                order: { created_at: 'ASC' },
            }),
            manager.find(sales_order_detail_entity_1.SalesOrderDetail, {
                where: { sales_order_id: salesOrderId },
                relations: ['product', 'product_uom', 'product_uom.uom'],
            }),
        ]);
        if (!redeliveries.length && !drops.length)
            return null;
        const names = new Map(details.map((detail) => [
            detail.id,
            {
                product_name: detail.custom_description?.trim() || detail.product?.name || 'Producto',
                uom_name: detail.product_uom?.uom?.name ?? null,
            },
        ]));
        const nameOf = (id) => names.get(id) ?? { product_name: 'Producto', uom_name: null };
        const stops = await manager.query(`SELECT st.id, st.redelivery_number AS number, st.redelivery_id,
              COALESCE(st.approved_status, st.delivery_status) AS status,
              st.delivery_receiver_name AS receiver_name, st.delivery_reported_at AS reported_at,
              sh.id AS trip_id, sh.folio AS trip_folio, sh.status AS trip_status,
              DATE_FORMAT(sh.shipping_date, '%Y-%m-%d') AS shipping_date,
              NULLIF(TRIM(CONCAT_WS(' ', u.first_name, u.last_name)), '') AS driver_name
         FROM shipping_stops st
         JOIN shippings sh ON sh.id = st.shipping_id
         LEFT JOIN users u ON u.id = sh.driver_id
        WHERE st.tenant_id = ? AND st.sales_order_id = ? AND sh.status <> 'Cancelado'
        ORDER BY COALESCE(st.redelivery_number, 0)`, [tenantId, salesOrderId]);
        const stopLines = stops.length
            ? await manager.find(shipping_stop_line_entity_1.ShippingStopLine, {
                where: { tenant_id: tenantId, shipping_stop_id: (0, typeorm_1.In)(stops.map((stop) => stop.id)) },
            })
            : [];
        const [order] = await manager.query(`SELECT so.folio, so.total,
              (SELECT COALESCE(SUM(p.amount), 0) FROM inv_s_sales_order_payments p
                WHERE p.sales_order_id = so.id AND p.tenant_id = so.tenant_id) AS paid
         FROM inv_s_sales_orders so WHERE so.id = ? AND so.tenant_id = ?`, [salesOrderId, tenantId]);
        const deliveries = [null, ...redeliveries].map((redelivery) => {
            const stop = stops.find((row) => (row.redelivery_id ?? null) === (redelivery?.id ?? null)) ?? null;
            const lines = stop ? stopLines.filter((line) => line.shipping_stop_id === stop.id) : [];
            return {
                number: redelivery?.number ?? 0,
                folio: (0, current_delivery_util_1.deliveryFolio)(order?.folio ?? '', redelivery?.number),
                status: redelivery?.status ?? 'done',
                result: stop?.status ?? null,
                trip_id: stop?.trip_id ?? null,
                trip_folio: stop?.trip_folio ?? null,
                trip_status: stop?.trip_status ?? null,
                shipping_date: stop?.shipping_date ?? null,
                driver_name: stop?.driver_name ?? null,
                receiver_name: stop?.receiver_name ?? null,
                reported_at: stop?.reported_at ?? null,
                lines: lines.length
                    ? lines.map((line) => ({
                        ...nameOf(line.sales_order_detail_id),
                        reason: line.approved_reason ?? line.reported_reason ?? null,
                        reason_notes: line.approved_reason ? line.approved_notes : line.reported_notes,
                        quantity: Number(line.ordered_quantity),
                        delivered: (line.delivered_quantity ?? line.reported_delivered_quantity) == null
                            ? null
                            : Number(line.delivered_quantity ?? line.reported_delivered_quantity),
                    }))
                    : (redelivery?.lines ?? []).map((line) => ({
                        ...nameOf(line.sales_order_detail_id),
                        quantity: round3(Number(line.quantity) + Number(line.missing_quantity)),
                        delivered: null,
                    })),
            };
        });
        const pendingNote = round2(drops.filter((row) => row.status === 'credit_note').reduce((sum, row) => sum + Number(row.amount), 0));
        const invoice = pendingNote > 0 ? await this.incomeInvoice(tenantId, salesOrderId) : null;
        const invoiced = !!invoice;
        const issued = pendingNote > 0 ? await this.creditedDrops(drops) : 0;
        const open = redeliveries.find((row) => row.status === 'open') ?? null;
        return {
            deliveries,
            open_number: open?.number ?? null,
            can_cancel_open: !!open && !stops.some((stop) => stop.redelivery_id === open.id),
            dropped: drops.map((row) => ({
                ...nameOf(row.sales_order_detail_id),
                quantity: Number(row.quantity),
                amount: Number(row.amount),
                status: row.status,
                created_at: row.created_at,
            })),
            customer_credit: drops.some((row) => row.status === 'applied')
                ? round2(Math.max(0, Number(order?.paid ?? 0) - Number(order?.total ?? 0)))
                : 0,
            credit_note_pending: invoiced ? round2(Math.max(0, pendingNote - issued)) : 0,
            credit_note_invoice_id: invoice && (0, credit_note_util_1.isCreditableIncomeInvoice)(invoice) ? invoice.id : null,
            can_apply_drops: pendingNote > 0 && !invoiced,
        };
    }
    async openNext(manager, tenantId, userId, order, items, stopId) {
        const [{ last }] = await manager.query(`SELECT MAX(number) AS last FROM sales_order_redeliveries WHERE sales_order_id = ?`, [order.id]);
        const number = Number(last ?? 0) + 1;
        const saved = await manager.save(manager.create(sales_order_redelivery_entity_1.SalesOrderRedelivery, {
            tenant_id: tenantId,
            sales_order_id: order.id,
            number,
            status: 'open',
            source_shipping_stop_id: stopId,
            created_by: userId,
        }));
        for (const item of items) {
            await manager.save(manager.create(sales_order_redelivery_line_entity_1.SalesOrderRedeliveryLine, {
                redelivery_id: saved.id,
                sales_order_detail_id: item.detailId,
                quantity: item.quantity,
                quantity_base: item.quantityBase,
                reason: item.reason,
            }));
        }
        await manager.query(`UPDATE inv_s_sales_order_batch_allocations a
         JOIN inv_s_sales_order_details d ON d.id = a.sales_order_detail_id
          SET a.delivered_at = NOW()
        WHERE d.sales_order_id = ? AND a.delivered_at IS NULL`, [order.id]);
        await manager.delete(control_desk_job_entity_1.ControlDeskJob, { sales_order_id: order.id, tenant_id: tenantId });
        await manager.query(`DELETE FROM planner_placements WHERE tenant_id = ? AND sales_order_id = ?`, [
            tenantId,
            order.id,
        ]);
        await manager.update(sales_order_entity_1.SalesOrder, { id: order.id, tenant_id: tenantId }, {
            general_status: 'Creada',
            requires_selection_assembly: true,
            for_shipping: true,
            expected_delivery_date: new Date(`${(0, planner_week_util_1.todayInTimeZone)(new Date())}T12:00:00`),
            delivery_date_pending: true,
            corroborated_at: null,
            corroborated_by: null,
            updated_by: userId,
        });
        return { id: saved.id, number, products: items.length };
    }
    async applyDrops(manager, tenantId, userId, order, details, items, source, sourceId) {
        if (!items.length)
            return this.followUp(tenantId, userId, order, {});
        const invoiced = await this.isInvoiced(tenantId, order.id);
        const drops = [];
        for (const item of items) {
            drops.push(await manager.save(manager.create(sales_order_delivery_drop_entity_1.SalesOrderDeliveryDrop, {
                tenant_id: tenantId,
                sales_order_id: order.id,
                sales_order_detail_id: item.detailId,
                quantity: item.quantity,
                quantity_base: item.quantityBase,
                amount: this.amountOf(order, details, item),
                source,
                source_id: sourceId,
                status: invoiced ? 'credit_note' : 'applied',
                reason: item.reason,
                created_by: userId,
                applied_at: invoiced ? null : new Date(),
            })));
        }
        const effect = invoiced
            ? { debtReduction: 0, customerCredit: 0 }
            : await this.lowerTotal(manager, tenantId, userId, order, details, drops);
        return this.followUp(tenantId, userId, order, { ...effect, sourceId: drops[0].id, invoiced });
    }
    async lowerTotal(manager, tenantId, userId, order, details, drops) {
        for (const row of drops) {
            const detail = details.find((item) => item.id === row.sales_order_detail_id);
            if (!detail)
                continue;
            const before = Number(detail.quantity);
            detail.quantity_ordered = detail.quantity_ordered ?? before;
            detail.quantity = round3(Math.max(0, before - Number(row.quantity)));
            detail.quantity_base_uom = round3(Math.max(0, Number(detail.quantity_base_uom) - Number(row.quantity_base)));
            await manager.update(sales_order_detail_entity_1.SalesOrderDetail, { id: detail.id }, {
                quantity: detail.quantity,
                quantity_base_uom: detail.quantity_base_uom,
                quantity_ordered: detail.quantity_ordered,
                updated_by: userId,
            });
        }
        const previous = Number(order.total || 0);
        await this.salesOrders.recomputeTotals({ manager }, order.id, tenantId, userId, { skipCreditCheck: true });
        const [{ total, paid }] = await manager.query(`SELECT so.total,
              (SELECT COALESCE(SUM(p.amount), 0) FROM inv_s_sales_order_payments p
                WHERE p.sales_order_id = so.id AND p.tenant_id = so.tenant_id) AS paid
         FROM inv_s_sales_orders so WHERE so.id = ?`, [order.id]);
        const next = Number(total);
        const amountPaid = Number(paid);
        if (amountPaid > 0 && amountPaid + 0.005 >= next && order.payment_status !== 'Pagado') {
            await manager.update(sales_order_entity_1.SalesOrder, { id: order.id, tenant_id: tenantId }, { payment_status: 'Pagado' });
        }
        const pending = (value) => Math.max(0, value - amountPaid);
        const credit = (value) => Math.max(0, amountPaid - value);
        return {
            debtReduction: round2(Math.max(0, pending(previous) - pending(next))),
            customerCredit: round2(Math.max(0, credit(next) - credit(previous))),
        };
    }
    amountOf(order, details, item) {
        const gross = (detail, quantity) => quantity *
            Math.max(0, Number(detail.unit_price || 0) - Number(detail.discount_unit || 0)) *
            (1 + (Number(detail.iva_percentage || 0) + Number(detail.ieps_percentage || 0)) / 100);
        const all = details.reduce((sum, detail) => sum + gross(detail, Number(detail.quantity)), 0);
        const detail = details.find((row) => row.id === item.detailId);
        if (!detail || all <= 0)
            return 0;
        return round2((gross(detail, item.quantity) / all) * Number(order.total || 0));
    }
    async finalStatus(manager, salesOrderId) {
        const [{ delivered }] = await manager.query(`SELECT SUM(l.delivered_quantity) AS delivered
         FROM shipping_stop_lines l
         JOIN shipping_stops st ON st.id = l.shipping_stop_id
         JOIN shippings sh ON sh.id = st.shipping_id
        WHERE st.sales_order_id = ? AND st.approved_status IS NOT NULL AND sh.status <> 'Cancelado'`, [salesOrderId]);
        if (Number(delivered ?? 0) <= EPSILON)
            return 'No entregada';
        const dropped = await manager.count(sales_order_delivery_drop_entity_1.SalesOrderDeliveryDrop, { where: { sales_order_id: salesOrderId } });
        return dropped ? 'Entregada parcial' : 'Entregada';
    }
    async isInvoiced(tenantId, salesOrderId) {
        return !!(await this.incomeInvoice(tenantId, salesOrderId));
    }
    async incomeInvoice(tenantId, salesOrderId) {
        const vigentes = await this.invoices.findVigenteBySource(tenantId, 'sales_orders', salesOrderId);
        const income = vigentes.filter((invoice) => (invoice.tipo_comprobante || 'I').toUpperCase() === 'I');
        return income.find((invoice) => (0, credit_note_util_1.isCreditableIncomeInvoice)(invoice)) ?? income[0] ?? null;
    }
    async creditedDrops(drops) {
        const ids = drops.map((row) => row.credit_note_request_id).filter(Boolean);
        if (!ids.length)
            return 0;
        const rows = await this.dataSource.query(`SELECT r.id FROM credit_note_requests r LEFT JOIN electronic_invoices n ON n.id = r.credit_note_id
        WHERE r.id IN (?) AND (r.status IN ('approval', 'ready')
           OR (r.status = 'stamped' AND COALESCE(n.sat_status, '') <> 'Cancelado' AND n.stamp_status <> 'cancelled'))`, [ids]);
        const covered = new Set(rows.map((row) => row.id));
        return drops
            .filter((row) => row.status === 'credit_note' && covered.has(row.credit_note_request_id ?? ''))
            .reduce((sum, row) => sum + Number(row.amount), 0);
    }
    async lockOrder(manager, tenantId, id) {
        const order = await manager.findOne(sales_order_entity_1.SalesOrder, {
            where: { id, tenant_id: tenantId },
            lock: { mode: 'pessimistic_write' },
        });
        if (!order)
            throw new common_1.NotFoundException('Orden de venta no encontrada');
        return order;
    }
    followUp(tenantId, userId, order, effect) {
        return {
            tenantId,
            userId,
            order: {
                id: order.id,
                folio: order.folio,
                customer_id: order.customer_id,
                fiscal_configuration_id: order.fiscal_configuration_id ?? null,
            },
            redelivery: null,
            debtReduction: effect.debtReduction ?? 0,
            customerCredit: effect.customerCredit ?? 0,
            sourceId: effect.sourceId ?? null,
            invoiced: effect.invoiced ?? false,
        };
    }
    baseFactor(detail) {
        const quantity = Number(detail.quantity || 0);
        const base = Number(detail.quantity_base_uom || 0);
        return quantity > 0 && base > 0 ? base / quantity : 1;
    }
};
exports.SalesOrderRedeliveryService = SalesOrderRedeliveryService;
exports.SalesOrderRedeliveryService = SalesOrderRedeliveryService = SalesOrderRedeliveryService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        control_desk_settings_service_1.ControlDeskSettingsService,
        sales_order_service_1.SalesOrderService,
        sales_order_fulfillment_service_1.SalesOrderFulfillmentService,
        electronic_invoice_service_1.ElectronicInvoiceService,
        customer_debt_ledger_service_1.CustomerDebtLedgerService,
        customer_credit_ledger_service_1.CustomerCreditLedgerService,
        realtime_gateway_1.RealtimeGateway,
        order_document_service_1.OrderDocumentService])
], SalesOrderRedeliveryService);
//# sourceMappingURL=sales-order-redelivery.service.js.map