import { DataSource } from 'typeorm';
import { WarehouseRemovalResult, WarehouseRemovalSummary } from '../dto/remove-warehouse.dto';
export declare class WarehouseRemovalService {
    private readonly dataSource;
    private readonly logger;
    constructor(dataSource: DataSource);
    summary(id: string, tenantId: string): Promise<WarehouseRemovalSummary>;
    remove(id: string, destinationId: string | undefined, tenantId: string, userId: string): Promise<WarehouseRemovalResult>;
    private buildSummary;
    private loadDependencies;
}
