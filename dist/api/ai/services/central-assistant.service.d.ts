import { DataSource } from 'typeorm';
import type { AgentHistoryItem, AgentTurnResult } from '../agent.types';
import { AgentLoopService } from './agent-loop.service';
import { AssistantAction, AssistantCaller, AssistantToolsService } from './assistant-tools.service';
import { WhatsappMessageService } from '../../whatsapp/services/whatsapp-message.service';
export type CentralAssistantHistoryItem = AgentHistoryItem;
export type CentralAssistantTurnResult = AgentTurnResult<AssistantAction>;
export declare class CentralAssistantService {
    private readonly loop;
    private readonly tools;
    private readonly dataSource;
    private readonly whatsapp;
    constructor(loop: AgentLoopService, tools: AssistantToolsService, dataSource: DataSource, whatsapp: WhatsappMessageService);
    sendWhatsapp(caller: AssistantCaller, input: {
        phone: string;
        customer_id?: string;
        save_phone?: string;
        message?: string;
    }, file?: Express.Multer.File): Promise<{
        status: string;
        phone: string;
        phone_saved: boolean;
    }>;
    private ensureAdmin;
    turn(caller: AssistantCaller, input: {
        message: string;
        history: CentralAssistantHistoryItem[];
    }, files?: Express.Multer.File[]): Promise<CentralAssistantTurnResult>;
    private systemPrompt;
}
