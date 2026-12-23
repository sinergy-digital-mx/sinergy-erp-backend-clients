import { DataSource } from 'typeorm';
import { Shipping } from '../../../entities/logistics/shipping.entity';
import { MoveShippingStopDto } from '../dto/shipping.dto';
import { ShippingsService } from '../shippings.service';
import { DriverNoticesService } from './driver-notices.service';
import { ShippingDeliveryService } from './shipping-delivery.service';
export declare class ShippingStopMoveService {
    private readonly dataSource;
    private readonly shippings;
    private readonly notices;
    private readonly delivery;
    constructor(dataSource: DataSource, shippings: ShippingsService, notices: DriverNoticesService, delivery: ShippingDeliveryService);
    move(shippingId: string, salesOrderId: string, dto: MoveShippingStopDto, tenantId: string, userId: string): Promise<Shipping & {
        delivery_progress: import("./shipping-delivery.service").ShippingDeliveryProgress;
    }>;
    private assertOpen;
    private resequence;
    private syncPlanner;
    private notifyDrivers;
}
