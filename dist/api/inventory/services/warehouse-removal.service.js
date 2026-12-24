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
var WarehouseRemovalService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.WarehouseRemovalService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const inventory_transfer_status_enum_1 = require("../../../entities/inventory/inventory-transfer-status.enum");
const warehouse_usage_util_1 = require("../../warehouse/utils/warehouse-usage.util");
const warehouse_relocation_util_1 = require("../utils/warehouse-relocation.util");
const warehouse_removal_util_1 = require("../utils/warehouse-removal.util");
const FOLIOS_SHOWN = 6;
let WarehouseRemovalService = WarehouseRemovalService_1 = class WarehouseRemovalService {
    dataSource;
    logger = new common_1.Logger(WarehouseRemovalService_1.name);
    constructor(dataSource) {
        this.dataSource = dataSource;
    }
    summary(id, tenantId) {
        return this.buildSummary((sql, params) => this.dataSource.query(sql, params), id, tenantId);
    }
    async remove(id, destinationId, tenantId, userId) {
        const qr = this.dataSource.createQueryRunner();
        await qr.connect();
        await qr.startTransaction();
        try {
            const run = (sql, params) => qr.query(sql, params);
            await run(`SELECT id FROM warehouses WHERE id IN (?) AND tenant_id = ? ORDER BY id FOR UPDATE`, [
                [id, destinationId ?? id],
                tenantId,
            ]);
            await run(`SELECT id FROM inv_s_batches WHERE warehouse_id = ? FOR UPDATE`, [id]);
            const summary = await this.buildSummary(run, id, tenantId);
            if (summary.blocker)
                throw new common_1.ConflictException(summary.blocker);
            let destination = null;
            if (summary.dependencies.length) {
                destination = summary.destinations.find((item) => item.id === destinationId) ?? null;
                if (!destination) {
                    throw new common_1.BadRequestException(`Elige a qué almacén de la sucursal se mueve lo que tiene "${summary.name}".`);
                }
                await (0, warehouse_relocation_util_1.relocateWarehouse)(run, { tenantId, userId, source: summary, destination });
            }
            await run(`UPDATE warehouses SET status = 'inactive' WHERE id = ? AND tenant_id = ?`, [id, tenantId]);
            await qr.commitTransaction();
            this.logger.log(`Almacén ${id} inactivo${destination ? ` → ${destination.id}` : ''}: ${summary.dependencies.map((item) => `${item.key}=${item.count}`).join(' ') || 'sin nada que mover'}`);
            return { id, status: 'inactive', destination, moved: summary.dependencies };
        }
        catch (error) {
            await qr.rollbackTransaction();
            throw error;
        }
        finally {
            await qr.release();
        }
    }
    async buildSummary(run, id, tenantId) {
        const [warehouse] = await run(`SELECT id, name, status, billing_branch_id FROM warehouses WHERE id = ? AND tenant_id = ? LIMIT 1`, [id, tenantId]);
        if (!warehouse)
            throw new common_1.NotFoundException('Almacén no encontrado');
        const inUse = await (0, warehouse_usage_util_1.findWarehousesInUse)(run, [id]);
        const destinations = warehouse.billing_branch_id
            ? await run(`SELECT id, name, prefix FROM warehouses
            WHERE tenant_id = ? AND billing_branch_id = ? AND id <> ? AND status = 'active' AND COALESCE(prefix, '') <> ''
            ORDER BY name`, [tenantId, warehouse.billing_branch_id, id])
            : [];
        const dependencies = await this.loadDependencies(run, id, tenantId);
        return {
            id: warehouse.id,
            name: warehouse.name,
            status: warehouse.status,
            in_use: inUse.has(id),
            dependencies,
            blocker: (0, warehouse_removal_util_1.warehouseRemovalBlocker)(warehouse.name, dependencies.length, destinations.length),
            destinations,
        };
    }
    async loadDependencies(run, id, tenantId) {
        const [stock] = await run(`SELECT COUNT(*) AS batches, COUNT(DISTINCT product_id) AS products
         FROM inv_s_batches WHERE tenant_id = ? AND warehouse_id = ? AND available_quantity > 0`, [tenantId, id]);
        const held = await run(`SELECT DISTINCT so.id, so.folio
         FROM inv_s_batches b
         JOIN inv_s_sales_order_batch_allocations a ON a.inventory_batch_id = b.id AND a.delivered_at IS NULL
         JOIN inv_s_sales_order_details d ON d.id = a.sales_order_detail_id
         JOIN inv_s_sales_orders so ON so.id = d.sales_order_id
        WHERE b.tenant_id = ? AND b.warehouse_id = ? AND so.general_status NOT IN (?)`, [tenantId, id, warehouse_removal_util_1.CLOSED_ORDER_STATUSES]);
        const picking = await run(`SELECT DISTINCT so.id, so.folio
         FROM control_desk_pick_tasks t
         JOIN control_desk_jobs j ON j.id = t.job_id AND j.status <> 'cancelled'
         JOIN inv_s_sales_orders so ON so.id = j.sales_order_id
        WHERE t.tenant_id = ? AND t.warehouse_id = ? AND t.status <> 'cancelled' AND so.general_status NOT IN (?)`, [tenantId, id, warehouse_removal_util_1.CLOSED_ORDER_STATUSES]);
        const assigned = await run(`SELECT id, folio FROM inv_s_sales_orders WHERE tenant_id = ? AND warehouse_id = ? AND general_status NOT IN (?)`, [tenantId, id, warehouse_removal_util_1.CLOSED_ORDER_STATUSES]);
        const folios = async (sql, params) => (await run(sql, params)).map((row) => String(row.folio ?? '')).sort();
        const transfersOut = await folios(`SELECT folio FROM inv_s_inventory_transfers WHERE tenant_id = ? AND source_warehouse_id = ? AND status IN (?)`, [tenantId, id, inventory_transfer_status_enum_1.OPEN_TRANSFER_STATUSES]);
        const transfersIn = await folios(`SELECT folio FROM inv_s_inventory_transfers WHERE tenant_id = ? AND destination_warehouse_id = ? AND status IN (?)`, [tenantId, id, inventory_transfer_status_enum_1.OPEN_TRANSFER_STATUSES]);
        const purchases = await folios(`SELECT folio FROM inv_s_purchase_order_batch WHERE tenant_id = ? AND warehouse_id = ? AND general_status NOT IN ('Recibida', 'Cancelada')`, [tenantId, id]);
        const audits = await folios(`SELECT folio FROM inv_s_inventory_audits WHERE tenant_id = ? AND warehouse_id = ? AND status IN ('draft', 'submitted')`, [tenantId, id]);
        const quotations = await folios(`SELECT folio FROM inv_s_quotations WHERE tenant_id = ? AND warehouse_id = ? AND general_status = 'Creada'`, [tenantId, id]);
        const shippings = await folios(`SELECT folio FROM shippings WHERE tenant_id = ? AND origin_warehouse_id = ? AND status NOT IN ('Completado', 'Cancelado')`, [tenantId, id]);
        const [people] = await run(`SELECT (SELECT COUNT(*) FROM customers WHERE tenant_id = ? AND warehouse_id = ?) AS customers,
              (SELECT COUNT(*) FROM user_warehouse_assignments WHERE tenant_id = ? AND warehouse_id = ?) AS users`, [tenantId, id, tenantId, id]);
        const orders = [...new Map([...held, ...picking, ...assigned].map((row) => [row.id, row.folio])).values()].sort();
        const products = Number(stock.products);
        const item = (key, label, count, detail = null, list = []) => ({ key, label, count, detail, folios: list.slice(0, FOLIOS_SHOWN) });
        return [
            item('stock', 'Productos con existencia', products, `en ${(0, warehouse_removal_util_1.plural)(Number(stock.batches), 'lote', 'lotes')}`),
            item('orders', 'Órdenes de venta sin entregar', orders.length, [
                held.length ? `${held.length} con producto apartado aquí` : '',
                picking.length ? `${picking.length} por surtir en Mesa de Control` : '',
            ]
                .filter(Boolean)
                .join(' · ') || null, orders),
            item('transfers', 'Transferencias sin recibir', transfersOut.length + transfersIn.length, [
                transfersOut.length ? (0, warehouse_removal_util_1.plural)(transfersOut.length, 'sale de aquí', 'salen de aquí') : '',
                transfersIn.length ? (0, warehouse_removal_util_1.plural)(transfersIn.length, 'viene para acá', 'vienen para acá') : '',
            ]
                .filter(Boolean)
                .join(' · ') || null, [...transfersOut, ...transfersIn]),
            item('purchases', 'Órdenes de compra por recibir', purchases.length, null, purchases),
            item('audits', 'Auditorías de inventario abiertas', audits.length, null, audits),
            item('quotations', 'Cotizaciones abiertas', quotations.length, null, quotations),
            item('shippings', 'Envíos abiertos', shippings.length, null, shippings),
            item('customers', 'Clientes con este almacén', Number(people.customers)),
            item('users', 'Usuarios asignados', Number(people.users)),
        ].filter((row) => row.count > 0);
    }
};
exports.WarehouseRemovalService = WarehouseRemovalService;
exports.WarehouseRemovalService = WarehouseRemovalService = WarehouseRemovalService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource])
], WarehouseRemovalService);
//# sourceMappingURL=warehouse-removal.service.js.map