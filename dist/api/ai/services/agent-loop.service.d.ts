import { DataSource } from 'typeorm';
import { PermissionService } from '../../rbac/services/permission.service';
import type { AgentCaller, AgentHistoryItem, AgentPermission, AgentTool, AgentToolResult, AgentTurnResult } from '../agent.types';
import { AiClientService } from './ai-client.service';
export declare const AI_ASSISTANT_SUBMODULE = "ai_assistant";
export interface AgentLoopRequest<Action> {
    tenantId: string;
    system: string;
    tools: Array<{
        name: string;
        description: string;
        input_schema: Record<string, unknown>;
    }>;
    message: string;
    history: AgentHistoryItem[];
    files?: Express.Multer.File[];
    effort?: 'low' | 'medium' | 'high';
    run: (name: string, input: Record<string, unknown>) => Promise<AgentToolResult<Action>>;
}
export declare class AgentLoopService {
    private readonly ai;
    private readonly permissions;
    private readonly dataSource;
    private readonly logger;
    constructor(ai: AiClientService, permissions: PermissionService, dataSource: DataSource);
    ensureEnabled(tenantId: string): Promise<void>;
    can(caller: AgentCaller, permissions: AgentPermission[]): Promise<boolean>;
    assertCan(caller: AgentCaller, permission: AgentPermission): Promise<void>;
    turn<Context>(caller: AgentCaller, agent: {
        system: (toolNames: string[]) => string;
        tools: Array<AgentTool<Context>>;
        context: Context;
    }, input: {
        message: string;
        history: AgentHistoryItem[];
        files?: Express.Multer.File[];
    }): Promise<AgentTurnResult>;
    run<Action>(request: AgentLoopRequest<Action>): Promise<AgentTurnResult<Action>>;
}
export declare function todayInTijuana(): {
    date: string;
    weekday: string;
};
