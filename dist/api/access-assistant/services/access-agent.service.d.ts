import type { AgentCaller, AgentConfirmResult, AgentHistoryItem, AgentTurnResult } from '../../ai/agent.types';
import { AgentLoopService } from '../../ai/services/agent-loop.service';
import { AccessChangeService } from './access-change.service';
import { AccessDataService } from './access-data.service';
import { AccessSessionService, AccessSessionState } from './access-session.service';
type Args = Record<string, unknown>;
export declare class AccessAgentService {
    private readonly loop;
    private readonly sessions;
    private readonly data;
    private readonly changes;
    constructor(loop: AgentLoopService, sessions: AccessSessionService, data: AccessDataService, changes: AccessChangeService);
    turn(caller: AgentCaller, token: string, input: {
        message: string;
        history: AgentHistoryItem[];
        files?: Express.Multer.File[];
    }): Promise<AgentTurnResult & {
        session: AccessSessionState;
    }>;
    confirm(caller: AgentCaller, token: string, payload: Args): Promise<AgentConfirmResult & {
        session: AccessSessionState;
    }>;
    private readonly tools;
    private read;
    private prepare;
}
export {};
