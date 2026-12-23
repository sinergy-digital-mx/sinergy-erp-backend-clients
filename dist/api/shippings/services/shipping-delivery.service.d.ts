import { Repository } from 'typeorm';
import { Shipping } from '../../../entities/logistics/shipping.entity';
import { ShippingStop, StopDeliveryReason, StopDeliveryStatus } from '../../../entities/logistics/shipping-stop.entity';
import { ShippingStopLine, ShippingStopLinePendingAction } from '../../../entities/logistics/shipping-stop-line.entity';
import { SalesOrderDetail } from '../../../entities/sales-orders/sales-order-detail.entity';
import { S3Service } from '../../../common/services/s3.service';
import { RealtimeGateway } from '../../realtime/realtime.gateway';
export declare const SHIPPING_DELIVERY_EVENT = "shipping:delivery-changed";
export interface ShippingDeliveryProgress {
    total: number;
    reported: number;
    delivered: number;
    partial: number;
    not_delivered: number;
    approved: number;
    pending_approval: number;
}
export interface DeliveryLineView {
    line_id: string | null;
    sales_order_detail_id: string;
    product_id: string;
    product_name: string;
    sku: string | null;
    uom_name: string | null;
    ordered_quantity: number;
    reported_delivered_quantity: number | null;
    reported_returned_quantity: number | null;
    reported_reason: StopDeliveryReason | null;
    reported_notes: string | null;
    delivered_quantity: number | null;
    returned_good_quantity: number | null;
    returned_damaged_quantity: number | null;
    restocked_quantity: number;
    waste_status: string | null;
    pending_action: ShippingStopLinePendingAction | null;
    approved_reason: string | null;
    approved_notes: string | null;
}
export interface DeliveryStopView {
    id: string;
    stop_sequence: number;
    sales_order_id: string;
    folio: string | null;
    redelivery_number: number | null;
    order_status: string | null;
    customer_name: string | null;
    customer_phone: string | null;
    address_summary: string | null;
    latitude: number | null;
    longitude: number | null;
    delivery_started_at: Date | null;
    delivery_receiver_name: string | null;
    delivery_status: StopDeliveryStatus | null;
    delivery_reason: StopDeliveryReason | null;
    delivery_notes: string | null;
    delivery_photo_url: string | null;
    delivery_signature_url: string | null;
    delivery_reported_at: Date | null;
    approved_status: StopDeliveryStatus | null;
    approval_notes: string | null;
    approved_at: Date | null;
    lines: DeliveryLineView[];
}
export interface DeliveryShipmentView {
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
    progress: ShippingDeliveryProgress;
    stops: DeliveryStopView[];
}
export declare function toQty(value: unknown): number;
export declare function effectiveStopStatus(stop: {
    delivery_status?: string | null;
    approved_status?: string | null;
}): StopDeliveryStatus | null;
export declare function emptyProgress(): ShippingDeliveryProgress;
export declare class ShippingDeliveryService {
    private readonly shippingRepo;
    private readonly stopRepo;
    private readonly lineRepo;
    private readonly detailRepo;
    private readonly s3;
    private readonly realtime;
    constructor(shippingRepo: Repository<Shipping>, stopRepo: Repository<ShippingStop>, lineRepo: Repository<ShippingStopLine>, detailRepo: Repository<SalesOrderDetail>, s3: S3Service, realtime: RealtimeGateway);
    progressByShipping(tenantId: string, shippingIds: string[]): Promise<Map<string, ShippingDeliveryProgress>>;
    progressFromStops(stops: Array<{
        delivery_status?: string | null;
        approved_status?: string | null;
    }>): ShippingDeliveryProgress;
    private accumulate;
    getShipmentView(shippingId: string, tenantId: string): Promise<DeliveryShipmentView>;
    private buildStopView;
    private signedUrl;
    emitChange(tenantId: string, shippingId: string, extra?: Record<string, unknown>): Promise<void>;
}
