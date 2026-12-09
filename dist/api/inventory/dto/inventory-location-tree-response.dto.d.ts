export declare class InventoryLocationWarehouseDto {
    id: string;
    name: string;
    status: string;
}
export declare class InventoryLocationBranchDto {
    id: string;
    name: string;
    status: number;
    warehouses: InventoryLocationWarehouseDto[];
}
export declare class InventoryLocationFiscalDto {
    id: string;
    razon_social: string;
    rfc: string;
    status: string;
    iva_enabled: boolean;
    ieps_enabled: boolean;
    multi_fiscal_transfers_enabled: boolean;
    is_default: boolean;
    branches: InventoryLocationBranchDto[];
}
export declare class InventoryLocationTreeResponseDto {
    data: InventoryLocationFiscalDto[];
}
