export declare function usdRateOf(value: number | string | null | undefined): number | null;
export declare function resolvePaidInInvoice(input: {
    amount: number;
    amountMxn: number;
    paymentCurrency: 'MXN' | 'USD';
    invoiceCurrency: 'MXN' | 'USD';
    invoiceExchangeRate: number | null;
    invoiceBalance: number;
    settles: boolean;
}): number;
