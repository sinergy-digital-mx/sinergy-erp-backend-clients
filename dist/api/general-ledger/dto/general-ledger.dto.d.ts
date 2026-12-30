import type { StatementSection, LedgerAccountType } from '../../../entities/general-ledger/ledger-account.entity';
import type { LedgerEntryStatus, LedgerEntryType } from '../../../entities/general-ledger/ledger-entry.entity';
import type { LedgerFilingKind } from '../../../entities/general-ledger/ledger-filing.entity';
import { AgentConfirmDto, AgentTurnDto } from '../../ai/dto/agent.dto';
import type { LedgerConcept, LedgerRule, LedgerRuleKey } from '../general-ledger.constants';
export declare class FiscalQueryDto {
    fiscal_configuration_id: string;
}
export declare class PeriodDto extends FiscalQueryDto {
    period: string;
}
export declare class GenerateEntriesDto extends PeriodDto {
    rules?: LedgerRuleKey[];
}
export declare class QueryEntriesDto extends PeriodDto {
    type?: LedgerEntryType;
    status?: LedgerEntryStatus;
    search?: string;
    page?: number;
    limit?: number;
}
export declare class EntryLineDto {
    account_id: string;
    reference?: string | null;
    description?: string | null;
    debit: number;
    credit: number;
    billing_branch_id?: string | null;
}
export declare class SaveEntryDto extends FiscalQueryDto {
    type: LedgerEntryType;
    date: string;
    concept: string;
    lines: EntryLineDto[];
}
export declare class PostEntriesDto extends FiscalQueryDto {
    ids: string[];
}
export declare class AgentEntryDto extends SaveEntryDto {
    entry_id?: string;
}
export declare class AgentEntryIdDto extends FiscalQueryDto {
    entry_id: string;
}
export declare class AgentCancelDto extends AgentEntryIdDto {
    reason: string;
}
export declare class AgentPostDto extends PostEntriesDto {
    ids: string[];
}
export declare class CancelEntryDto {
    reason: string;
}
export declare class SettingsDto extends FiscalQueryDto {
    cost_method?: 'purchases' | 'inventory';
    numbering?: 'month' | 'year';
    customer_accounts?: 'individual' | 'single';
    vendor_accounts?: 'individual' | 'single';
    accounts?: Partial<Record<LedgerConcept, string>>;
    rules?: LedgerRule[];
    auto_generate?: boolean;
}
export declare class RepeatEntryDto {
    repeat: boolean;
}
export declare class TaxProfileDto extends FiscalQueryDto {
    year: number;
    profit_coefficient: number | null;
    tax_losses: number;
    vat_credit: number;
}
export declare class FilingDto extends PeriodDto {
    kind: LedgerFilingKind;
    filed_on: string;
    reference?: string | null;
    amount?: number | null;
}
export declare class RemoveFilingDto extends PeriodDto {
    kind: LedgerFilingKind;
}
export declare class SatFileDto extends PeriodDto {
    kind: 'catalog' | 'trial_balance' | 'diot' | 'entries';
    request_type?: 'AF' | 'FC' | 'DE' | 'CO';
    request_number?: string;
}
export declare class SatConnectionDto extends FiscalQueryDto {
    password: string;
    since: string;
    auto_draft: boolean;
}
export declare class SatConnectionOptionsDto extends FiscalQueryDto {
    auto_draft: boolean;
}
export declare class ReceivedUuidsDto extends FiscalQueryDto {
    uuids: string[];
}
export declare class DismissReceivedDto extends ReceivedUuidsDto {
    dismissed: boolean;
}
export declare class SaveExpensesDto extends FiscalQueryDto {
    items: string;
}
export interface ExpenseChoice {
    uuid: string;
    account_id: string;
    paid_with: 'bank' | 'cash';
    paid_on: string;
    operation: string;
}
export declare class SaveAccountDto extends FiscalQueryDto {
    code: string;
    name: string;
    parent_id?: string | null;
    type: LedgerAccountType;
    nature: 'debit' | 'credit';
    statement_section?: StatementSection | null;
    sat_code?: string | null;
    is_postable: boolean;
    is_active: boolean;
}
export declare class StatementQueryDto extends FiscalQueryDto {
    year: number;
    drafts?: string;
}
export declare class AccountMovementsDto extends StatementQueryDto {
    from_month: number;
    to_month: number;
}
export declare class LedgerAgentTurnDto extends AgentTurnDto {
    fiscal_configuration_id: string;
    period: string;
}
export declare class LedgerAgentConfirmDto extends AgentConfirmDto {
    fiscal_configuration_id: string;
}
export declare class BankPeriodDto extends PeriodDto {
}
export declare class BankLedgerAccountDto extends FiscalQueryDto {
    account_id?: string | null;
}
export declare class BankOptionsDto extends FiscalQueryDto {
    search?: string;
}
export declare class BankLinkDto extends FiscalQueryDto {
    entry_id?: string | null;
}
export declare class BankEntriesDto extends FiscalQueryDto {
    ids: string[];
    account_id: string;
    concept?: string;
}
export declare class PayablesExportDto extends FiscalQueryDto {
    vendor?: string;
}
export declare class RefundZipDto extends PeriodDto {
    ids?: string[];
}
