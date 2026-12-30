import { Vendor } from '../../../entities/vendor/vendor.entity';
export type VendorMatchReason = 'rfc' | 'tax_id' | 'name' | 'company' | 'bank';
export interface VendorSimilarMatch {
    id: string;
    name: string;
    company_name: string | null;
    rfc: string | null;
    tax_id: string | null;
    match_reasons: VendorMatchReason[];
    score: number;
}
export declare function computeVendorCompleteness(vendor: Partial<Vendor>): number;
export declare function normalizeVendorName(value?: string | null): string | null;
export declare function normalizeFiscalId(value?: string | null): string | null;
export declare function normalizeBankId(value?: string | null): string | null;
export declare function vendorCompanyName(vendor?: {
    company_name?: string | null;
    name?: string | null;
} | null): string;
interface VendorMatchKeys {
    rfc: string | null;
    tax_id: string | null;
    company: string | null;
    banks: string[];
}
export interface IndexedVendor extends VendorMatchKeys {
    vendor: Partial<Vendor> & {
        id: string;
    };
}
export declare function indexVendors(catalog: Array<Partial<Vendor> & {
    id: string;
}>): IndexedVendor[];
export declare function findSimilarVendors(vendor: Partial<Vendor> & {
    id?: string;
}, catalog: Array<Partial<Vendor> & {
    id: string;
}>, limit?: number): VendorSimilarMatch[];
export declare function findSimilarInIndex(vendor: Partial<Vendor> & {
    id?: string;
}, index: IndexedVendor[], limit?: number): VendorSimilarMatch[];
export declare function pickBestSimilarVendor<T extends {
    id: string;
}>(matches: VendorSimilarMatch[], catalog: T[], purchaseCounts: Map<string, number>, completeness: Map<string, number>): T | null;
export {};
