import type { PriceListExportData } from '../services/price-list-export.service';
export declare const COLUMN_FIELDS: readonly ["number", "category", "code", "name", "uom", "price", "price_with_taxes", "text"];
export type LayoutField = (typeof COLUMN_FIELDS)[number];
export interface LayoutColumn {
    field: LayoutField;
    title: string;
    width: number;
    align: 'left' | 'center' | 'right';
    bold: boolean;
    unit: string;
    decimals: number;
    text: string;
}
export interface LayoutItem {
    code: string;
    name: string;
    group: string;
}
export interface PriceListLayout {
    file: 'pdf' | 'xlsx' | 'both';
    orientation: 'portrait' | 'landscape';
    title: string;
    header_lines: string[];
    show_logo: boolean;
    columns: LayoutColumn[];
    tables_per_row: 1 | 2;
    group_by_category: boolean;
    sort: 'category' | 'name' | 'code' | 'custom';
    one_row_per_product: boolean;
    currency_symbol: boolean;
    products: 'all' | 'listed';
    items: LayoutItem[];
    style: {
        header_fill: string;
        header_text: string;
        group_fill: string;
        group_text: string;
        borders: 'none' | 'horizontal' | 'all';
        zebra: boolean;
        font_size: number;
    };
    notes: string[];
}
export interface DocumentCell {
    text: string;
    value: number | null;
}
export interface PriceListDocument {
    orientation: PriceListLayout['orientation'];
    title: string;
    header_lines: string[];
    show_logo: boolean;
    columns: Array<Pick<LayoutColumn, 'title' | 'width' | 'align' | 'bold'> & {
        number_format: string | null;
    }>;
    tables_per_row: 1 | 2;
    groups: Array<{
        title: string | null;
        rows: DocumentCell[][];
    }>;
    notes: string[];
    style: PriceListLayout['style'];
    product_count: number;
    omitted_count: number;
}
export declare const DEFAULT_LAYOUT: PriceListLayout;
export declare function normalizeLayout(raw: unknown): PriceListLayout;
export declare function buildDocument(layout: PriceListLayout, data: PriceListExportData, context: {
    validity: string;
    today: string;
    customer: string;
}): PriceListDocument;
export declare function pairRows<T>(rows: T[]): Array<[T, T | null]>;
