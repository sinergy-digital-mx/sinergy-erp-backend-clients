import type { LedgerAccountType, LedgerNature, StatementSection } from '../../entities/general-ledger/ledger-account.entity';
import type { LedgerEntryType } from '../../entities/general-ledger/ledger-entry.entity';
export type LedgerRuleKey = 'sales' | 'credit_notes' | 'cost_of_sales' | 'purchases' | 'collections' | 'vendor_payments' | 'cash_outflows';
export type LedgerSourceType = 'sales_order' | 'credit_note' | 'order_cost' | 'purchase_order' | 'order_payment' | 'advance' | 'vendor_payment' | 'cash_outflow';
export type LedgerGrouping = 'document' | 'day' | 'week' | 'month' | 'due_date' | 'payment';
export interface LedgerRule {
    key: LedgerRuleKey;
    enabled: boolean;
    entry_type: LedgerEntryType;
    grouping: LedgerGrouping;
    detail: 'document' | 'summary';
    concept: string;
}
export declare const LEDGER_CONCEPTS: readonly ["cash", "bank_transfer", "bank_card", "bank_check", "customers", "customer_advances", "sales_16", "sales_8", "sales_0", "sales_returns", "output_vat_pending", "output_vat_collected", "output_ieps_pending", "output_ieps_collected", "vendors", "purchases_16", "purchases_8", "purchases_0", "import_costs", "import_payables", "input_vat_pending", "input_vat_paid", "input_ieps_pending", "input_ieps_paid", "inventory", "cost_of_sales", "cash_expense", "cash_voucher", "exchange_gain", "exchange_loss", "rounding"];
export type LedgerConcept = (typeof LEDGER_CONCEPTS)[number];
export declare const RULE_GROUPINGS: Record<LedgerRuleKey, LedgerGrouping[]>;
export declare const DEFAULT_RULES: LedgerRule[];
export interface BaseAccount {
    code: string;
    name: string;
    type: LedgerAccountType;
    nature: LedgerNature;
    sat: string;
    section?: StatementSection;
    concepts?: LedgerConcept[];
}
export declare const BASE_CHART: BaseAccount[];
export declare const ENTRY_TYPE_LABELS: Record<LedgerEntryType, string>;
