export declare class ManualCajaItemDto {
    fiscal_configuration_id: string;
    manual_orders_to_caja: boolean;
    default_selection_assembly?: boolean | null;
    default_for_shipping?: boolean | null;
}
export declare class UpdateManualCajaSettingsDto {
    items: ManualCajaItemDto[];
}
