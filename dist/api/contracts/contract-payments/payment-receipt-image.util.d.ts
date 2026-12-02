export interface ReceiptImageInput {
    kind: 'payment' | 'downpayment' | 'hoa';
    organizationName: string;
    organizationRfc?: string | null;
    logoData?: string | null;
    customerName: string;
    amountPaid: string;
    concept: string;
    contractNumber: string;
    lot?: string | null;
    paymentDate: string;
    paymentMethod?: string | null;
    pendingAmount?: string | null;
}
export declare function buildPaymentReceiptSvg(input: ReceiptImageInput): string;
export declare function renderPaymentReceiptImage(input: ReceiptImageInput): Buffer | null;
