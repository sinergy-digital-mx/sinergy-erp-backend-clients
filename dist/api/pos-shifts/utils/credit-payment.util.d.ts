export declare function creditPaymentFolio(number: number, series?: string | null): string;
export declare function orderPaymentRate(order: {
    currency?: string | null;
    exchange_rate?: number | string | null;
}, dailyRate: number | null): number | null;
export declare function pendingInUsd(pendingMxn: number, rate: number): number;
export interface UsdDebtRates {
    invoice: number;
    today: number;
}
export declare function pendingToday(pendingMxn: number, rates: UsdDebtRates): number;
export declare function appliedAtTodayRate(amount: number, pendingMxn: number, rates: UsdDebtRates): number | null;
export declare function appliedMxn(amount: number, currency: 'MXN' | 'USD', pendingMxn: number, rate: number | null): number | null;
export declare function appliedToBalance(amount: number, currency: 'MXN' | 'USD', pendingMxn: number, usdDebt: UsdDebtRates | null, rate: number | null): number | null;
export interface RatedInvoice {
    tipo_comprobante: string | null;
    invoice_role: string | null;
    stamp_status: string;
    sat_status: string | null;
    currency: string | null;
    rate_attribute: string | null;
}
export interface RatedOrder {
    currency?: string | null;
    exchange_rate?: number | string | null;
}
export declare function usdDebtRate(invoices: RatedInvoice[], order: RatedOrder): number | null;
export declare function usdDebtRates(invoices: RatedInvoice[], order: RatedOrder, dailyRate: number | null): UsdDebtRates | null;
export interface CreditPaymentTicket {
    folio: string;
    created_at: Date | string;
    customer_name: string;
    cashier_name: string;
    branch_name: string;
    method_label: string;
    reference: string | null;
    currency: 'MXN' | 'USD';
    amount: number;
    exchange_rate: number | null;
    amount_mxn: number;
    lines: Array<{
        folio: string;
        invoice: string | null;
        amount_mxn: number;
        balance_mxn: number;
        balance_usd?: number | null;
    }>;
    customer_balance_mxn: number | null;
    complements: Array<{
        folio: string;
        uuid: string;
    }>;
    complement_pending: boolean;
}
export declare function buildCreditPaymentTicketLines(ticket: CreditPaymentTicket): string[];
export declare function creditDueDate(createdAt: Date | string, days: number | null): string | null;
export interface CreditLimitRow {
    credit_enabled: number | boolean;
    credit_amount: number | string | null;
    credit_currency: string | null;
    credit_days: number | null;
}
export declare function creditSummary(row: CreditLimitRow | undefined, used: number, overdue: number, dailyRate: number | null): {
    limit: number | null;
    currency: string;
    limit_mxn: number | null;
    days: number | null;
    used_mxn: number;
    available_mxn: number | null;
    overdue_mxn: number;
};
