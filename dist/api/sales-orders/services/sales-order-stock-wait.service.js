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
var SalesOrderStockWaitService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SalesOrderStockWaitService = exports.STOCK_WAITING_ORDERS_PROCESS = void 0;
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const schedule_1 = require("@nestjs/schedule");
const typeorm_1 = require("typeorm");
const background_process_log_service_1 = require("../../background-processes/background-process-log.service");
const control_desk_settings_service_1 = require("../../realtime/control-desk-settings.service");
const sales_order_creation_settings_service_1 = require("./sales-order-creation-settings.service");
const sales_order_service_1 = require("./sales-order.service");
exports.STOCK_WAITING_ORDERS_PROCESS = 'stock_waiting_orders';
const REDELIVERY_JOIN_SQL = `LEFT JOIN sales_order_redeliveries rd ON rd.sales_order_id = d.sales_order_id AND rd.status = 'open'
        LEFT JOIN sales_order_redelivery_lines rl ON rl.redelivery_id = rd.id AND rl.sales_order_detail_id = d.id`;
const NEEDED_BASE_SQL = `IF(rd.id IS NULL, d.quantity_base_uom, COALESCE(rl.quantity_base, 0))`;
const FOLLOW_UP_ORDER_SQL = `(so.backorder_of_id IS NOT NULL OR EXISTS (
        SELECT 1 FROM sales_order_redeliveries ro WHERE ro.sales_order_id = so.id AND ro.status = 'open'))`;
let SalesOrderStockWaitService = SalesOrderStockWaitService_1 = class SalesOrderStockWaitService {
    dataSource;
    moduleRef;
    creationSettings;
    logs;
    logger = new common_1.Logger(SalesOrderStockWaitService_1.name);
    running = new Set();
    lastRun = new Map();
    constructor(dataSource, moduleRef, creationSettings, logs) {
        this.dataSource = dataSource;
        this.moduleRef = moduleRef;
        this.creationSettings = creationSettings;
        this.logs = logs;
    }
    async policy(tenantId) {
        const allowOutOfStock = await this.creationSettings.isOutOfStockAllowed(tenantId);
        let backorders = false;
        try {
            const settings = this.moduleRef.get(control_desk_settings_service_1.ControlDeskSettingsService, { strict: false });
            const values = await settings.get(tenantId);
            backorders = !!values.backorder_on_shortage || !!values.redelivery_on_return;
        }
        catch {
            backorders = false;
        }
        return { allowOutOfStock, backorders };
    }
    lastRunAt(tenantId) {
        return this.lastRun.get(tenantId) ?? null;
    }
    async waitingCount(tenantId) {
        const policy = await this.policy(tenantId);
        if (!policy.allowOutOfStock && !policy.backorders)
            return 0;
        const rows = await this.dataSource.query(`SELECT COUNT(*) AS total FROM inv_s_sales_orders so
        WHERE so.tenant_id = ? AND so.general_status = 'Creada' AND so.requires_selection_assembly = 1
          ${policy.allowOutOfStock ? '' : `AND ${FOLLOW_UP_ORDER_SQL}`}
          AND ${this.shortageSql(false)}`, [tenantId]);
        return Number(rows[0]?.total ?? 0);
    }
    async run(tenantId, options) {
        const policy = await this.policy(tenantId);
        const empty = { enabled: policy.allowOutOfStock || policy.backorders, checked: 0, held_orders: 0, reserved: [] };
        if (!empty.enabled)
            return empty;
        if (this.running.has(tenantId))
            return empty;
        this.running.add(tenantId);
        try {
            return await this.process(tenantId, policy.allowOutOfStock, options);
        }
        finally {
            this.running.delete(tenantId);
            this.lastRun.set(tenantId, new Date());
        }
    }
    async sweep() {
        let tenants = [];
        try {
            tenants = await this.dataSource.query(`SELECT tenant_id FROM sales_order_creation_settings WHERE allow_out_of_stock = 1
         UNION SELECT tenant_id FROM sales_order_redeliveries WHERE status = 'open'`);
        }
        catch {
            return;
        }
        for (const { tenant_id } of tenants) {
            await this.run(tenant_id, { trigger: 'cron' }).catch((error) => this.logger.warn(`Órdenes en espera (${tenant_id}): ${error.message}`));
        }
    }
    async logWaiting(tenantId, userId, order) {
        const policy = await this.policy(tenantId);
        if (!policy.allowOutOfStock && !policy.backorders)
            return;
        const rows = await this.dataSource.query(`SELECT d.product_id, p.name, ${NEEDED_BASE_SQL} AS needed,
                COALESCE((SELECT SUM(a.quantity_allocated) FROM inv_s_sales_order_batch_allocations a
                           WHERE a.sales_order_detail_id = d.id AND a.delivered_at IS NULL), 0) AS held,
                u.name AS uom
           FROM inv_s_sales_order_details d
           JOIN products p ON p.id = d.product_id AND p.item_kind = 'goods'
           LEFT JOIN uom_catalog u ON u.id = d.base_uom_id
           ${REDELIVERY_JOIN_SQL}
          WHERE d.sales_order_id = ?`, [order.id]);
        for (const row of rows) {
            const missing = parseFloat((Number(row.needed) - Number(row.held)).toFixed(3));
            if (missing <= 0.0005)
                continue;
            const uom = row.uom ? String(row.uom).toLowerCase() : null;
            await this.logs.log({
                tenantId,
                processCode: exports.STOCK_WAITING_ORDERS_PROCESS,
                event: 'waiting',
                trigger: 'create',
                salesOrderId: order.id,
                salesOrderFolio: order.folio,
                productId: row.product_id,
                productName: row.name,
                quantity: missing,
                uom,
                userId,
                message: `${order.folio} se creó sin stock completo: espera ${this.qty(missing)}${uom ? ' ' + uom : ''} de ${row.name}.`,
            });
        }
    }
    async afterRelease(tenantId, userId, order, released) {
        const policy = await this.policy(tenantId);
        if (!policy.allowOutOfStock && !policy.backorders)
            return;
        const items = released.filter((row) => row.quantity > 0.0005);
        if (!items.length)
            return;
        const names = await this.productNames(items.map((row) => row.product_id));
        const uoms = await this.uomNames(items.map((row) => row.base_uom_id ?? null));
        for (const item of items) {
            const name = names.get(item.product_id) ?? 'Producto';
            const uom = item.base_uom_id ? uoms.get(item.base_uom_id) ?? null : null;
            await this.logs.log({
                tenantId,
                processCode: exports.STOCK_WAITING_ORDERS_PROCESS,
                event: 'released',
                trigger: 'cancel',
                sourceLabel: `${order.folio} cancelada`,
                salesOrderId: order.id,
                salesOrderFolio: order.folio,
                productId: item.product_id,
                productName: name,
                quantity: item.quantity,
                uom,
                userId,
                message: `Se canceló ${order.folio}: se liberaron ${this.qty(item.quantity)}${uom ? ' ' + uom : ''} de ${name}.`,
            });
        }
        await this.run(tenantId, {
            trigger: 'cancel',
            userId,
            productIds: items.map((row) => row.product_id),
            sourceLabel: `${order.folio} cancelada`,
        });
    }
    async process(tenantId, allowOutOfStock, options) {
        const params = [tenantId];
        let productFilter = '';
        if (options.productIds?.length) {
            productFilter = ` AND d.product_id IN (${options.productIds.map(() => '?').join(', ')})`;
            params.push(...options.productIds);
        }
        const waiting = await this.dataSource.query(`SELECT so.id, so.folio, so.created_by FROM inv_s_sales_orders so
        WHERE so.tenant_id = ? AND so.general_status = 'Creada' AND so.requires_selection_assembly = 1
          ${allowOutOfStock ? '' : `AND ${FOLLOW_UP_ORDER_SQL}`}
          AND ${this.shortageSql(true, productFilter)}
        ORDER BY so.expected_delivery_date IS NULL, so.expected_delivery_date ASC, so.created_at ASC
        LIMIT 200`, params);
        const result = { enabled: true, checked: waiting.length, held_orders: 0, reserved: [] };
        if (!waiting.length)
            return result;
        const salesOrders = this.moduleRef.get(sales_order_service_1.SalesOrderService, { strict: false });
        for (const order of waiting) {
            const userId = options.userId || order.created_by;
            if (!userId)
                continue;
            try {
                const outcome = await salesOrders.holdCreatedOrder(order.id, tenantId, userId);
                const added = outcome.lines.filter((line) => line.added > 0.0005);
                if (!added.length && !outcome.fully_held)
                    continue;
                result.held_orders += 1;
                const names = await this.productNames(added.map((line) => line.product_id));
                const uoms = await this.uomNames(added.map((line) => line.base_uom_id));
                for (const line of added) {
                    const name = names.get(line.product_id) ?? 'Producto';
                    const uom = line.base_uom_id ? uoms.get(line.base_uom_id) ?? null : null;
                    const missing = parseFloat((line.needed - line.held).toFixed(3));
                    const unit = uom ? ' ' + uom : '';
                    await this.logs.log({
                        tenantId,
                        processCode: exports.STOCK_WAITING_ORDERS_PROCESS,
                        event: 'hold',
                        trigger: options.trigger,
                        sourceLabel: options.sourceLabel ?? null,
                        salesOrderId: order.id,
                        salesOrderFolio: order.folio,
                        productId: line.product_id,
                        productName: name,
                        quantity: line.added,
                        uom,
                        userId: options.userId ?? null,
                        message: `Llegó ${name}: se apartaron ${this.qty(line.added)}${unit} para ${order.folio}` +
                            (missing > 0.0005 ? ` (aún faltan ${this.qty(missing)}${unit}).` : ' (renglón completo).'),
                    });
                }
                if (outcome.fully_held) {
                    result.reserved.push(order.folio);
                    await this.logs.log({
                        tenantId,
                        processCode: exports.STOCK_WAITING_ORDERS_PROCESS,
                        event: 'reserved',
                        trigger: options.trigger,
                        sourceLabel: options.sourceLabel ?? null,
                        salesOrderId: order.id,
                        salesOrderFolio: order.folio,
                        userId: options.userId ?? null,
                        message: `${order.folio} ya tiene todo: pasó a Reservada y entró a Mesa de Control.`,
                    });
                }
            }
            catch (error) {
                await this.logs.log({
                    tenantId,
                    processCode: exports.STOCK_WAITING_ORDERS_PROCESS,
                    event: 'error',
                    trigger: options.trigger,
                    sourceLabel: options.sourceLabel ?? null,
                    salesOrderId: order.id,
                    salesOrderFolio: order.folio,
                    userId: options.userId ?? null,
                    message: `No se pudo apartar para ${order.folio}: ${error.message}`,
                });
            }
        }
        if (result.held_orders) {
            await this.logs.log({
                tenantId,
                processCode: exports.STOCK_WAITING_ORDERS_PROCESS,
                event: 'run',
                trigger: options.trigger,
                sourceLabel: options.sourceLabel ?? null,
                userId: options.userId ?? null,
                message: `Se revisaron ${result.checked} orden(es) en espera: ${result.held_orders} recibieron mercancía` +
                    (result.reserved.length ? `, ${result.reserved.length} ya completas (${result.reserved.slice(0, 6).join(', ')}).` : '.'),
            });
        }
        return result;
    }
    shortageSql(withStock, productFilter = '') {
        const stock = withStock
            ? `AND EXISTS (
            SELECT 1 FROM inv_s_batches b JOIN warehouses w ON w.id = b.warehouse_id
             WHERE b.tenant_id = so.tenant_id AND b.product_id = d.product_id AND b.available_quantity > 0
               AND (b.uom_id = d.base_uom_id OR d.base_uom_id IS NULL)
               AND ((so.warehouse_id IS NOT NULL AND b.warehouse_id = so.warehouse_id)
                 OR (so.warehouse_id IS NULL AND w.billing_branch_id = so.billing_branch_id)))`
            : '';
        return `EXISTS (
      SELECT 1 FROM inv_s_sales_order_details d
        JOIN products p ON p.id = d.product_id AND p.item_kind = 'goods'
        ${REDELIVERY_JOIN_SQL}
       WHERE d.sales_order_id = so.id ${productFilter}
         AND ${NEEDED_BASE_SQL} > COALESCE((
           SELECT SUM(a.quantity_allocated) FROM inv_s_sales_order_batch_allocations a
            WHERE a.sales_order_detail_id = d.id AND a.delivered_at IS NULL), 0) + 0.0005
         ${stock})`;
    }
    async productNames(ids) {
        const unique = Array.from(new Set(ids.filter(Boolean)));
        if (!unique.length)
            return new Map();
        const rows = await this.dataSource.query(`SELECT id, name FROM products WHERE id IN (?)`, [unique]);
        return new Map(rows.map((row) => [row.id, row.name]));
    }
    async uomNames(ids) {
        const unique = Array.from(new Set(ids.filter((id) => !!id)));
        if (!unique.length)
            return new Map();
        const rows = await this.dataSource.query(`SELECT id, name FROM uom_catalog WHERE id IN (?)`, [unique]);
        return new Map(rows.map((row) => [row.id, String(row.name).toLowerCase()]));
    }
    qty(value) {
        return new Intl.NumberFormat('es-MX', { maximumFractionDigits: 3 }).format(value);
    }
};
exports.SalesOrderStockWaitService = SalesOrderStockWaitService;
__decorate([
    (0, schedule_1.Cron)('0 */10 * * * *'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SalesOrderStockWaitService.prototype, "sweep", null);
exports.SalesOrderStockWaitService = SalesOrderStockWaitService = SalesOrderStockWaitService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        core_1.ModuleRef,
        sales_order_creation_settings_service_1.SalesOrderCreationSettingsService,
        background_process_log_service_1.BackgroundProcessLogService])
], SalesOrderStockWaitService);
//# sourceMappingURL=sales-order-stock-wait.service.js.map