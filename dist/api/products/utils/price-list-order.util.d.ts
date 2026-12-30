interface OrderedPriceList {
    created_at?: Date | string | null;
    list_number?: number | null;
}
export declare function comparePriceLists(a?: OrderedPriceList | null, b?: OrderedPriceList | null): number;
export {};
