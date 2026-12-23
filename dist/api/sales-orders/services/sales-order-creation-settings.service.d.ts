import { Repository } from 'typeorm';
import { SalesOrderCreationSettings } from '../../../entities/sales-orders/sales-order-creation-settings.entity';
import { LogisticsRoutesService } from '../../logistics-routes/logistics-routes.service';
import { SalesOrderCreationFields } from '../utils/sales-order-creation-settings.util';
import { SalesOrderRules } from '../utils/sales-order-rules.util';
export interface FiscalOrderDefaults {
    id: string;
    razon_social: string;
    manual_orders_to_caja: boolean;
    default_selection_assembly: boolean | null;
    default_for_shipping: boolean | null;
}
export declare class SalesOrderCreationSettingsService {
    private readonly repo;
    private readonly logisticsRoutes;
    constructor(repo: Repository<SalesOrderCreationSettings>, logisticsRoutes: LogisticsRoutesService);
    get(tenantId: string): Promise<{
        fields: SalesOrderCreationFields;
        routes_enabled: boolean;
        routes: {
            id: string;
            name: string;
            code: string;
        }[];
        manual_caja: FiscalOrderDefaults[];
        allow_out_of_stock: boolean;
        rules: SalesOrderRules;
    }>;
    isOutOfStockAllowed(tenantId: string): Promise<boolean>;
    updateStockPolicy(tenantId: string, userId: string, allow: boolean): Promise<{
        allow_out_of_stock: boolean;
    }>;
    getManualCaja(tenantId: string): Promise<FiscalOrderDefaults[]>;
    updateManualCaja(tenantId: string, items: {
        fiscal_configuration_id: string;
        manual_orders_to_caja: boolean;
        default_selection_assembly?: boolean | null;
        default_for_shipping?: boolean | null;
    }[]): Promise<FiscalOrderDefaults[]>;
    update(tenantId: string, userId: string, rawFields: unknown): Promise<{
        fields: SalesOrderCreationFields;
    }>;
    getRules(tenantId: string): Promise<SalesOrderRules>;
    updateRules(tenantId: string, userId: string, patch: unknown): Promise<{
        rules: SalesOrderRules;
    }>;
    private readSettings;
    private isMissingTable;
}
