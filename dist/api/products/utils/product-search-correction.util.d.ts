export type ProductVocabulary = Map<string, number>;
type RunQuery = (sql: string, params: unknown[]) => Promise<Array<{
    name: string;
}>>;
export declare function buildProductVocabulary(names: string[]): ProductVocabulary;
export declare function loadProductVocabulary(query: RunQuery, tenantId: string): Promise<ProductVocabulary>;
export declare function correctProductSearch(search: string, vocabulary: ProductVocabulary): string | null;
export declare function findCorrectedProductSearch(query: RunQuery, tenantId: string, search: string | null | undefined): Promise<string | null>;
export {};
