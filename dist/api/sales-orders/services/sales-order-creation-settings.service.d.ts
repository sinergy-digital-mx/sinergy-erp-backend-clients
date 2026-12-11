import { Repository } from 'typeorm';
import { SalesOrderCreationSettings } from '../../../entities/sales-orders/sales-order-creation-settings.entity';
import { LogisticsRoutesService } from '../../logistics-routes/logistics-routes.service';
import { SalesOrderCreationFields } from '../utils/sales-order-creation-settings.util';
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
        manual_caja: {
            id: string;
            razon_social: string;
            manual_orders_to_caja: boolean;
        }[];
    }>;
    getManualCaja(tenantId: string): Promise<{
        id: string;
        razon_social: string;
        manual_orders_to_caja: boolean;
    }[]>;
    updateManualCaja(tenantId: string, items: {
        fiscal_configuration_id: string;
        manual_orders_to_caja: boolean;
    }[]): Promise<{
        id: string;
        razon_social: string;
        manual_orders_to_caja: boolean;
    }[]>;
    update(tenantId: string, userId: string, rawFields: unknown): Promise<{
        fields: SalesOrderCreationFields;
    }>;
    private readFields;
    private isMissingTable;
}
