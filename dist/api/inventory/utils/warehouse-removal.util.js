"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MAX_REMOVAL_BATCHES = void 0;
exports.warehouseRemovalBlocker = warehouseRemovalBlocker;
exports.MAX_REMOVAL_BATCHES = 300;
function folioList(folios, total) {
    if (!folios?.length)
        return '';
    return ` (${folios.join(', ')}${total > folios.length ? '…' : ''})`;
}
function warehouseRemovalBlocker(name, counts) {
    if (counts.open_orders > 0) {
        const orders = counts.open_orders === 1 ? '1 orden de venta' : `${counts.open_orders} órdenes de venta`;
        return `"${name}" tiene producto apartado para ${orders} sin surtir${folioList(counts.order_folios, counts.open_orders)}. Súrtelas o cancélalas primero.`;
    }
    if (counts.open_transfers > 0) {
        const transfers = counts.open_transfers === 1 ? '1 transferencia' : `${counts.open_transfers} transferencias`;
        return `"${name}" tiene ${transfers} sin recibir${folioList(counts.transfer_folios, counts.open_transfers)}. Recíbelas o cancélalas primero.`;
    }
    if (counts.batches > exports.MAX_REMOVAL_BATCHES) {
        return `"${name}" tiene ${counts.batches} lotes con existencia y aquí se mueven hasta ${exports.MAX_REMOVAL_BATCHES}. Muévelos por partes desde Transferencias.`;
    }
    if (counts.batches > 0 && counts.destinations === 0) {
        return `"${name}" tiene existencia y la sucursal no tiene otro almacén activo con prefijo a dónde moverla.`;
    }
    return null;
}
//# sourceMappingURL=warehouse-removal.util.js.map