import { DriverPortalService } from './driver-portal.service';
export declare class DriverPortalController {
    private readonly service;
    constructor(service: DriverPortalService);
    listMine(req: any, date?: string): Promise<{
        id: string;
        folio: string | null;
        shipping_date: Date;
        status: "Cancelado" | "Creado" | "En Ruta" | "Completado";
        truck_name: string;
        truck_placa: string | null;
        origin_billing_branch_name: string | null;
        progress: import("../shippings/services/shipping-delivery.service").ShippingDeliveryProgress | null;
    }[]>;
    getMine(id: string, req: any): Promise<import("../shippings/services/shipping-delivery.service").DeliveryShipmentView>;
    notices(req: any): Promise<{
        id: string;
        kind: "stop_removed" | "stop_added" | "trip_removed" | "trip_assigned" | "trip_cancelled";
        message: string;
        shipping_id: string | null;
        sales_order_id: string | null;
        created_at: Date;
    }[]>;
    acknowledge(noticeId: string, req: any): Promise<{
        ok: true;
    }>;
    start(id: string, stopId: string, req: any): Promise<import("../shippings/services/shipping-delivery.service").DeliveryShipmentView>;
    cancelStart(id: string, stopId: string, req: any): Promise<import("../shippings/services/shipping-delivery.service").DeliveryShipmentView>;
    report(id: string, stopId: string, payload: string, files: {
        photo?: Express.Multer.File[];
        signature?: Express.Multer.File[];
    }, req: any): Promise<import("../shippings/services/shipping-delivery.service").DeliveryShipmentView>;
}
