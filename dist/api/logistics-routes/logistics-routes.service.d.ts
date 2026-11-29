import { DataSource, Repository } from 'typeorm';
import { LogisticsRoute } from '../../entities/logistics/logistics-route.entity';
import { Module } from '../../entities/rbac/module.entity';
import { TenantModule } from '../../entities/rbac/tenant-module.entity';
import { UpsertLogisticsRouteDto } from './dto/logistics-route.dto';
export interface RouteCustomerRow {
    id: number;
    name: string;
    company_name: string | null;
    city: string | null;
}
export interface RouteCustomerSearchRow extends RouteCustomerRow {
    default_route_id: string | null;
    route_name: string | null;
    route_code: string | null;
}
export declare class LogisticsRoutesService {
    private readonly routes;
    private readonly modules;
    private readonly tenantModules;
    private readonly dataSource;
    constructor(routes: Repository<LogisticsRoute>, modules: Repository<Module>, tenantModules: Repository<TenantModule>, dataSource: DataSource);
    isEnabled(tenantId: string): Promise<boolean>;
    setEnabled(tenantId: string, enabled: boolean): Promise<boolean>;
    list(tenantId: string, activeOnly?: boolean): Promise<Array<LogisticsRoute & {
        customer_count: number;
    }>>;
    customersOnRoute(tenantId: string, routeId: string): Promise<RouteCustomerRow[]>;
    searchCustomers(tenantId: string, search: string): Promise<RouteCustomerSearchRow[]>;
    create(tenantId: string, dto: UpsertLogisticsRouteDto): Promise<LogisticsRoute>;
    update(tenantId: string, id: string, dto: UpsertLogisticsRouteDto): Promise<LogisticsRoute>;
    deactivate(tenantId: string, id: string): Promise<LogisticsRoute>;
    assertActive(tenantId: string, routeId: string | null | undefined): Promise<void>;
    private assertEnabled;
    private isMissingTable;
    private isDuplicate;
}
