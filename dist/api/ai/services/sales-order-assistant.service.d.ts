import { DataSource } from 'typeorm';
import { AiClientService } from './ai-client.service';
export interface AssistantHistoryItem {
    role: 'user' | 'assistant';
    text: string;
}
export interface AssistantDraftLine {
    ref: string;
    quantity: number | null;
    unit: string | null;
    note?: string | null;
    product_id?: string | null;
}
export interface AssistantTurnInput {
    message: string;
    history: AssistantHistoryItem[];
    lines: AssistantDraftLine[];
    customer_id: string | null;
    billing_branch_id?: string | null;
    notes?: string | null;
}
export interface AssistantProduct {
    id: string;
    name: string;
    sku: string | null;
    score?: number;
    stock?: number;
    stock_uom?: string | null;
}
export interface AssistantProductUnit {
    product_id: string;
    name: string;
    in_list: boolean;
}
export interface AssistantCustomer {
    id: string;
    name: string;
    detail: string | null;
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
export interface AssistantTurnResult {
    reply: string;
    customer: {
        status: 'found' | 'ambiguous' | 'not_found' | 'missing';
        hint: string | null;
        selected: AssistantCustomer | null;
        options: AssistantCustomer[];
    };
    lines: AssistantLine[];
    delivery_date: string | null;
    delivery_time: string | null;
    notes: string | null;
}
export declare class SalesOrderAssistantService {
    private readonly ai;
    private readonly dataSource;
    constructor(ai: AiClientService, dataSource: DataSource);
    turn(tenantId: string, input: AssistantTurnInput, files?: Express.Multer.File[]): Promise<AssistantTurnResult>;
    learn(tenantId: string, customerId: string | null, items: {
        ref: string;
        product_id: string;
    }[]): Promise<{
        saved: number;
    }>;
    searchProducts(tenantId: string, search: string, branchId?: string | null): Promise<AssistantProduct[]>;
    customerUnits(tenantId: string, customerId: string, productIds: string[]): Promise<AssistantProductUnit[]>;
    private attachStock;
    private loadCustomer;
    private resolveCustomer;
    private resolveLines;
    private breakTies;
    private findProductRows;
    private loadProducts;
    private loadAliases;
    private readAttachments;
    private sheetToText;
    private turnText;
}
export declare function normalizeDeliveryTime(value: unknown): string | null;
