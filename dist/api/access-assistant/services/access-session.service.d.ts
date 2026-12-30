import { DataSource } from 'typeorm';
import type { AgentCaller } from '../../ai/agent.types';
export interface AccessSessionState {
    seconds_left: number;
}
export declare class AccessSessionService {
    private readonly dataSource;
    constructor(dataSource: DataSource);
    open(caller: AgentCaller, password: string): Promise<AccessSessionState & {
        session_token: string;
    }>;
    use(caller: AgentCaller, token: string, countsAsTurn?: boolean): Promise<string>;
    state(sessionId: string): Promise<AccessSessionState>;
    close(caller: AgentCaller, token: string): Promise<void>;
    private assertAllowed;
    private audit;
}
