import { PosSalePaymentMethod } from '../../../entities/pos/pos-sale-payment-method.enum';
declare const CREDIT_PAYMENT_METHODS: readonly [PosSalePaymentMethod.CASH, PosSalePaymentMethod.CARD, PosSalePaymentMethod.TRANSFER, PosSalePaymentMethod.CHECK];
export declare class CreditPaymentAllocationDto {
    sales_order_id: string;
    amount: number;
}
export declare class RegisterCreditPaymentDto {
    request_id: string;
    customer_id: number;
    payment_method: (typeof CREDIT_PAYMENT_METHODS)[number];
    currency: 'MXN' | 'USD';
    reference_number?: string;
    allocations: CreditPaymentAllocationDto[];
    exchange_rate?: number;
    billing_branch_id?: string;
    collected_by_user_id?: string;
}
export {};
