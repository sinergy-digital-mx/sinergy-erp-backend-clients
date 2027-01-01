export type ResetGroup = 'shipments' | 'audits' | 'transfers' | 'sales_orders' | 'purchase_orders' | 'inventory' | 'quotations_and_shifts';
export type ResetStep = {
    group: ResetGroup;
    table: string;
    where: string;
    counted?: boolean;
    skipBackup?: boolean;
};
export declare const TEST_INVOICE_SQL = "(uuid IS NULL OR COALESCE(sat_certificate_number, '') LIKE '3000%' OR COALESCE(sat_certificate_number, '') LIKE '2000%')";
export declare const RESET_STEPS: ResetStep[];
export declare const RESET_DETACH_SQL: string[];
export declare function resetSteps(includeQuotations: boolean): ResetStep[];
