"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadGroupedInvoiceLinks = loadGroupedInvoiceLinks;
exports.spreadGroupedInvoices = spreadGroupedInvoices;
exports.groupedOrderIds = groupedOrderIds;
const typeorm_1 = require("typeorm");
const electronic_invoice_order_entity_1 = require("../../../entities/electronic-invoicing/electronic-invoice-order.entity");
async function loadGroupedInvoiceLinks(manager, tenantId, salesOrderIds) {
    if (!salesOrderIds.length)
        return [];
    return manager.getRepository(electronic_invoice_order_entity_1.ElectronicInvoiceOrder).find({
        where: { tenant_id: tenantId, sales_order_id: (0, typeorm_1.In)(salesOrderIds) },
        select: { id: true, electronic_invoice_id: true, sales_order_id: true },
    });
}
function spreadGroupedInvoices(invoices, links, salesOrderIds) {
    const wanted = new Set(salesOrderIds);
    const byId = new Map(invoices.map((invoice) => [invoice.id, invoice]));
    const rows = invoices.filter((invoice) => wanted.has(invoice.source_id));
    for (const link of links) {
        const invoice = byId.get(link.electronic_invoice_id);
        if (invoice && invoice.source_id !== link.sales_order_id && wanted.has(link.sales_order_id)) {
            rows.push({ ...invoice, source_id: link.sales_order_id });
        }
    }
    return rows;
}
function groupedOrderIds(invoice) {
    const ids = invoice.metadata?.grouped_order_ids;
    return Array.isArray(ids) ? ids : [];
}
//# sourceMappingURL=grouped-invoice.util.js.map