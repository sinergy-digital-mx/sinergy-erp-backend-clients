export interface FolioDb {
    query(sql: string, params?: unknown[]): Promise<any>;
}
export interface CompanyFolioScope {
    companyId: string;
    code: string;
}
export interface FolioCompany {
    id: string;
    razon_social: string;
    prefix: string | null;
    rfc: string | null;
}
export declare function companyFolioCode(company: FolioCompany, all: FolioCompany[]): string;
export declare function foliosPerCompany(db: FolioDb, tenantId: string): Promise<boolean>;
export declare function folioCompanies(db: FolioDb, tenantId: string): Promise<Array<FolioCompany & {
    code: string;
}>>;
export declare function companyFolioScope(db: FolioDb, tenantId: string, companyId: string | null | undefined): Promise<CompanyFolioScope | null>;
export declare function warehouseFolioScope(db: FolioDb, tenantId: string, warehouseId: string | null | undefined): Promise<CompanyFolioScope | null>;
export type FolioTable = 'inv_s_sales_orders' | 'inv_s_quotations' | 'inv_s_purchase_order_batch' | 'inv_s_inventory_transfers' | 'inv_s_inventory_audits' | 'inv_s_inventory_adjustments' | 'acc_receivable_payments';
export declare function folioPrefix(base: string, scope: CompanyFolioScope | null): string;
export declare function nextFolio(db: FolioDb, table: FolioTable, tenantId: string, base: string, scope: CompanyFolioScope | null, digits?: number): Promise<string>;
