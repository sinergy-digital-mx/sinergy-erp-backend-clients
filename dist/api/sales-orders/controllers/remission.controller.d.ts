import { InvoiceRemissionsDto, PayRemissionsDto } from '../dto/remission.dto';
import { RemissionService } from '../services/remission.service';
export declare class RemissionController {
    private readonly remissions;
    constructor(remissions: RemissionService);
    customers(req: any, search?: string): Promise<{
        customers: {
            customer_id: number;
            customer_name: string;
            rfc: any;
            orders_count: number;
            to_invoice: number;
            pending: number;
        }[];
    }>;
    orders(customerId: number, req: any): Promise<{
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
    invoice(dto: InvoiceRemissionsDto, req: any): Promise<{
        id: string;
        sales_order_id: string;
        folio: string;
        uuid: string | null;
        total: number;
        orders: string[];
    }>;
    pay(dto: PayRemissionsDto, req: any): Promise<{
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
}
