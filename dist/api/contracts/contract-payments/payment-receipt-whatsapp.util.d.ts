export interface ReceiptWhatsappCustomerPhones {
    phone?: string | null;
    phone_code?: string | null;
    additional_phone?: string | null;
    additional_phone_code?: string | null;
}
export interface ReceiptWhatsappCaptionInput {
    kind: 'payment' | 'downpayment' | 'hoa';
    first_name?: string | null;
    payment_number?: string | number | null;
    contract_number?: string | null;
    lot?: string | null;
    amount_paid?: string | null;
    payment_date?: string | null;
    payment_method?: string | null;
    organization_name?: string | null;
}
export declare function customerWhatsappPhone(customer?: ReceiptWhatsappCustomerPhones | null): string;
export declare function resolveReceiptWhatsappPhone(input: string | null | undefined, customer?: ReceiptWhatsappCustomerPhones | null, defaultCountryCode?: string): {
    phone: string;
} | {
    error: string;
};
export declare function receiptConceptLabel(kind: ReceiptWhatsappCaptionInput['kind'], paymentNumber?: string | number | null): string;
export declare function customerFirstName(name?: string | null): string;
export declare function buildReceiptWhatsappCaption(input: ReceiptWhatsappCaptionInput): string;
