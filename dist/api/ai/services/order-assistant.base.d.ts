import { DataSource } from 'typeorm';
import { AiClientService, AiContentBlock } from './ai-client.service';
export declare const MAX_OPTIONS = 5;
export declare const MAX_LINES = 120;
export interface AssistantHistoryItem {
    role: 'user' | 'assistant';
    text: string;
}
export interface AssistantDraftLine {
    ref: string;
    code?: string | null;
    quantity: number | null;
    unit: string | null;
    note?: string | null;
    product_id?: string | null;
}
export interface AssistantProduct {
    id: string;
    name: string;
    sku: string | null;
    score?: number;
    stock?: number;
    stock_uom?: string | null;
}
export interface AssistantLine {
    ref: string;
    quantity: number | null;
    unit: string | null;
    note: string | null;
    status: 'found' | 'ambiguous' | 'not_found';
    source: 'user' | 'learned' | 'catalog' | 'ai' | null;
    product: AssistantProduct | null;
    options: AssistantProduct[];
}
export interface ProductRow {
    id: string;
    name: string;
    sku: string | null;
    external_sku: string | null;
}
export interface RawOrderLine {
    ref: string;
    quantity: number | null;
    unit: string | null;
    note: string | null;
    code?: string | null;
    search?: string | null;
}
export interface ResolveLinesOptions {
    aliasScopes: string[];
    resolveSystem: string;
    preferred?: ProductRow[];
    strictMeasures?: boolean;
    maxOptions?: number;
}
export declare function aliasKey(line: {
    ref: string;
    code?: string | null;
}): string;
export declare abstract class OrderAssistantBase {
    protected readonly ai: AiClientService;
    protected readonly dataSource: DataSource;
    constructor(ai: AiClientService, dataSource: DataSource);
    protected saveAliases(tenantId: string, scope: string, items: {
        ref: string;
        code?: string | null;
        product_id: string;
    }[]): Promise<{
        saved: number;
    }>;
    searchProducts(tenantId: string, search: string, branchId?: string | null): Promise<AssistantProduct[]>;
    protected attachStock(tenantId: string, branchId: string | null, products: AssistantProduct[]): Promise<void>;
    protected resolveLines(tenantId: string, rawLines: RawOrderLine[], previous: AssistantDraftLine[], options: ResolveLinesOptions): Promise<AssistantLine[]>;
    private findCandidates;
    private breakTies;
    protected findProductRows(tenantId: string, ref: string, limit: number): Promise<ProductRow[]>;
    protected loadProducts(tenantId: string, ids: string[]): Promise<Map<string, AssistantProduct>>;
    private loadAliases;
    protected readAttachments(files: Express.Multer.File[]): AiContentBlock[];
    private sheetToText;
}
