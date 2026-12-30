import type Anthropic from '@anthropic-ai/sdk';
import { AiSettingsService } from './ai-settings.service';
export type AiImageMediaType = 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif';
export interface AiImageExtractionRequest {
    imageBase64: string;
    mediaType: AiImageMediaType;
    instructions: string;
    schema: Record<string, unknown>;
}
export type AiContentBlock = {
    type: 'text';
    text: string;
} | {
    type: 'image';
    mediaType: AiImageMediaType;
    data: string;
} | {
    type: 'document';
    data: string;
    title?: string;
};
export interface AiStructuredRequest {
    system?: string;
    content: AiContentBlock[];
    schema: Record<string, unknown>;
    maxTokens?: number;
    effort?: 'low' | 'medium' | 'high';
    refusalMessage?: string;
    timeoutMs?: number;
}
export declare class AiClientService {
    private readonly settings;
    private readonly logger;
    constructor(settings: AiSettingsService);
    testConnection(tenantId: string): Promise<{
        ok: true;
        model: string;
    }>;
    extractFromImage<T>(tenantId: string, request: AiImageExtractionRequest): Promise<T>;
    structured<T>(tenantId: string, request: AiStructuredRequest): Promise<T>;
    agentClient(tenantId: string): Promise<{
        client: Anthropic;
        model: string;
        useFallback: boolean;
    }>;
    userError(error: unknown): Promise<Error>;
    private anthropicClient;
    private loadSdk;
    private toUserError;
}
