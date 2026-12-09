import { DriverPortalService } from './driver-portal.service';
export declare class DriverPortalController {
    private readonly service;
    constructor(service: DriverPortalService);
    listMine(req: any): Promise<{
        id: string;
        shipping_date: Date;
        status: "Cancelado" | "Creado" | "En Ruta" | "Completado";
        truck_name: string;
        truck_placa: string | null;
        origin_billing_branch_name: string | null;
        progress: import("../shippings/services/shipping-delivery.service").ShippingDeliveryProgress | null;
    }[]>;
    getMine(id: string, req: any): Promise<import("../shippings/services/shipping-delivery.service").DeliveryShipmentView>;
    report(id: string, stopId: string, payload: string, files: {
        photo?: Express.Multer.File[];
        signature?: Express.Multer.File[];
    }, req: any): Promise<import("../shippings/services/shipping-delivery.service").DeliveryShipmentView>;
}
