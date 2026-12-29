import { PosSalePaymentMethod } from './pos-sale-payment-method.enum';
export type PosCreditComplementStatus = 'none' | 'pending' | 'stamping' | 'stamped' | 'failed';
export declare class PosCreditPayment {
    id: string;
    tenant_id: string;
    number: number;
    series: string;
    request_id: string;
    customer_id: number;
    fiscal_configuration_id: string;
    billing_branch_id: string;
    pos_daily_shift_id: string;
    payment_method: PosSalePaymentMethod;
    currency: 'MXN' | 'USD';
    amount: number;
    exchange_rate: number | null;
    amount_mxn: number;
    reference_number: string | null;
    complement_status: PosCreditComplementStatus;
    complement_error: string | null;
    created_by: string;
    created_at: Date;
    updated_at: Date;
}
