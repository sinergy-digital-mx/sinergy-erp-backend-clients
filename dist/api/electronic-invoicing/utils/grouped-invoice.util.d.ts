import { EntityManager } from 'typeorm';
export interface GroupedInvoiceLink {
    electronic_invoice_id: string;
    sales_order_id: string;
}
export declare function loadGroupedInvoiceLinks(manager: EntityManager, tenantId: string, salesOrderIds: string[]): Promise<GroupedInvoiceLink[]>;
export declare function spreadGroupedInvoices<T extends {
    id: string;
    source_id: string;
}>(invoices: T[], links: GroupedInvoiceLink[], salesOrderIds: string[]): T[];
export declare function groupedOrderIds(invoice: {
    metadata?: Record<string, any> | null;
}): string[];
