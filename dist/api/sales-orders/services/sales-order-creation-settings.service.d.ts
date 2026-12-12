import { Repository } from 'typeorm';
import { SalesOrderCreationSettings } from '../../../entities/sales-orders/sales-order-creation-settings.entity';
import { LogisticsRoutesService } from '../../logistics-routes/logistics-routes.service';
import { SalesOrderCreationFields } from '../utils/sales-order-creation-settings.util';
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
    private readFields;
    private isMissingTable;
}
