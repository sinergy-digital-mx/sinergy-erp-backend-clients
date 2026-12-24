"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WAREHOUSE_USAGE_COLUMNS = void 0;
exports.findWarehousesInUse = findWarehousesInUse;
exports.assertWarehousesRemovable = assertWarehousesRemovable;
const common_1 = require("@nestjs/common");
exports.WAREHOUSE_USAGE_COLUMNS = [
    ['inv_s_batches', 'warehouse_id'],
    ['inv_s_stock_ledger', 'warehouse_id'],
    ['inv_s_inventory_audits', 'warehouse_id'],
    ['inv_s_inventory_transfers', 'source_warehouse_id'],
    ['inv_s_inventory_transfers', 'destination_warehouse_id'],
    ['inv_s_purchase_order_batch', 'warehouse_id'],
    ['inv_s_waste_records', 'warehouse_id'],
    ['inv_s_quotations', 'warehouse_id'],
    ['inv_s_sales_orders', 'warehouse_id'],
    ['control_desk_pick_tasks', 'warehouse_id'],
    ['control_desk_pick_lines', 'warehouse_id'],
    ['shippings', 'origin_warehouse_id'],
];
async function findWarehousesInUse(query, warehouseIds) {
    if (!warehouseIds.length)
        return new Set();
    const usage = exports.WAREHOUSE_USAGE_COLUMNS.map(([table, column]) => `EXISTS (SELECT 1 FROM ${table} t WHERE t.${column} = w.id)`).join(' OR ');
    const rows = await query(`SELECT w.id FROM warehouses w WHERE w.id IN (${warehouseIds.map(() => '?').join(', ')}) AND (${usage})`, warehouseIds);
    return new Set(rows.map((row) => String(row.id)));
}
async function assertWarehousesRemovable(query, warehouses) {
    const inUse = await findWarehousesInUse(query, warehouses.map((warehouse) => warehouse.id));
    const names = warehouses.filter((warehouse) => inUse.has(warehouse.id)).map((warehouse) => `"${warehouse.name}"`);
    if (!names.length)
        return;
    throw new common_1.ConflictException(names.length === 1
        ? `No se puede eliminar el almacén ${names[0]} porque ya tiene inventario o movimientos. Edítalo o usa «Eliminar» para mover su inventario y dejarlo inactivo.`
        : `No se pueden eliminar los almacenes ${names.join(', ')} porque ya tienen inventario o movimientos. Edítalos o usa «Eliminar» para mover su inventario y dejarlos inactivos.`);
}
//# sourceMappingURL=warehouse-usage.util.js.map