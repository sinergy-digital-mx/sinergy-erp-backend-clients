import { DataSource } from 'typeorm';
import { AverageCostReportService } from '../../accounting/services/average-cost-report.service';
import type { LedgerRuleKey } from '../general-ledger.constants';
import { SourceDocument } from '../utils/ledger-postings.util';
export interface SourceScope {
    tenantId: string;
    fiscalId: string;
    from: string;
    to: string;
    costMethod: 'purchases' | 'inventory';
}
export interface SourceIssue {
    rule: LedgerRuleKey;
    folio: string;
    date: string;
    reason: string;
}
export interface SourceResult {
    documents: SourceDocument[];
    issues: SourceIssue[];
}
export declare class LedgerSourceService {
    private readonly dataSource;
    private readonly costReport;
    constructor(dataSource: DataSource, costReport: AverageCostReportService);
    load(rule: LedgerRuleKey, scope: SourceScope): Promise<SourceResult>;
    private sales;
    private costOfSales;
    private creditNotes;
    private purchases;
    private collections;
    private advances;
    private vendorPayments;
    private cashOutflows;
    private countedSales;
    private purchaseAmounts;
    private rateFor;
    private customer;
    private vendor;
    private invoices;
    private purchaseBases;
    private rateBases;
    private exchangeRates;
    private query;
}
export declare const VENDOR_COLUMNS = "COALESCE(NULLIF(v.razon_social, ''), NULLIF(v.legal_name, ''), NULLIF(v.company_name, ''), v.name) AS vendor_name, COALESCE(NULLIF(v.rfc, ''), v.tax_id) AS vendor_rfc, v.vendor_type";
