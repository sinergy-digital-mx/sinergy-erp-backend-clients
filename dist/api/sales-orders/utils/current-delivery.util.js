"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deliveryFolio = deliveryFolio;
exports.applyRedelivery = applyRedelivery;
exports.openRedelivery = openRedelivery;
exports.openRedeliveriesByOrder = openRedeliveriesByOrder;
exports.redeliveriesById = redeliveriesById;
const typeorm_1 = require("typeorm");
const sales_order_redelivery_entity_1 = require("../../../entities/sales-orders/sales-order-redelivery.entity");
const EPSILON = 0.0005;
function deliveryFolio(folio, number) {
    return (folio && number ? `${folio}-R${number}` : folio);
}
function applyRedelivery(details, redelivery) {
    if (!redelivery)
        return details;
    const lines = new Map((redelivery.lines ?? []).map((line) => [line.sales_order_detail_id, line]));
    return details.flatMap((detail) => {
        const line = lines.get(detail.id);
        if (!line || Number(line.quantity) <= EPSILON)
            return [];
        const copy = Object.assign(Object.create(Object.getPrototypeOf(detail)), detail);
        copy.quantity = Number(line.quantity);
        copy.quantity_base_uom = Number(line.quantity_base);
        return [copy];
    });
}
async function openRedelivery(manager, salesOrderId) {
    return manager.findOne(sales_order_redelivery_entity_1.SalesOrderRedelivery, {
        where: { sales_order_id: salesOrderId, status: 'open' },
        relations: ['lines'],
    });
}
async function openRedeliveriesByOrder(manager, salesOrderIds) {
    const ids = [...new Set(salesOrderIds.filter(Boolean))];
    if (!ids.length)
        return new Map();
    const rows = await manager.find(sales_order_redelivery_entity_1.SalesOrderRedelivery, {
        where: { sales_order_id: (0, typeorm_1.In)(ids), status: 'open' },
        relations: ['lines'],
    });
    return new Map(rows.map((row) => [row.sales_order_id, row]));
}
async function redeliveriesById(manager, ids) {
    const unique = [...new Set(ids.filter((id) => !!id))];
    if (!unique.length)
        return new Map();
    const rows = await manager.find(sales_order_redelivery_entity_1.SalesOrderRedelivery, { where: { id: (0, typeorm_1.In)(unique) }, relations: ['lines'] });
    return new Map(rows.map((row) => [row.id, row]));
}
//# sourceMappingURL=current-delivery.util.js.map