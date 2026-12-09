import { DataSource, Repository } from 'typeorm';
import { Shipping } from '../../entities/logistics/shipping.entity';
import { ShippingStop } from '../../entities/logistics/shipping-stop.entity';
import { S3Service } from '../../common/services/s3.service';
import { ShippingDeliveryService } from '../shippings/services/shipping-delivery.service';
export interface EvidenceFiles {
    photo?: Express.Multer.File;
    signature?: Express.Multer.File;
}
export declare class DriverPortalService {
    private readonly shippingRepo;
    private readonly stopRepo;
    private readonly dataSource;
    private readonly s3;
    private readonly delivery;
    constructor(shippingRepo: Repository<Shipping>, stopRepo: Repository<ShippingStop>, dataSource: DataSource, s3: S3Service, delivery: ShippingDeliveryService);
    listMyShipments(tenantId: string, userId: string): Promise<{
        id: string;
        shipping_date: Date;
        status: "Cancelado" | "Creado" | "En Ruta" | "Completado";
        truck_name: string;
        truck_placa: string | null;
        origin_billing_branch_name: string | null;
        progress: import("../shippings/services/shipping-delivery.service").ShippingDeliveryProgress | null;
    }[]>;
    getMyShipment(id: string, tenantId: string, userId: string): Promise<import("../shippings/services/shipping-delivery.service").DeliveryShipmentView>;
    reportStop(shippingId: string, stopId: string, tenantId: string, userId: string, rawPayload: unknown, files: EvidenceFiles): Promise<import("../shippings/services/shipping-delivery.service").DeliveryShipmentView>;
    private resolveDeliveredQuantities;
    private parsePayload;
    private assertImage;
    private upload;
    private assertOwnShipment;
}
