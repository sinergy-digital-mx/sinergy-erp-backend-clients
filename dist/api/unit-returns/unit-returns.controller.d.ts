import { UnitReturnsService } from './unit-returns.service';
import { ApproveStopDto, CloseUnitReturnDto, QueryUnitReturnsDto, QueryUnitReturnStatsDto } from './dto/unit-return.dto';
export declare class UnitReturnsController {
    private readonly service;
    constructor(service: UnitReturnsService);
    list(query: QueryUnitReturnsDto, req: any): Promise<{
        data: {
            id: string;
            shipping_date: Date;
            status: "Cancelado" | "Creado" | "En Ruta" | "Completado";
            driver_id: string;
            driver_name: string | null;
            truck_name: string;
            truck_placa: string | null;
            origin_billing_branch_id: string | null;
            origin_billing_branch_name: string | null;
            returned_at: Date | null;
            return_started_at: Date | null;
            folio: string | null;
            progress: import("../shippings/services/shipping-delivery.service").ShippingDeliveryProgress | null;
        }[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
        hasNext: boolean;
        hasPrev: boolean;
    }>;
    stats(query: QueryUnitReturnStatsDto, req: any): Promise<{
        in_route: number;
        stops_total: number;
        stops_delivered: number;
        pending_approval: number;
        ready_to_close: number;
        closed_today: number;
    }>;
    findOne(id: string, req: any): Promise<import("../shippings/services/shipping-delivery.service").DeliveryShipmentView>;
    start(id: string, req: any): Promise<import("../shippings/services/shipping-delivery.service").DeliveryShipmentView>;
    approve(id: string, stopId: string, dto: ApproveStopDto, req: any): Promise<import("../shippings/services/shipping-delivery.service").DeliveryShipmentView>;
    reopen(id: string, stopId: string, req: any): Promise<import("../shippings/services/shipping-delivery.service").DeliveryShipmentView>;
    close(id: string, dto: CloseUnitReturnDto, req: any): Promise<{
        warnings: string[];
        id: string;
        folio: string | null;
        shipping_date: Date;
        status: string;
        driver_id: string;
        driver_name: string | null;
        truck_id: string;
        truck_name: string | null;
        truck_placa: string | null;
        origin_billing_branch_id: string | null;
        origin_billing_branch_name: string | null;
        origin_latitude: number | null;
        origin_longitude: number | null;
        return_started_at: Date | null;
        notes: string | null;
        returned_at: Date | null;
        return_notes: string | null;
        progress: import("../shippings/services/shipping-delivery.service").ShippingDeliveryProgress;
        stops: import("../shippings/services/shipping-delivery.service").DeliveryStopView[];
    }>;
}
