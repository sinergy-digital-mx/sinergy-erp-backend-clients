import { DataSource } from 'typeorm';
import { S3Service } from '../../../common/services/s3.service';
import type { AgentCaller, AgentHistoryItem } from '../../ai/agent.types';
import { AgentLoopService } from '../../ai/services/agent-loop.service';
import { AiClientService } from '../../ai/services/ai-client.service';
import { PriceListDocument, PriceListLayout } from '../utils/price-list-layout.util';
import { PriceListExportService, PriceListFile } from './price-list-export.service';
export interface PriceListFormatView {
    customer_id: string | null;
    customer_name: string | null;
    layout: PriceListLayout;
    instructions: string | null;
    sample_name: string | null;
    updated_at: Date;
    updated_by_name: string | null;
}
export declare class PriceListFormatService {
    private readonly dataSource;
    private readonly exporter;
    private readonly ai;
    private readonly loop;
    private readonly s3;
    private readonly logger;
    constructor(dataSource: DataSource, exporter: PriceListExportService, ai: AiClientService, loop: AgentLoopService, s3: S3Service);
    list(tenantId: string, listId: string): Promise<PriceListFormatView[]>;
    resolver(tenantId: string, listId: string): Promise<(customerId?: string | null) => {
        layout: PriceListLayout | null;
        own: boolean;
    }>;
    turn(caller: AgentCaller, listId: string, input: {
        message: string;
        history: AgentHistoryItem[];
        layout: unknown;
        customerId: string | null;
        files: Express.Multer.File[];
    }): Promise<{
        reply: string;
        layout: PriceListLayout;
        preview: PriceListDocument;
    }>;
    preview(tenantId: string, listId: string, layout: unknown, customerId: string | null): Promise<{
        layout: PriceListLayout;
        preview: PriceListDocument;
    }>;
    render(tenantId: string, listId: string, layout: unknown, format: 'pdf' | 'xlsx', customerId: string | null): Promise<PriceListFile>;
    save(caller: AgentCaller, listId: string, input: {
        layout: unknown;
        instructions: string;
        customerId: string | null;
        sample: Express.Multer.File | null;
    }): Promise<PriceListFormatView[]>;
    remove(tenantId: string, listId: string, customerId: string | null): Promise<PriceListFormatView[]>;
    customerName(tenantId: string, customerId: string | null | undefined): Promise<string>;
    private rows;
    private savedSample;
    private dropSample;
    private turnText;
}
