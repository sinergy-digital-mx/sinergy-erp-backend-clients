import { DataSource } from 'typeorm';
import { SalesOrder } from '../../../entities/sales-orders/sales-order.entity';
import { ElectronicInvoiceService } from '../../electronic-invoicing/services/electronic-invoice.service';
import { SelfInvoiceCfdiLine } from '../../self-invoice/utils/self-invoice-cfdi-xml.util';
import { InvoiceRemissionsDto, PayRemissionsDto } from '../dto/remission.dto';
import { PaymentComplementService } from './payment-complement.service';
import { SalesOrderCreationSettingsService } from './sales-order-creation-settings.service';
import { SalesOrderService } from './sales-order.service';
export declare class RemissionService {
    private readonly dataSource;
    private readonly salesOrders;
    private readonly invoices;
    private readonly complements;
    private readonly settings;
    private readonly logger;
    constructor(dataSource: DataSource, salesOrders: SalesOrderService, invoices: ElectronicInvoiceService, complements: PaymentComplementService, settings: SalesOrderCreationSettingsService);
    customers(tenantId: string, search?: string): Promise<{
        customers: {
            customer_id: number;
            customer_name: string;
            rfc: any;
            orders_count: number;
            to_invoice: number;
            pending: number;
        }[];
    }>;
    orders(tenantId: string, customerId: number): Promise<{
        customer: {
            id: number;
            name: string;
            razon_social: string;
            rfc: string;
            postal_code: string | null;
            regimen: string | null;
        };
        orders: {
            id: string;
            folio: string;
            created_at: Date;
            general_status: string;
            fiscal_configuration_id: string;
            issuer: string;
            currency: string;
            products: number;
            total: number;
            paid: number;
            pending: number;
            to_weigh: boolean;
            invoice: {
                id: string;
                folio: string;
                ppd: boolean;
            } | null;
        }[];
    }>;
    invoice(tenantId: string, userId: string, dto: InvoiceRemissionsDto): Promise<{
        id: string;
        sales_order_id: string;
        folio: string;
        uuid: string | null;
        total: number;
        orders: string[];
    }>;
    pay(tenantId: string, userId: string, dto: PayRemissionsDto): Promise<{
        amount: number;
        orders: {
            folio: string;
            amount: number;
        }[];
        failure: string | null;
        complement: {
            stamped: boolean;
            message: string | null;
        };
    }>;
    private stampComplement;
    private selected;
    private states;
    private isPpd;
    private customer;
    private assertEnabled;
    private exclusive;
}
export declare function remissionLines(order: SalesOrder, ivaOn: boolean, iepsOn: boolean): SelfInvoiceCfdiLine[];
