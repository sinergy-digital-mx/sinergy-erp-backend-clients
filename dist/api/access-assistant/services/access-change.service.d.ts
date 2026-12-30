import { DataSource } from 'typeorm';
import type { AgentCaller, AgentConfirmCard } from '../../ai/agent.types';
import { PermissionCacheService } from '../../rbac/services/permission-cache.service';
import type { AccessPlan, AccessSnapshot } from '../access-assistant.types';
import { AccessDataService } from './access-data.service';
export declare class AccessChangeService {
    private readonly dataSource;
    private readonly data;
    private readonly cache;
    private readonly logger;
    constructor(dataSource: DataSource, data: AccessDataService, cache: PermissionCacheService);
    propose(caller: AgentCaller, sessionId: string, data: AccessSnapshot, plan: AccessPlan): Promise<AgentConfirmCard>;
    apply(caller: AgentCaller, sessionId: string, changeId: string): Promise<number>;
    private write;
}
