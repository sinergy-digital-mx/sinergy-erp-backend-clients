import { DataSource } from 'typeorm';
import type { AccessSnapshot } from '../access-assistant.types';
type Query = (sql: string, params?: unknown[]) => Promise<any[]>;
export declare class AccessDataService {
    private readonly dataSource;
    constructor(dataSource: DataSource);
    load(tenantId: string, query?: Query): Promise<AccessSnapshot>;
}
export {};
