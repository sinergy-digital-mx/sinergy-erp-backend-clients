export declare const BANK_COVER_SCHEMA: Record<string, unknown>;
export declare const BANK_COVER_INSTRUCTIONS: string;
export interface BankCoverRaw {
    is_bank_document?: boolean;
    bank_name?: string | null;
    holder?: string | null;
    account_number?: string | null;
    clabe?: string | null;
    currency?: string | null;
    rfc?: string | null;
}
export interface BankCoverReading {
    bank_name: string | null;
    bank_account_holder: string | null;
    bank_account_number: string | null;
    bank_clabe: string | null;
    bank_currency: string | null;
    rfc: string | null;
    warnings: string[];
}
export declare function isValidClabe(clabe: string): boolean;
export declare function normalizeBankCover(raw: BankCoverRaw): BankCoverReading;
