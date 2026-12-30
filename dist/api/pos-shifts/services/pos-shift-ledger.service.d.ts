import { DataSource, Repository } from 'typeorm';
import { PosCashOutflow } from '../../../entities/pos/pos-cash-outflow.entity';
export type PosCashMovementKind = 'opening' | 'sale' | 'abono' | 'advance' | 'outflow' | 'partial' | 'closing' | 'cancellation';
export interface PosCashMovement {
    kind: PosCashMovementKind;
    at: Date;
    title: string;
    detail: string | null;
    folio: string | null;
    sales_order_id: string | null;
    customer_name: string | null;
    cash_mxn: number;
    cash_usd: number;
    other_mxn: number;
    method_label: string | null;
    partial_number: number | null;
}
export interface PosLedgerEntry {
    kind: 'sale' | 'abono' | 'advance';
    at: Date;
    folio: string | null;
    sales_order_id: string | null;
    customer_name: string | null;
    total_mxn: number;
    cash_mxn: number;
    cash_usd: number;
    other_mxn: number;
    method_label: string | null;
}
export interface PosLedgerOutflow {
    id: string;
    at: Date;
    currency: 'MXN' | 'USD';
    amount: number;
    reason: 'expense' | 'voucher';
    reason_label: string;
    comment: string | null;
    created_by: string;
    partial_number: number | null;
}
export interface PosLedgerSegment {
    partial_number: number | null;
    entries: PosLedgerEntry[];
    outflows: PosLedgerOutflow[];
    cash_in_mxn: number;
    cash_in_usd: number;
}
export interface PosLedgerCancellation {
    at: Date;
    folio: string | null;
    sales_order_id: string | null;
    amount_mxn: number;
    reason: string | null;
    requested_by_name: string | null;
    resolved_by_name: string | null;
}
export interface PosShiftLedger {
    movements: PosCashMovement[];
    segments: PosLedgerSegment[];
    abonos: PosLedgerEntry[];
    outflows: PosLedgerOutflow[];
    cancellations: PosLedgerCancellation[];
    outflow_total_mxn: number;
    outflow_total_usd: number;
}
interface LedgerPartial {
    partial_number: number;
    created_at: Date;
    removed_total_mxn: number;
    removed_total_usd: number;
    notes: string | null;
    performed_by_name: string | null;
}
interface LedgerShift {
    id: string;
    opening_cash_mxn: number;
    opening_cash_usd: number;
    created_at: Date;
    closed_at: Date | null;
    closing_cash_mxn: number | null;
    closing_cash_usd: number | null;
}
export declare class PosShiftLedgerService {
    private readonly dataSource;
    private readonly outflowRepo;
    constructor(dataSource: DataSource, outflowRepo: Repository<PosCashOutflow>);
    outflowTotals(dailyShiftId: string): Promise<{
        mxn: number;
        usd: number;
    }>;
    build(shift: LedgerShift, partials: LedgerPartial[]): Promise<PosShiftLedger>;
    private loadCancellations;
    private loadSales;
    private loadAbonos;
    private loadAdvances;
}
export {};
