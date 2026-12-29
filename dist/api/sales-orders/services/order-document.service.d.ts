import { DataSource } from 'typeorm';
import { Customer } from '../../../entities/customers/customer.entity';
import { ElectronicInvoice } from '../../../entities/electronic-invoicing/electronic-invoice.entity';
import { OrderDocumentKind } from '../../../entities/sales-orders/order-document.entity';
import { SalesOrder } from '../../../entities/sales-orders/sales-order.entity';
import { BillingTerms } from '../../delivery-billing/utils/order-documents.util';
import { ControlDeskSettingsService } from '../../realtime/control-desk-settings.service';
export interface StampNumberedInput {
    orders: SalesOrder[];
    customer: Customer | null;
    xml: string;
    series: string | null | undefined;
    folio: string;
    terms?: BillingTerms;
    collectsCash?: boolean;
}
export type DocumentSeries = Record<OrderDocumentKind, number> & {
    companies?: Array<Record<OrderDocumentKind, number> & {
        id: string;
        name: string;
    }>;
};
export interface StampNumbered {
    xml: string;
    series: string | undefined;
    folio: string;
}
export declare class OrderDocumentService {
    private readonly dataSource;
    private readonly settings;
    private readonly logger;
    constructor(dataSource: DataSource, settings: ControlDeskSettingsService);
    stampNumbered(tenantId: string, userId: string | null, input: StampNumberedInput, stamp: (data: StampNumbered) => Promise<ElectronicInvoice>): Promise<ElectronicInvoice>;
    create(tenantId: string, userId: string, orderId: string, kind: 'RE' | 'N', collectsCash: boolean, redeliveryId?: string | null): Promise<{
        folio: string;
    }>;
    createForRedelivery(tenantId: string, userId: string, orderId: string, redeliveryId: string): Promise<void>;
    usesFolios(tenantId: string): Promise<boolean>;
    numberRemissions(tenantId: string, orderIds: string[]): Promise<number>;
    series(tenantId: string): Promise<DocumentSeries>;
    private seriesOf;
    setNext(tenantId: string, kind: OrderDocumentKind, nextNumber: number, companyId?: string): Promise<void>;
    private numbered;
    private companyOf;
    private next;
    private lastUsed;
    private saveNext;
    private exclusive;
}
