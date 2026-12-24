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
const warehouse_removal_util_1 = require("../utils/warehouse-removal.util");
const inventory_transfer_service_1 = require("./inventory-transfer.service");
const ORDERS_IN_WAREHOUSE = ['Creada', 'Reservada', 'En Selección', 'Lista para envío'];
let WarehouseRemovalService = WarehouseRemovalService_1 = class WarehouseRemovalService {
    dataSource;
    transfers;
    logger = new common_1.Logger(WarehouseRemovalService_1.name);
    constructor(dataSource, transfers) {
        this.dataSource = dataSource;
        this.transfers = transfers;
    }
    async summary(id, tenantId) {
        const [warehouse] = await this.dataSource.query(`SELECT id, name, status, billing_branch_id FROM warehouses WHERE id = ? AND tenant_id = ? LIMIT 1`, [id, tenantId]);
        if (!warehouse)
            throw new common_1.NotFoundException('Almacén no encontrado');
        const inUse = await (0, warehouse_usage_util_1.findWarehousesInUse)((sql, params) => this.dataSource.query(sql, params), [id]);
        const [stock] = await this.dataSource.query(`SELECT COUNT(*) AS batches, COUNT(DISTINCT product_id) AS products
         FROM inv_s_batches WHERE tenant_id = ? AND warehouse_id = ? AND available_quantity > 0`, [tenantId, id]);
        const [open] = await this.dataSource.query(`SELECT COUNT(*) AS total, SUBSTRING_INDEX(GROUP_CONCAT(folio ORDER BY folio), ',', 3) AS folios
         FROM inv_s_inventory_transfers
        WHERE tenant_id = ? AND (source_warehouse_id = ? OR destination_warehouse_id = ?) AND status IN (?)`, [tenantId, id, id, inventory_transfer_status_enum_1.OPEN_TRANSFER_STATUSES]);
        const [orders] = await this.dataSource.query(`SELECT COUNT(DISTINCT so.id) AS total,
              SUBSTRING_INDEX(GROUP_CONCAT(DISTINCT so.folio ORDER BY so.folio), ',', 3) AS folios
         FROM inv_s_batches b
         JOIN inv_s_sales_order_batch_allocations a ON a.inventory_batch_id = b.id AND a.delivered_at IS NULL
         JOIN inv_s_sales_order_details d ON d.id = a.sales_order_detail_id
         JOIN inv_s_sales_orders so ON so.id = d.sales_order_id
        WHERE b.tenant_id = ? AND b.warehouse_id = ? AND so.general_status IN (?)`, [tenantId, id, ORDERS_IN_WAREHOUSE]);
        const destinations = warehouse.billing_branch_id
            ? await this.dataSource.query(`SELECT id, name, prefix FROM warehouses
            WHERE tenant_id = ? AND billing_branch_id = ? AND id <> ? AND status = 'active' AND COALESCE(prefix, '') <> ''
            ORDER BY name`, [tenantId, warehouse.billing_branch_id, id])
            : [];
        const counts = {
            batches: Number(stock.batches),
            open_transfers: Number(open.total),
            open_orders: Number(orders.total),
        };
        return {
            id: warehouse.id,
            name: warehouse.name,
            status: warehouse.status,
            in_use: inUse.has(id),
            products: Number(stock.products),
            ...counts,
            blocker: (0, warehouse_removal_util_1.warehouseRemovalBlocker)(warehouse.name, {
                ...counts,
                destinations: destinations.length,
                order_folios: splitFolios(orders.folios),
                transfer_folios: splitFolios(open.folios),
            }),
            destinations,
        };
    }
    async remove(id, destinationId, tenantId, userId) {
        const summary = await this.summary(id, tenantId);
        if (summary.blocker)
            throw new common_1.ConflictException(summary.blocker);
        let folio = null;
        if (summary.batches > 0) {
            const destination = summary.destinations.find((item) => item.id === destinationId);
            if (!destination) {
                throw new common_1.BadRequestException(`Elige a qué almacén de la sucursal se mueve la existencia de "${summary.name}".`);
            }
            folio = await this.moveStock(summary, destination, tenantId, userId);
        }
        const result = await this.dataSource.query(`UPDATE warehouses w SET w.status = 'inactive'
        WHERE w.id = ? AND w.tenant_id = ?
          AND NOT EXISTS (SELECT 1 FROM inv_s_batches b WHERE b.warehouse_id = w.id AND b.available_quantity > 0)`, [id, tenantId]);
        if (!Number(result?.affectedRows)) {
            throw new common_1.ConflictException(`Entró existencia nueva a "${summary.name}" mientras se movía. Inténtalo otra vez.`);
        }
        this.logger.log(`Almacén ${id} inactivo; ${summary.batches} lotes movidos${folio ? ` con ${folio}` : ''}`);
        return { id, status: 'inactive', transfer_folio: folio, batches_moved: summary.batches };
    }
    async moveStock(source, destination, tenantId, userId) {
        const batches = await this.dataSource.query(`SELECT id, available_quantity FROM inv_s_batches
        WHERE tenant_id = ? AND warehouse_id = ? AND available_quantity > 0 ORDER BY created_at, id`, [tenantId, source.id]);
        const transfer = await this.transfers.create({
            source_warehouse_id: source.id,
            destination_warehouse_id: destination.id,
            notes: `Se quitó el almacén ${source.name}`,
            lines: batches.map((batch) => ({ inventory_batch_id: batch.id, quantity: Number(batch.available_quantity) })),
        }, tenantId, userId);
        try {
            const lines = await this.dataSource.query(`SELECT id, quantity FROM inv_s_inventory_transfer_lines WHERE inventory_transfer_id = ?`, [transfer.id]);
            await this.transfers.receive(transfer.id, { lines: lines.map((line) => ({ id: line.id, quantity_received: Number(line.quantity) })) }, tenantId, userId);
        }
        catch (error) {
            await this.transfers.cancel(transfer.id, tenantId, userId);
            throw error;
        }
        return transfer.folio;
    }
};
exports.WarehouseRemovalService = WarehouseRemovalService;
exports.WarehouseRemovalService = WarehouseRemovalService = WarehouseRemovalService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        inventory_transfer_service_1.InventoryTransferService])
], WarehouseRemovalService);
function splitFolios(value) {
    return value ? String(value).split(',') : [];
}
//# sourceMappingURL=warehouse-removal.service.js.map