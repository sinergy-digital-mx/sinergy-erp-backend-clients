import type { AgentConfirmCard } from '../../ai/agent.types';
import type { AccessPlan, AccessSnapshot } from '../access-assistant.types';
export type AccessCard = Omit<AgentConfirmCard, 'type' | 'kind' | 'payload'>;
export declare function planCard(data: AccessSnapshot, plan: AccessPlan): AccessCard;
export declare function list(names: string[], max?: number): string;
