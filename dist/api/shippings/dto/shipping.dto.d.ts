export declare class ShippingOrderItemDto {
    sales_order_id: string;
    stop_sequence: number;
    customer_address_id?: number;
}
export declare class CreateShippingDto {
    shipping_date: string;
    driver_id: string;
    truck_id: string;
    billing_branch_id: string;
    notes?: string;
    orders?: ShippingOrderItemDto[];
    inventory_transfer_ids?: string[];
}
export declare class PreviewShippingDto {
    billing_branch_id: string;
    orders: ShippingOrderItemDto[];
}
export declare class AddShippingStopsDto {
    orders: ShippingOrderItemDto[];
}
export declare class AddShippingTransfersDto {
    inventory_transfer_ids: string[];
}
export declare class UpdateShippingStatusDto {
    status: string;
}
export declare class SetShippingStopAddressDto {
    customer_address_id: number;
}
export declare class ResolveOrdersDto {
    sales_order_ids: string[];
}
export declare class QueryDriversDto {
    billing_branch_id?: string;
}
export declare class QueryShippingDto {
    page?: number;
    limit?: number;
    status?: string;
    driver_id?: string;
    truck_id?: string;
    billing_branch_id?: string;
    involved_billing_branch_id?: string;
    involved_billing_branch_ids?: string;
    origin_warehouse_id?: string;
    date_from?: string;
    date_to?: string;
}
export declare class QueryAvailableShippingOrdersDto {
    billing_branch_id: string;
    fiscal_configuration_id?: string;
    search?: string;
    page?: number;
    limit?: number;
}
export declare class UpdateShippingCrewDto {
    driver_id: string;
    truck_id: string;
}
export declare class MoveShippingStopDto {
    target_shipping_id?: string | null;
}
export declare class StampCartaPorteDto {
    peso_bruto_kg: number;
    environment?: 'demo' | 'production';
    distances_km?: Record<string, number>;
}
