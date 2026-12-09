import { DataSource } from 'typeorm';
import { PriceUpdateDataService } from '../../price-updates/services/price-update-data.service';
export type ProductAnalysisCostSource = 'purchases' | 'vendor_costs' | null;
export interface ProductAnalysisListPrice {
    price_list_id: string;
    price_list_name: string;
    label: string;
    list_margin_percent: number | null;
    price: number | null;
    actual_margin_percent: number | null;
}
export interface ProductAnalysisUom {
    product_uom_id: string;
    uom_name: string;
    factor: number;
    is_base: boolean;
    average_cost: number | null;
    last_cost: number | null;
    recommended_price: number | null;
    prices: ProductAnalysisListPrice[];
}
export interface ProductAnalysisResponse {
    product_id: string;
    target_margin_percent: number | null;
    cost_source: ProductAnalysisCostSource;
    base_uom_name: string | null;
    average_cost: number | null;
    last_cost: number | null;
    last_purchase: {
        folio: string;
        purchased_at: string;
    } | null;
    purchases: Array<{
        folio: string;
        purchased_at: string;
        base_cost: number;
    }>;
    uoms: ProductAnalysisUom[];
    empty_reason: string | null;
}
export declare class ProductAnalysisService {
    private readonly dataSource;
    private readonly priceData;
    constructor(dataSource: DataSource, priceData: PriceUpdateDataService);
    getAnalysis(productId: string, tenantId: string): Promise<ProductAnalysisResponse>;
    private loadPrices;
    private loadVendorBaseCost;
}
