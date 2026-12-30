import { DataSource, EntityManager } from 'typeorm';
import { PriceListService } from '../../products/price-list.service';
import { AddVersionListDto, ApplyMarginsDto, CreatePriceListVersionDto, PublishPriceListVersionDto, QueryPriceListVersionsDto, QueryVersionSheetDto, UpdatePriceListVersionDto, UpdateVersionListDto, UpdateVersionRowDto } from '../dto/price-list-version.dto';
import { PriceRuleService, ProductPriceRule } from './price-rule.service';
import { PriceListView, PriceUpdateDataService, ProductUomView } from './price-update-data.service';
import { PurchaseCostService, PurchaseCostVersion } from './purchase-cost.service';
export type VersionStatus = 'draft' | 'published' | 'superseded';
export type VersionDisplayStatus = 'draft' | 'scheduled' | 'active' | 'expired' | 'superseded';
export interface VersionSummary {
    id: string;
    number: number;
    name: string;
    status: VersionStatus;
    display_status: VersionDisplayStatus;
    valid_from: string | null;
    valid_from_time: string | null;
    valid_to: string | null;
    scheduled_for: string | null;
    schedule_late: boolean;
    scheduled_by_name: string | null;
    notes: string | null;
    price_list_ids: string[];
    editable_list_ids: string[];
    product_count: number;
    changed_prices: number;
    changed_products: number;
    cost_changed: number;
    send_count: number;
    customers_sent: number;
    base_version: {
        id: string;
        name: string;
        number: number;
    } | null;
    created_at: string;
    created_by_name: string | null;
    published_at: string | null;
    published_by_name: string | null;
    superseded_at: string | null;
}
export interface VersionRef {
    id: string;
    name: string;
}
export interface DraftRef extends VersionRef {
    scheduled_for: string | null;
}
export interface VersionListView extends PriceListView {
    editable: boolean;
    price_count: number;
    changed_count: number;
    product_margins: number;
}
export interface VersionDetail {
    version: VersionSummary;
    lists: VersionListView[];
    available_lists: Array<PriceListView & {
        draft: DraftRef | null;
    }>;
    stats: {
        products: number;
        cost_changed: number;
        cost_up: number;
        cost_down: number;
        price_changed: number;
        no_purchase: number;
        no_price: number;
        cost_pending: number;
    };
}
export interface VersionPriceView {
    price_list_id: string;
    product_uom_id: string;
    price: number;
    previous_price: number | null;
}
interface CurrentPriceView {
    price_list_id: string;
    product_uom_id: string;
    price: number;
}
export interface VersionRowView {
    id: string;
    sku: string;
    code: string;
    name: string;
    is_active: boolean;
    uoms: ProductUomView[];
    cost_1: number | null;
    cost_2: number | null;
    average_cost: number | null;
    average_is_manual: boolean;
    previous_average_cost: number | null;
    current_prices?: CurrentPriceView[];
    cost_change_pct: number | null;
    note: string | null;
    rule: Omit<ProductPriceRule, 'product_id'> | null;
    dependents: Array<{
        id: string;
        name: string;
        code: string;
    }>;
    purchase_cost: {
        cost: number;
        updated_at: Date | null;
    } | null;
    purchase_entry: PurchaseEntry | null;
    pending_cost: {
        product_id: string;
        cost: number;
        updated_at: Date;
    } | null;
    source_cost: {
        cost: number | null;
        purchase_cost: number | null;
        unit: string;
    } | null;
    purchase_1: {
        folio: string;
        purchased_at: string;
    } | null;
    purchase_2: {
        folio: string;
        purchased_at: string;
    } | null;
    prices: VersionPriceView[];
}
type VersionRecord = {
    id: string;
    tenant_id: string;
    number: number;
    name: string;
    status: VersionStatus;
    valid_from: string | null;
    valid_from_time: string | null;
    valid_to: string | null;
    scheduled_at: string | null;
    notes: string | null;
    price_list_ids: unknown;
    editable_list_ids: unknown;
    base_version_id: string | null;
};
export interface DueVersion {
    id: string;
    tenant_id: string;
}
export interface PurchaseEntry {
    product_id: string;
    version: number;
    versions: number;
    cost: number;
    note: string | null;
    updated_at: Date;
    updated_by_name: string | null;
}
export interface PublishedPrices {
    id: string;
    name: string;
    published_at: Date | null;
    prices: Array<{
        price_list_id: string;
        product_uom_id: string;
        price: number;
    }>;
}
export interface CurrentVersion extends VersionRef {
    number: number;
    status: VersionStatus;
    valid_from: string | null;
    valid_to: string | null;
    published_at: string | null;
}
export interface VersionProductOption {
    id: string;
    code: string;
    name: string;
}
export declare class PriceListVersionsService {
    private readonly dataSource;
    private readonly data;
    private readonly priceLists;
    private readonly rules;
    private readonly purchaseCosts;
    constructor(dataSource: DataSource, data: PriceUpdateDataService, priceLists: PriceListService, rules: PriceRuleService, purchaseCosts: PurchaseCostService);
    list(tenantId: string, query: QueryPriceListVersionsDto): Promise<{
        data: VersionSummary[];
        price_lists: Array<PriceListView & {
            product_count: number;
        }>;
    }>;
    detail(tenantId: string, versionId: string): Promise<VersionDetail>;
    createDraft(tenantId: string, userId: string | null, dto: CreatePriceListVersionDto): Promise<VersionDetail>;
    update(tenantId: string, versionId: string, dto: UpdatePriceListVersionDto): Promise<VersionDetail>;
    addList(tenantId: string, versionId: string, dto: AddVersionListDto): Promise<VersionDetail>;
    removeList(tenantId: string, versionId: string, listId: string): Promise<VersionDetail>;
    productOptions(tenantId: string, versionId: string, search: string): Promise<VersionProductOption[]>;
    addProduct(tenantId: string, versionId: string, productId: string): Promise<VersionRowView>;
    ensureProduct(tenantId: string, versionId: string, productId: string): Promise<void>;
    updateList(tenantId: string, versionId: string, listId: string, dto: UpdateVersionListDto): Promise<VersionDetail>;
    discard(tenantId: string, versionId: string): Promise<{
        deleted: true;
    }>;
    refresh(tenantId: string, versionId: string): Promise<{
        detail: VersionDetail;
        added_products: number;
        added_prices: number;
    }>;
    sheet(tenantId: string, versionId: string, query: QueryVersionSheetDto): Promise<{
        data: VersionRowView[];
        meta: {
            page: number;
            limit: number;
            total: number;
        };
    }>;
    updateRow(tenantId: string, versionId: string, productId: string, dto: UpdateVersionRowDto): Promise<VersionRowView>;
    pullCost(tenantId: string, versionId: string, productId: string): Promise<VersionRowView>;
    private writeRow;
    applyMargins(tenantId: string, versionId: string, dto: ApplyMarginsDto): Promise<{
        detail: VersionDetail;
        updated: number;
    }>;
    publish(tenantId: string, versionId: string, userId: string | null, dto: PublishPriceListVersionDto): Promise<VersionDetail>;
    unschedule(tenantId: string, versionId: string): Promise<VersionDetail>;
    dueVersions(): Promise<DueVersion[]>;
    publishScheduled({ id, tenant_id }: DueVersion): Promise<boolean>;
    private lockVersion;
    private applyVersion;
    findVersion(tenantId: string, versionId: string): Promise<VersionRecord>;
    private lockLists;
    draftsByList(tenantId: string, db?: DataSource | EntityManager, lock?: boolean): Promise<Map<string, DraftRef>>;
    private assertListsFree;
    private versionListIds;
    private saveVersionLists;
    private publishedVersionByList;
    currentByList(tenantId: string): Promise<Map<string, CurrentVersion>>;
    private publishedCosts;
    private supersedeCovered;
    editableIds(record: VersionRecord): string[];
    private lockDraft;
    private assertDraft;
    private summaryQuery;
    private sheetWhere;
    private sheetStats;
    private loadRow;
    private hydrateRows;
    productHistory(tenantId: string, versionId: string, productId: string): Promise<{
        cost_product_id: string;
        costs: PurchaseCostVersion[];
        prices: PublishedPrices[];
    }>;
    private purchaseEntries;
    private pendingCosts;
    private sourceCosts;
    private seedProducts;
    private includeProducts;
    private syncReferences;
    private insertCostRows;
    private seedItems;
    private snapshotCosts;
    private priceAddedList;
    private recalculate;
    private onlyPriced;
    private sourceWrites;
    private saveLinkedCosts;
    private upsertItems;
}
export declare function outdatedLists(productId: string, cost: number, listIds: string[], published: ReadonlyMap<string, ReadonlyMap<string, number>>): string[];
export declare function jsonIds(value: unknown): string[];
export declare function dateOnly(value: string): string;
export declare function todayText(): string;
export declare function scheduledStamp(value: string | null | undefined): string | null;
export declare function defaultVersionName(date: string): string;
export {};
