export declare class InventoryTransferLineResponseDto {
    id: string;
    product_id: string;
    product_name: string;
    product_sku: string;
    uom_id: string;
    uom_name: string;
    source_inventory_batch_id: string;
    source_batch_id: string;
    source_batch_number: string;
    destination_inventory_batch_id: string | null;
    destination_batch_id: string | null;
    destination_batch_number: string;
    quantity: string;
    quantity_received: string | null;
    quantity_returned: string | null;
    measure_label: string | null;
    created_at: Date;
}
export declare class InventoryTransferProductSummaryDto {
    product_id: string;
    product_name: string;
    product_sku: string;
    uom_id: string;
    uom_name: string;
    quantity: string;
    lines_count: number;
}
export declare class InventoryTransferWarehouseSummaryDto {
    id: string;
    name: string;
    code: string | null;
    billing_branch_id: string | null;
    billing_branch_code: string | null;
    billing_branch_city: string | null;
    billing_branch_state: string | null;
    fiscal_configuration_id: string | null;
    fiscal_razon_social: string | null;
    fiscal_rfc: string | null;
}
export declare class InventoryTransferUserSummaryDto {
    id: string;
    name: string;
    email: string;
}
export declare class InventoryTransferResponseDto {
    id: string;
    folio: string;
    product_id: string | null;
    product_name: string;
    product_sku: string;
    uom_id: string | null;
    uom_name: string;
    products: InventoryTransferProductSummaryDto[];
    products_count: number;
    source_warehouse: InventoryTransferWarehouseSummaryDto;
    destination_warehouse: InventoryTransferWarehouseSummaryDto;
    total_quantity: string;
    status: string;
    notes: string | null;
    reception_notes: string | null;
    received_at: Date | null;
    shipping_id: string | null;
    shipping_status: string | null;
    shipping_date: string | null;
    shipping_driver_name: string | null;
    shipping_truck_name: string | null;
    shipping_transfer_count: number | null;
    created_by_user: InventoryTransferUserSummaryDto;
    created_at: Date;
    lines: InventoryTransferLineResponseDto[];
}
export declare class InventoryTransferListResponseDto {
    data: InventoryTransferResponseDto[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}
