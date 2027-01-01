import { DataSource } from 'typeorm';
import { AiClientService } from './ai-client.service';
import { AssistantDraftLine, AssistantHistoryItem, AssistantLine, OrderAssistantBase } from './order-assistant.base';
export interface AssistantTurnInput {
    message: string;
    history: AssistantHistoryItem[];
    lines: AssistantDraftLine[];
    customer_id: string | null;
    billing_branch_id?: string | null;
    notes?: string | null;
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
export declare class SalesOrderAssistantService extends OrderAssistantBase {
    constructor(ai: AiClientService, dataSource: DataSource);
    turn(tenantId: string, input: AssistantTurnInput, files?: Express.Multer.File[]): Promise<AssistantTurnResult>;
    learn(tenantId: string, customerId: string | null, items: {
        ref: string;
        product_id: string;
    }[]): Promise<{
        saved: number;
    }>;
    customerUnits(tenantId: string, customerId: string, productIds: string[]): Promise<AssistantProductUnit[]>;
    private loadCustomer;
    private resolveCustomer;
    private turnText;
}
export declare function normalizeDeliveryTime(value: unknown): string | null;
