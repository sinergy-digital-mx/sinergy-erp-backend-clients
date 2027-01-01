export interface VendorNames {
    name?: string | null;
    company_name?: string | null;
    legal_name?: string | null;
    razon_social?: string | null;
    rfc?: string | null;
    tax_id?: string | null;
}
export declare function vendorCoreName(value: string | null | undefined): string;
export declare function vendorScore(hint: string, vendor: VendorNames): number;
export type VendorMatch<T> = {
    status: 'found' | 'ambiguous' | 'not_found';
    selected: T | null;
    options: T[];
};
export declare function matchVendor<T extends VendorNames>(hint: string, rfc: string | null, vendors: T[], max?: number): VendorMatch<T>;
