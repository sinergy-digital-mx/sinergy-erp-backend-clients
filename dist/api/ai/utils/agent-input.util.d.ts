import { ClassConstructor } from 'class-transformer';
import type { AgentCaller, AgentHistoryItem } from '../agent.types';
export declare function parseHistory(raw: string | undefined): AgentHistoryItem[];
export declare function parsePayload<T extends object>(type: ClassConstructor<T>, payload: Record<string, unknown>): Promise<T>;
export declare const normalizeText: (value: unknown) => string;
export declare function matchesWords(text: string, search: string): boolean;
export declare const textInput: (value: unknown, max?: number) => string;
export declare const numberInput: (value: unknown) => number | null;
export declare const callerFrom: (user: Record<string, any>) => AgentCaller;
