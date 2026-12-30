import { AddVersionListDto, AddVersionProductDto, ApplyMarginsDto, CreatePriceListVersionDto, ExportPriceListDto, PublishPriceListVersionDto, QueryPriceListVersionsDto, QueryVersionProductsDto, QueryVersionSheetDto, UpdatePriceListVersionDto, UpdateVersionListDto, UpdateVersionRowDto } from '../dto/price-list-version.dto';
import { PriceListExportService } from '../services/price-list-export.service';
import { PriceListSendService } from '../services/price-list-send.service';
import { PriceListVersionsService } from '../services/price-list-versions.service';
type AuthRequest = {
    user: {
        tenant_id: string;
        id?: string;
    };
};
export declare class PriceListVersionsController {
    private readonly versions;
    private readonly exporter;
    private readonly sender;
    constructor(versions: PriceListVersionsService, exporter: PriceListExportService, sender: PriceListSendService);
    list(query: QueryPriceListVersionsDto, req: AuthRequest): Promise<{
        data: import("../services/price-list-versions.service").VersionSummary[];
        price_lists: Array<import("../services/price-update-data.service").PriceListView & {
            product_count: number;
        }>;
    }>;
    create(dto: CreatePriceListVersionDto, req: AuthRequest): Promise<import("../services/price-list-versions.service").VersionDetail>;
    detail(id: string, req: AuthRequest): Promise<import("../services/price-list-versions.service").VersionDetail>;
    update(id: string, dto: UpdatePriceListVersionDto, req: AuthRequest): Promise<import("../services/price-list-versions.service").VersionDetail>;
    discard(id: string, req: AuthRequest): Promise<{
        deleted: true;
    }>;
    sheet(id: string, query: QueryVersionSheetDto, req: AuthRequest): Promise<{
        data: import("../services/price-list-versions.service").VersionRowView[];
        meta: {
            page: number;
            limit: number;
            total: number;
        };
    }>;
    updateRow(id: string, productId: string, dto: UpdateVersionRowDto, req: AuthRequest): Promise<import("../services/price-list-versions.service").VersionRowView>;
    productHistory(id: string, productId: string, req: AuthRequest): Promise<{
        cost_product_id: string;
        costs: import("../services/purchase-cost.service").PurchaseCostVersion[];
        prices: import("../services/price-list-versions.service").PublishedPrices[];
    }>;
    pullCost(id: string, productId: string, req: AuthRequest): Promise<import("../services/price-list-versions.service").VersionRowView>;
    addList(id: string, dto: AddVersionListDto, req: AuthRequest): Promise<import("../services/price-list-versions.service").VersionDetail>;
    updateList(id: string, listId: string, dto: UpdateVersionListDto, req: AuthRequest): Promise<import("../services/price-list-versions.service").VersionDetail>;
    removeList(id: string, listId: string, req: AuthRequest): Promise<import("../services/price-list-versions.service").VersionDetail>;
    productOptions(id: string, query: QueryVersionProductsDto, req: AuthRequest): Promise<import("../services/price-list-versions.service").VersionProductOption[]>;
    addProduct(id: string, dto: AddVersionProductDto, req: AuthRequest): Promise<import("../services/price-list-versions.service").VersionRowView>;
    applyMargins(id: string, dto: ApplyMarginsDto, req: AuthRequest): Promise<{
        detail: import("../services/price-list-versions.service").VersionDetail;
        updated: number;
    }>;
    refresh(id: string, req: AuthRequest): Promise<{
        detail: import("../services/price-list-versions.service").VersionDetail;
        added_products: number;
        added_prices: number;
    }>;
    publish(id: string, dto: PublishPriceListVersionDto, req: AuthRequest): Promise<import("../services/price-list-versions.service").VersionDetail>;
    unschedule(id: string, req: AuthRequest): Promise<import("../services/price-list-versions.service").VersionDetail>;
    export(id: string, query: ExportPriceListDto, req: AuthRequest, res: any): Promise<void>;
}
export {};
