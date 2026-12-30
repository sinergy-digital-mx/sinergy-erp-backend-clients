import { VersionPriceDto } from './price-list-version.dto';
import { SavePurchaseCostDto } from './purchase-cost.dto';
export declare class AgentPriceDto extends VersionPriceDto {
    product_id: string;
    price: number;
}
export declare class AgentPricesDto {
    prices: AgentPriceDto[];
}
export declare class AgentVersionDto {
    version_id: string;
}
export declare class AgentPullCostsDto extends AgentVersionDto {
    product_ids: string[];
}
export declare class AgentPurchaseCostDto extends SavePurchaseCostDto {
    product_id: string;
}
export declare class AgentPublishDto extends AgentVersionDto {
    valid_from: string;
    valid_from_time?: string | null;
    valid_to?: string | null;
    signature: string;
}
