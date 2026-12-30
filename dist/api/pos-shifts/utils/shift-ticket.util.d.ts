type Numeric = number | string | null | undefined;
export interface ShiftTicketEntry {
    kind: string;
    at: Date | string;
    folio: string | null;
    total_mxn: number;
    cash_mxn: number;
    cash_usd: number;
    method_label: string | null;
}
interface ShiftTicketOutflow {
    currency: string;
    amount: number;
    reason_label: string;
    comment: string | null;
}
interface ShiftTicketDenomination {
    currency: string;
    denomination: number;
    bill_count: number;
    amount: number;
}
interface ShiftTicketCancellation {
    at: Date | string;
    folio: string | null;
    amount_mxn: number;
    resolved_by_name: string | null;
}
interface TicketUser {
    first_name?: string | null;
    last_name?: string | null;
}
export interface ShiftTicketPartial {
    partial_number: number;
    created_at: Date | string;
    total_mxn: number;
    total_usd: number;
    usd_exchange_rate: number | null;
    total_in_mxn: number | null;
    notes?: string | null;
    performed_by_user?: TicketUser | null;
    denominations?: ShiftTicketDenomination[];
}
export interface ShiftTicketDetail {
    shift_date: string | null;
    status: string;
    created_at: Date | string;
    closed_at: Date | string | null;
    usd_exchange_rate: number | null;
    terminal_user?: TicketUser | null;
    billing_branch?: {
        display_name?: string | null;
    } | null;
    opening_fund: {
        mxn: number;
        usd: number;
    };
    cash_balance: {
        collected_mxn: number;
        collected_usd: number;
        removed_mxn: number;
        removed_usd: number;
        outflow_mxn: number;
        outflow_usd: number;
        mxn: number;
        usd: number;
        total_in_mxn: number;
    };
    closing_summary: {
        delivered_mxn: number;
        delivered_usd: number;
        delivered_in_mxn: number;
    } | null;
    cash_drawer: {
        collected_transfer_mxn: Numeric;
        collected_card_mxn: Numeric;
        collected_check_mxn: Numeric;
        collected_check_usd: Numeric;
        collected_credit_mxn: Numeric;
        cash_difference_mxn: Numeric;
        cash_difference_usd: Numeric;
        expected_cash_mxn: Numeric;
        expected_cash_usd: Numeric;
        closing_denominations?: ShiftTicketDenomination[] | null;
    };
    partial_shifts: ShiftTicketPartial[];
    segments: Array<{
        partial_number: number | null;
        entries: ShiftTicketEntry[];
        outflows: ShiftTicketOutflow[];
    }>;
    outflows: ShiftTicketOutflow[];
    cancellations?: ShiftTicketCancellation[];
    abonos: ShiftTicketEntry[];
    abonos_totals: {
        total_mxn: number;
        cash_mxn?: number;
        cash_usd?: number;
    };
}
export declare function shiftDifferenceLabel(mxn: Numeric, dollars: Numeric, rate: number | null): string;
export declare function buildDailyShiftTicketLines(detail: ShiftTicketDetail): string[];
export declare function buildPartialShiftTicketLines(detail: ShiftTicketDetail, partialNumber: number): string[] | null;
export {};
