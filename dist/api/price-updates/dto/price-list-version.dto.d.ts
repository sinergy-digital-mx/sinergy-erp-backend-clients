export declare const VERSION_SHEET_FILTERS: readonly ["all", "cost_changed", "cost_up", "cost_down", "price_changed", "no_purchase", "no_price", "cost_pending"];
export type VersionSheetFilter = (typeof VERSION_SHEET_FILTERS)[number];
export declare class QueryPriceListVersionsDto {
    status?: 'draft' | 'published' | 'superseded';
}
export declare class CreatePriceListVersionDto {
    name?: string;
    valid_from?: string;
    valid_from_time?: string | null;
    valid_to?: string;
    editable_list_ids: string[];
    notes?: string;
}
export declare class UpdatePriceListVersionDto {
    name?: string;
    valid_from?: string | null;
    valid_from_time?: string | null;
    valid_to?: string | null;
    notes?: string | null;
}
export declare class AddVersionListDto {
    price_list_id?: string;
    name?: string;
    margin_percent?: number | null;
}
export declare class UpdateVersionListDto {
    name?: string;
    margin_percent?: number | null;
}
export declare class QueryVersionSheetDto {
    page?: number;
    limit?: number;
    search?: string;
    filter?: VersionSheetFilter;
}
export declare class QueryVersionProductsDto {
    search: string;
}
export declare class AddVersionProductDto {
    product_id: string;
}
export declare class VersionPriceDto {
    price_list_id: string;
    product_uom_id: string;
    price: number;
}
export declare class VersionMarginDto {
    price_list_id: string;
    margin_percent: number | null;
}
export declare class UpdateVersionRowDto {
    note?: string | null;
    cost_unit?: string | null;
    cost_divisor?: number;
    source_value?: number;
    margins?: VersionMarginDto[];
    average_cost?: number | null;
    cost_1?: number | null;
    cost_2?: number | null;
    prices?: VersionPriceDto[];
}
export declare class ApplyMarginsDto {
    list_ids?: string[];
    overwrite_manual?: boolean;
}
export declare class PublishPriceListVersionDto {
    valid_from: string;
    valid_from_time?: string | null;
    valid_to?: string | null;
}
export declare class ExportPriceListDto {
    list_id: string;
    format: 'pdf' | 'xlsx';
}
export declare class ExportCurrentListDto {
    format: 'pdf' | 'xlsx';
    customer_id?: string;
}
export declare class QueryFormatDto {
    customer_id?: string;
}
export declare class FormatTurnDto extends QueryFormatDto {
    message?: string;
    history?: string;
    layout?: string;
}
export declare class SaveFormatDto extends QueryFormatDto {
    layout: string;
    instructions?: string;
}
export declare class PreviewFormatDto extends QueryFormatDto {
    layout?: Record<string, unknown>;
}
export declare class RenderFormatDto extends PreviewFormatDto {
    format: 'pdf' | 'xlsx';
}
export declare class QueryRecipientsDto {
    search?: string;
}
export declare class SendRecipientDto {
    customer_id?: string;
    email: string;
}
export declare class SendPriceListDto {
    formats: Array<'pdf' | 'xlsx'>;
    recipients: SendRecipientDto[];
    subject?: string;
    message?: string;
}
