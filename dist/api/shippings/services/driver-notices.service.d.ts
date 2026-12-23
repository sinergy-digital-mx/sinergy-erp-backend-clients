import { Repository } from 'typeorm';
import { DriverNoticeKind, ShippingDriverNotice } from '../../../entities/logistics/shipping-driver-notice.entity';
import { RealtimeGateway } from '../../realtime/realtime.gateway';
export declare const DRIVER_NOTICE_EVENT = "driver:notice";
export interface NewDriverNotice {
    driverId: string;
    kind: DriverNoticeKind;
    message: string;
    shippingId?: string | null;
    salesOrderId?: string | null;
    createdBy?: string | null;
}
export declare class DriverNoticesService {
    private readonly repo;
    private readonly realtime;
    private readonly logger;
    constructor(repo: Repository<ShippingDriverNotice>, realtime: RealtimeGateway);
    notify(tenantId: string, notice: NewDriverNotice): Promise<void>;
    pending(tenantId: string, driverId: string): Promise<{
        id: string;
        kind: "stop_removed" | "stop_added" | "trip_removed" | "trip_assigned" | "trip_cancelled";
        message: string;
        shipping_id: string | null;
        sales_order_id: string | null;
        created_at: Date;
    }[]>;
    removedMessage(tenantId: string, driverId: string, shippingId: string): Promise<string | null>;
    acknowledge(tenantId: string, driverId: string, id: string): Promise<{
        ok: true;
    }>;
}
