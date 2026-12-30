export declare class LedgerEntryFile {
    id: string;
    tenant_id: string;
    entry_id: string;
    source_type: string | null;
    source_id: string | null;
    file_name: string;
    s3_key: string;
    mime_type: string;
    file_size: number;
    uploaded_by: string | null;
    created_at: Date;
}
