import { DataSource, EntityManager } from 'typeorm';
import { UpdatePlannerPlacementsDto } from './dto/update-planner-placements.dto';
import { CreatePlannerShipmentDto, UpdatePlannerShipmentDto } from './dto/planner-shipment.dto';
import { ControlDeskSettingsService } from '../realtime/control-desk-settings.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { ShippingsService } from '../shippings/shippings.service';
import { PlannerShipmentCard, PlannerWeekBucket } from './planner-week.util';
interface PlannerShipmentRow {
    id: string;
    planned_date: string | Date;
    name: string | null;
    sort_order: number | string;
    billing_branch_id: string | null;
    truck_id: string | null;
    truck_name: string | null;
    driver_id: string | null;
    driver_name: string | null;
    shipping_id: string | null;
    shipping_status: string | null;
    shipping_folio?: string | null;
    truck_code?: string | null;
    truck_plain_name?: string | null;
    driver_first_name?: string | null;
    driver_last_name?: string | null;
}
export declare class PlannerService {
    private readonly dataSource;
    private readonly settings;
    private readonly realtime;
    private readonly shippings;
    constructor(dataSource: DataSource, settings: ControlDeskSettingsService, realtime: RealtimeGateway, shippings: ShippingsService);
    getWeek(tenantId: string, from?: string, billingBranchId?: string): Promise<PlannerWeekBucket>;
    createShipment(tenantId: string, userId: string, dto: CreatePlannerShipmentDto): Promise<PlannerShipmentCard>;
    private ensureShipping;
    updateShipment(tenantId: string, id: string, dto: UpdatePlannerShipmentDto, userId?: string | null): Promise<PlannerShipmentCard>;
    deleteShipment(tenantId: string, id: string, userId: string): Promise<{
        deleted: true;
    }>;
    listShipments(manager: EntityManager, tenantId: string, from: string, to: string, billingBranchId?: string | null): Promise<PlannerShipmentCard[]>;
    getShipmentOrFail(manager: EntityManager, tenantId: string, id: string): Promise<PlannerShipmentCard>;
    private assertShipmentsEnabled;
    private assertCrew;
    private notify;
    savePlacements(tenantId: string, dto: UpdatePlannerPlacementsDto, userId?: string | null): Promise<{
        updated: number;
    }>;
    private anchorDate;
    private attachInvoices;
    private detachStockShort;
    private toCard;
}
export declare function toPlannerShipment(row: PlannerShipmentRow): PlannerShipmentCard;
export declare const SHIPMENT_SQL = "\n  SELECT\n    ps.id,\n    DATE_FORMAT(ps.planned_date, '%Y-%m-%d') AS planned_date,\n    ps.name,\n    ps.sort_order,\n    ps.billing_branch_id,\n    ps.truck_id,\n    COALESCE(NULLIF(TRIM(CONCAT_WS(' ', t.name, NULLIF(t.placa, ''))), ''), t.code) AS truck_name,\n    t.code AS truck_code,\n    t.name AS truck_plain_name,\n    u.first_name AS driver_first_name,\n    u.last_name AS driver_last_name,\n    ps.driver_id,\n    NULLIF(TRIM(CONCAT_WS(' ', u.first_name, u.last_name)), '') AS driver_name,\n    ps.shipping_id,\n    sh.status AS shipping_status,\n    sh.folio AS shipping_folio\n  FROM planner_shipments ps\n  LEFT JOIN trucks t ON t.id = ps.truck_id\n  LEFT JOIN users u ON u.id = ps.driver_id\n  LEFT JOIN shippings sh ON sh.id = ps.shipping_id\n";
export {};
