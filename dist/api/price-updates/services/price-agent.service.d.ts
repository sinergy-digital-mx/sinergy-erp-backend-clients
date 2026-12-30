import type { AgentCaller, AgentConfirmResult, AgentHistoryItem, AgentTurnResult } from '../../ai/agent.types';
import { AgentLoopService } from '../../ai/services/agent-loop.service';
import { AgentPriceCell, AgentProduct, PriceAgentDataService } from './price-agent-data.service';
import { PriceListVersionsService } from './price-list-versions.service';
import { PriceListView, PriceUpdateDataService } from './price-update-data.service';
import { PurchaseCostService } from './purchase-cost.service';
export declare class PriceAgentService {
    private readonly loop;
    private readonly agentData;
    private readonly data;
    private readonly versions;
    private readonly purchaseCosts;
    constructor(loop: AgentLoopService, agentData: PriceAgentDataService, data: PriceUpdateDataService, versions: PriceListVersionsService, purchaseCosts: PurchaseCostService);
    turn(caller: AgentCaller, input: {
        message: string;
        history: AgentHistoryItem[];
        files?: Express.Multer.File[];
    }): Promise<AgentTurnResult>;
    confirm(caller: AgentCaller, kind: string, payload: Record<string, unknown>): Promise<AgentConfirmResult>;
    private readonly tools;
    private productPrices;
    private productHistory;
    private costChanges;
    private priceAlerts;
    private priceStatus;
    private preparePrices;
    private preparePullCosts;
    private preparePurchaseCost;
    private prepareDraft;
    private preparePublish;
    private findProduct;
    private pickDraft;
    private draftsFor;
}
export declare function matchesList(list: Pick<PriceListView, 'name' | 'list_number'>, search: string): boolean;
export declare function pickCells(product: Pick<AgentProduct, 'cells' | 'uoms'>, list: string, unit: string, fixedPrice: boolean): {
    cells: AgentPriceCell[];
    error?: string;
};
