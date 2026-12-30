export interface EntryPdfData {
    company: string;
    rfc: string;
    title: string;
    date: string;
    concept: string;
    status: string;
    lines: Array<{
        account_code: string;
        account_name: string;
        reference: string | null;
        debit: number;
        credit: number;
    }>;
    documents: Array<{
        folio: string | null;
        invoice_folio: string | null;
        uuid: string | null;
        rfc: string | null;
        name: string | null;
        total: number;
    }>;
}
export declare function entryPdf(data: EntryPdfData): Promise<Buffer>;
