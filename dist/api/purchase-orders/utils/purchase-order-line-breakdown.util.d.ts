export declare function roundPoMoney(value: number): number;
export declare function roundPoUnitCost(value: number): number;
export interface RequestedLineBreakdown {
    line_subtotal: number;
    line_iva: number;
    line_ieps: number;
    line_total: number;
    iva_unit: number;
    ieps_unit: number;
}
export interface ReceivedLineBreakdown {
    received_line_subtotal: number;
    received_line_iva: number;
    received_line_ieps: number;
    received_line_total: number;
}
export declare function computeRequestedLineBreakdown(quantity: number, unitTotal: number, ivaPercentage: number, iepsPercentage: number): RequestedLineBreakdown;
export interface ReceivedTotalsLine {
    quantity: number;
    unit_total: number;
    iva_percentage?: number | null;
    iva_unit?: number | null;
    ieps_percentage?: number | null;
    ieps_unit?: number | null;
}
export declare function computeReceivedTotals(lines: ReceivedTotalsLine[]): {
    subtotal: number;
    iva: number;
    ieps: number;
    total: number;
};
export declare function computeStoredReceivedTotals(lines: Array<{
    received_original_quantity?: number | null;
    received_original_unit_total?: number | null;
    received_original_iva_percentage?: number | null;
    received_original_iva_unit?: number | null;
    received_original_ieps_percentage?: number | null;
    received_original_ieps_unit?: number | null;
}>): ReturnType<typeof computeReceivedTotals>;
export declare function computeReceivedLineBreakdown(quantity: number, unitTotal: number, ivaPercentage: number, iepsPercentage: number): ReceivedLineBreakdown;
