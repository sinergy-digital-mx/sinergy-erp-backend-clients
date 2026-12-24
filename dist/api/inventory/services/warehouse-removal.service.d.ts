import { DataSource } from 'typeorm';
import { WarehouseRemovalResult, WarehouseRemovalSummary } from '../dto/remove-warehouse.dto';
import { InventoryTransferService } from './inventory-transfer.service';
export declare class WarehouseRemovalService {
    private readonly dataSource;
    private readonly transfers;
    private readonly logger;
    constructor(dataSource: DataSource, transfers: InventoryTransferService);
    summary(id: string, tenantId: string): Promise<WarehouseRemovalSummary>;
    remove(id: string, destinationId: string | undefined, tenantId: string, userId: string): Promise<WarehouseRemovalResult>;
    private moveStock;
}
