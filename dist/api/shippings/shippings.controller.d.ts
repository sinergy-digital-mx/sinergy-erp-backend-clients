import { ShippingsService } from './shippings.service';
import { CartaPorteService } from './services/carta-porte.service';
import { CartaPortePdfService } from './services/carta-porte-pdf.service';
import { ShippingDriversService } from './services/shipping-drivers.service';
import { ShippingStopMoveService } from './services/shipping-stop-move.service';
import { CreateDriverDto } from './dto/create-driver.dto';
import { AddShippingStopsDto, AddShippingTransfersDto, CreateShippingDto, MoveShippingStopDto, PreviewShippingDto, QueryAvailableShippingOrdersDto, QueryDriversDto, QueryShippingDto, ResolveOrdersDto, SetShippingStopAddressDto, StampCartaPorteDto, UpdateShippingCrewDto, UpdateShippingStatusDto } from './dto/shipping.dto';
export declare class ShippingsController {
    private readonly service;
    private readonly cartaPorte;
    private readonly cartaPortePdf;
    private readonly drivers;
    private readonly stopMove;
    constructor(service: ShippingsService, cartaPorte: CartaPorteService, cartaPortePdf: CartaPortePdfService, drivers: ShippingDriversService, stopMove: ShippingStopMoveService);
    preview(dto: PreviewShippingDto, req: any): Promise<{
        origin: {
            label: string;
            billing_branch_id: string | null;
            fiscal_configuration_id: string | null;
            warehouse_id: string | null;
            name: string;
            street: string | null;
            city: string | null;
            state: string | null;
            zip_code: string | null;
            country: string | null;
            address_summary: string;
            latitude: number | null;
            longitude: number | null;
            location_status: import("../../entities/logistics/shipping-stop.entity").LocationStatus;
            distance_from_previous_km: number | null;
        };
        orders: {
            label: string;
            sales_order_id: string;
            folio: string;
            customer_id: number | null;
            customer_name: string | null;
            stop_sequence: number;
            location_status: import("../../entities/logistics/shipping-stop.entity").LocationStatus;
            delivery_latitude: number | null;
            delivery_longitude: number | null;
            address_summary: string | null;
            customer_address_id: number | null;
            address_type: string | null;
            customer_addresses: import("./shippings.service").CustomerAddressOption[];
            distance_from_previous_km: number | null;
            distance_from_origin_km: number | null;
        }[];
        route_points: ({
            label: string;
            kind: "stop";
            name: string | null;
            address_summary: string | null;
            latitude: number | null;
            longitude: number | null;
            location_status: import("../../entities/logistics/shipping-stop.entity").LocationStatus;
            distance_from_previous_km: number | null;
            billing_branch_id: null;
            warehouse_id: null;
            sales_order_id: string;
            customer_id: number | null;
            customer_address_id: number | null;
        } | {
            label: string;
            kind: "origin";
            name: string;
            address_summary: string;
            latitude: number | null;
            longitude: number | null;
            location_status: import("../../entities/logistics/shipping-stop.entity").LocationStatus;
            distance_from_previous_km: null;
            billing_branch_id: string | null;
            warehouse_id: string | null;
            sales_order_id: null;
            customer_id: null;
            customer_address_id: null;
        })[];
        estimated_distance_km: number | null;
        missing_location_count: number;
        origin_missing_location: boolean;
    }>;
    resolveOrders(dto: ResolveOrdersDto, req: any): Promise<{
        orders: {
            sales_order_id: string;
            found: boolean;
            folio?: string;
            customer_name?: string | null;
            customer_address_id?: number | null;
            location_status: import("../../entities/logistics/shipping-stop.entity").LocationStatus | string;
            delivery_latitude?: number | null;
            delivery_longitude?: number | null;
            address_summary?: string | null;
        }[];
        missing_location_count: number;
    }>;
    create(dto: CreateShippingDto, req: any): Promise<import("../../entities/logistics/shipping.entity").Shipping & {
        delivery_progress: import("./services/shipping-delivery.service").ShippingDeliveryProgress;
    }>;
    findAll(query: QueryShippingDto, req: any): Promise<{
        data: import("../../entities/logistics/shipping.entity").Shipping[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
        hasNext: boolean;
        hasPrev: boolean;
    }>;
    findAvailableOrders(query: QueryAvailableShippingOrdersDto, req: any): Promise<{
        data: {
            id: string;
            folio: string;
            general_status: string;
            payment_status: string;
            total: number;
            created_at: Date;
            fiscal_configuration_id: string;
            razon_social: string | null;
            billing_branch_id: string | null;
            sucursal: string | null;
            billing_branch: {
                id: string;
                code: string;
                city: string;
                state: string;
            } | null;
            customer_id: number;
            customer_name: string | null;
            customer: {
                id: number;
                name: string;
                lastname: string;
                company_name: string;
            } | null;
        }[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
        hasNext: boolean;
        hasPrev: boolean;
    }>;
    listDrivers(query: QueryDriversDto, req: any): Promise<{
        data: {
            id: string;
            email: string | null;
            first_name: string;
            last_name: string;
            phone: string;
            status: {
                id: number;
                code: string;
                name: string;
            } | null;
            status_id: number;
            is_driver: boolean;
            driver_license_number: string | null;
            driver_rfc: string | null;
            carta_porte_ready: boolean;
            carta_porte_missing: string[];
            active_shipping_id: string | null;
            active_shipping_folio: string | null;
            active_shipping_status: "Cancelado" | "Creado" | "En Ruta" | "Completado" | null;
            active_shipping_date: string | null;
            active_shipping_truck_name: string | null;
        }[];
    }>;
    createDriver(dto: CreateDriverDto, req: any): Promise<{
        assigned_warehouses: any;
        billing_branch_id: string | null;
        billing_branch: {
            id: string;
            code: string;
            address: string;
            city: string;
            state: string;
            country: string;
            postal_code: string;
            fiscal_configuration_id: string;
            fiscal_configuration: {
                id: string;
                razon_social: string;
                rfc: string;
            } | null;
        } | null;
        fiscal_configuration_id: string | null;
        primary_billing_branch_id: any;
        assigned_branches: any;
        can_switch_branch: boolean;
        has_all_branches_access: boolean;
        reports?: any;
        manager: {
            id: string;
            email: string | null;
            first_name: string;
            last_name: string;
        } | null;
        is_driver: boolean;
        driver_license_number: string | null;
        driver_rfc: string | null;
        carta_porte_ready: boolean;
        carta_porte_missing: string[];
        id: string;
        email: string | null;
        first_name: string;
        last_name: string;
        phone: string;
        status_id: number;
        status: import("../../entities/users/user-status.entity").UserStatus;
        language_code: string;
        last_login_at: Date | null;
        created_at: Date;
        is_pos_user: boolean;
        pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
        pos_user_code: number | null;
        pos_can_sell: boolean;
        pos_can_collect: boolean;
        is_employee: boolean;
        employee: any;
        is_manager: boolean;
        is_crm_admin: boolean;
    }>;
    findOne(id: string, req: any): Promise<import("../../entities/logistics/shipping.entity").Shipping & {
        delivery_progress: import("./services/shipping-delivery.service").ShippingDeliveryProgress;
    }>;
    stampCartaPorte(id: string, dto: StampCartaPorteDto, req: any): Promise<import("../../entities/logistics/shipping.entity").Shipping>;
    cartaPorteRoute(id: string, req: any): Promise<import("./services/carta-porte.service").CartaPorteRoute>;
    downloadCartaPortePdf(id: string, req: any, res: any): Promise<void>;
    setStopAddress(id: string, salesOrderId: string, dto: SetShippingStopAddressDto, req: any): Promise<import("../../entities/logistics/shipping.entity").Shipping & {
        delivery_progress: import("./services/shipping-delivery.service").ShippingDeliveryProgress;
    }>;
    moveStop(id: string, salesOrderId: string, dto: MoveShippingStopDto, req: any): Promise<import("../../entities/logistics/shipping.entity").Shipping & {
        delivery_progress: import("./services/shipping-delivery.service").ShippingDeliveryProgress;
    }>;
    addStops(id: string, dto: AddShippingStopsDto, req: any): Promise<import("../../entities/logistics/shipping.entity").Shipping & {
        delivery_progress: import("./services/shipping-delivery.service").ShippingDeliveryProgress;
    }>;
    addTransfers(id: string, dto: AddShippingTransfersDto, req: any): Promise<import("../../entities/logistics/shipping.entity").Shipping & {
        delivery_progress: import("./services/shipping-delivery.service").ShippingDeliveryProgress;
    }>;
    recalculate(id: string, req: any): Promise<import("../../entities/logistics/shipping.entity").Shipping & {
        delivery_progress: import("./services/shipping-delivery.service").ShippingDeliveryProgress;
    }>;
    updateCrew(id: string, dto: UpdateShippingCrewDto, req: any): Promise<import("../../entities/logistics/shipping.entity").Shipping & {
        delivery_progress: import("./services/shipping-delivery.service").ShippingDeliveryProgress;
    }>;
    updateStatus(id: string, dto: UpdateShippingStatusDto, req: any): Promise<import("../../entities/logistics/shipping.entity").Shipping & {
        delivery_progress: import("./services/shipping-delivery.service").ShippingDeliveryProgress;
    }>;
}
