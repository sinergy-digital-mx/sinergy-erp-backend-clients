import { EntityManager, In } from 'typeorm';
import { ElectronicInvoiceOrder } from '../../../entities/electronic-invoicing/electronic-invoice-order.entity';

export interface GroupedInvoiceLink {
  electronic_invoice_id: string;
  sales_order_id: string;
}

/** Facturas que cubren cada orden junto con otras. */
export async function loadGroupedInvoiceLinks(
  manager: EntityManager,
  tenantId: string,
  salesOrderIds: string[],
): Promise<GroupedInvoiceLink[]> {
  if (!salesOrderIds.length) return [];
  return manager.getRepository(ElectronicInvoiceOrder).find({
    where: { tenant_id: tenantId, sales_order_id: In(salesOrderIds) },
    select: { id: true, electronic_invoice_id: true, sales_order_id: true },
  });
}

/** Repite la factura agrupada en cada una de sus órdenes, como si fuera de esa orden. */
export function spreadGroupedInvoices<T extends { id: string; source_id: string }>(
  invoices: T[],
  links: GroupedInvoiceLink[],
  salesOrderIds: string[],
): T[] {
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

/** Órdenes de una factura agrupada; vacío si la factura es de una sola. */
export function groupedOrderIds(invoice: { metadata?: Record<string, any> | null }): string[] {
  const ids = invoice.metadata?.grouped_order_ids;
  return Array.isArray(ids) ? ids : [];
}
