export interface ReceiptWhatsappCustomerPhones {
    phone?: string | null;
    phone_code?: string | null;
    additional_phone?: string | null;
    additional_phone_code?: string | null;
}
export interface ReceiptWhatsappCaptionInput {
    kind: 'payment' | 'downpayment' | 'hoa';
    payment_number?: string | number | null;
    contract_number?: string | null;
    amount_paid?: string | null;
}
export declare function customerWhatsappPhone(customer?: ReceiptWhatsappCustomerPhones | null): string;
export declare function resolveReceiptWhatsappPhone(input: string | null | undefined, customer?: ReceiptWhatsappCustomerPhones | null, defaultCountryCode?: string): {
    phone: string;
} | {
    error: string;
};
export declare function buildReceiptWhatsappCaption(input: ReceiptWhatsappCaptionInput): string;
