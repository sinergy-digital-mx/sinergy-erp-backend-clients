import { DataSource } from 'typeorm';
export declare class FolioSettingsService {
    private readonly dataSource;
    constructor(dataSource: DataSource);
    get(tenantId: string): Promise<{
        per_company: boolean;
        companies: {
            id: string;
            name: string;
            code: string;
            example: string;
        }[];
    }>;
    update(tenantId: string, userId: string, perCompany: boolean): Promise<{
        per_company: boolean;
        companies: {
            id: string;
            name: string;
            code: string;
            example: string;
        }[];
    }>;
}
