import { PosSalePaymentMethod } from '../../../entities/pos/pos-sale-payment-method.enum';
declare const METHODS: readonly [PosSalePaymentMethod.CASH, PosSalePaymentMethod.TRANSFER, PosSalePaymentMethod.CHECK, PosSalePaymentMethod.CARD];
declare class RemissionSelectionDto {
    customer_id: number;
    order_ids: string[];
}
export declare class InvoiceRemissionsDto extends RemissionSelectionDto {
    uso_cfdi: string;
    metodo_pago: 'PUE' | 'PPD';
    forma_pago?: string;
    regimen_fiscal?: string;
}
export declare class PayRemissionsDto extends RemissionSelectionDto {
    amount?: number;
    payment_method: (typeof METHODS)[number];
    payment_date: string;
    reference_number?: string;
    expected_pending: number;
}
export {};
