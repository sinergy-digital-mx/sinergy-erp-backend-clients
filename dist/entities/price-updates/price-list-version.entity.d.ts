export type PriceListVersionStatus = 'draft' | 'published' | 'superseded';
export declare class PriceListVersion {
    id: string;
    tenant_id: string;
    number: number;
    name: string;
    status: PriceListVersionStatus;
    valid_from: string | null;
    valid_from_time: string | null;
    valid_to: string | null;
    scheduled_at: string | null;
    scheduled_by: string | null;
    notes: string | null;
    price_list_ids: string[] | null;
    editable_list_ids: string[] | null;
    base_version_id: string | null;
    created_by: string | null;
    published_by: string | null;
    published_at: Date | null;
    superseded_at: Date | null;
    created_at: Date;
    updated_at: Date;
}
