import { CreateWasteDto, UpdateWasteResolutionDto, WasteListQueryDto, WasteReportQueryDto } from './dto/waste.dto';
import { WasteService } from './waste.service';
export declare class WasteController {
    private readonly waste;
    constructor(waste: WasteService);
    list(query: WasteListQueryDto, req: any): Promise<{
        data: import("./waste.service").WasteRow[];
        total: number;
        page: number;
        limit: number;
        stats: {
            total_records: number;
            total_cost: number;
            pending_count: number;
            pending_cost: number;
            recovered_cost: number;
            by_reason: any;
            by_source: any;
        };
    }>;
    report(query: WasteReportQueryDto, req: any): Promise<{
        by_product: any;
        by_period: any;
    }>;
    batches(search: string | undefined, req: any): Promise<any>;
    findOne(id: string, req: any): Promise<import("./waste.service").WasteRow>;
    create(dto: CreateWasteDto, req: any): Promise<import("./waste.service").WasteRow>;
    updateResolution(id: string, dto: UpdateWasteResolutionDto, req: any): Promise<import("./waste.service").WasteRow>;
    private assertCan;
}
