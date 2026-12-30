export interface CustomerNameFields {
    name?: string | null;
    lastname?: string | null;
    company_name?: string | null;
    fiscal_razon_social?: string | null;
}
export declare function closestPartSimilarity(query: string, text: string): number;
export declare function nameSimilarity(query: string, name: string): number;
export declare function similarCustomers<T extends CustomerNameFields>(query: string, rows: T[], limit?: number): T[];
