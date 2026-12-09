import { MonthlyIncomeAnalysis, MonthlyIncomeContractRow, MonthlyIncomePaymentInput } from './contract-monthly-income.util';
export interface HoaMonthlyQuotaInput extends MonthlyIncomePaymentInput {
    property_name?: string | null;
}
export interface HoaMonthlyReceiptInput {
    currency?: string | null;
    due_date: string;
    amount_paid: number;
}
export interface HoaMonthlyContractRow extends MonthlyIncomeContractRow {
    property_name: string;
}
export interface HoaMonthlyReceivedSummary {
    currency: string;
    total: number;
    quotas: number;
    for_month: number;
    for_prior: number;
    for_future: number;
}
export interface HoaMonthlyAnalysis extends Omit<MonthlyIncomeAnalysis, 'contracts' | 'unscheduled'> {
    contracts: HoaMonthlyContractRow[];
    received: HoaMonthlyReceivedSummary[];
}
export declare function buildHoaMonthlyAnalysis(input: {
    year: number;
    month: number;
    quotas: HoaMonthlyQuotaInput[];
    receipts: HoaMonthlyReceiptInput[];
}): HoaMonthlyAnalysis;
