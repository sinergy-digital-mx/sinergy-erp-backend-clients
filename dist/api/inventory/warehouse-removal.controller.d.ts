import { RemoveWarehouseDto } from './dto/remove-warehouse.dto';
import { WarehouseRemovalService } from './services/warehouse-removal.service';
export declare class WarehouseRemovalController {
    private readonly removal;
    constructor(removal: WarehouseRemovalService);
    summary(id: string, req: any): Promise<import("./dto/remove-warehouse.dto").WarehouseRemovalSummary>;
    remove(id: string, dto: RemoveWarehouseDto, req: any): Promise<import("./dto/remove-warehouse.dto").WarehouseRemovalResult>;
}
