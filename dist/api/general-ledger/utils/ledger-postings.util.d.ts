import type { LedgerConcept, LedgerRule, LedgerRuleKey, LedgerSourceType } from '../general-ledger.constants';
export interface LedgerParty {
    type: 'customer' | 'vendor';
    id: string;
    name: string;
}
export interface Posting {
    concept: LedgerConcept;
    debit: number;
    credit: number;
}
export interface SourceDocument {
    rule: LedgerRuleKey;
    source_type: LedgerSourceType;
    source_id: string;
    date: string;
    due_date?: string;
    payment_key?: string;
    folio: string;
    invoice_folio?: string | null;
    uuid?: string | null;
    rfc?: string | null;
    name: string;
    party: LedgerParty | null;
    billing_branch_id: string | null;
    total: number;
    postings: Posting[];
}
export interface PlannedEntry {
    key: string;
    rule: LedgerRule;
    date: string;
    concept: string;
    documents: SourceDocument[];
}
export interface PlannedLine {
    concept: LedgerConcept;
    party: LedgerParty | null;
    reference: string | null;
    description: string | null;
    debit: number;
    credit: number;
    billing_branch_id: string | null;
}
export declare const round2: (value: number) => number;
export declare function balance(postings: Posting[]): Posting[];
export interface RateBase {
    rate: number;
    base: number;
}
export declare function splitBase(net: number, rates: RateBase[]): Record<'16' | '8' | '0', number>;
export declare function salePostings(input: {
    total: number;
    vat: number;
    ieps: number;
    rates: RateBase[];
}): Posting[];
export declare function creditNotePostings(input: {
    total: number;
    subtotal: number;
}): Posting[];
export declare const costPostings: (cost: number) => Posting[];
export declare function purchasePostings(input: {
    total: number;
    vat: number;
    ieps: number;
    rates: RateBase[];
    import_costs: number;
    to_inventory: boolean;
}): Posting[];
export interface MethodAmounts {
    cash: number;
    transfer: number;
    card: number;
    check: number;
}
export declare const taxShare: (tax: number, amount: number, total: number) => number;
export declare function collectionPostings(input: {
    amount: number;
    methods: MethodAmounts | null;
    order_total: number;
    vat: number;
    ieps: number;
}): Posting[];
export declare const advancePostings: (amount: number, methods: MethodAmounts) => Posting[];
export declare function vendorPaymentPostings(input: {
    amount: number;
    purchase_rate: number;
    payment_rate: number;
    method: keyof MethodAmounts;
    order_total: number;
    vat: number;
    ieps: number;
}): Posting[];
export declare const outflowPostings: (amount: number, isVoucher: boolean) => Posting[];
export declare function shortDate(date: string): string;
export declare function addDays(date: string, days: number): string;
export declare function planEntries(documents: SourceDocument[], rule: LedgerRule): PlannedEntry[];
export declare function buildLines(entry: PlannedEntry): PlannedLine[];
export declare function totals(lines: Array<{
    debit: number;
    credit: number;
}>): {
    debit: number;
    credit: number;
};
