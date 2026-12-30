import { DataSource, Repository } from 'typeorm';
import { Shipping } from '../../entities/logistics/shipping.entity';
import { LocationStatus, ShippingStop } from '../../entities/logistics/shipping-stop.entity';
import { Truck } from '../../entities/logistics/truck.entity';
import { Warehouse } from '../../entities/warehouse/warehouse.entity';
import { BillingBranch } from '../../entities/billing/billing-branch.entity';
import { User } from '../../entities/users/user.entity';
import { SalesOrder } from '../../entities/sales-orders/sales-order.entity';
import { CustomerAddress } from '../../entities/customers/customer-address.entity';
import { ControlDeskSettingsService } from '../realtime/control-desk-settings.service';
import { InventoryTransferService } from '../inventory/services/inventory-transfer.service';
import { ShippingDeliveryService } from './services/shipping-delivery.service';
import { DriverNoticesService } from './services/driver-notices.service';
import { AddShippingStopsDto, AddShippingTransfersDto, CreateShippingDto, PreviewShippingDto, QueryAvailableShippingOrdersDto, QueryShippingDto, ResolveOrdersDto, UpdateShippingCrewDto, UpdateShippingStatusDto } from './dto/shipping.dto';
export interface CustomerAddressOption {
    id: number;
    type: string | null;
    type_label: string;
    address_summary: string;
    is_primary: boolean;
    has_gps: boolean;
    latitude: number | null;
    longitude: number | null;
}
export declare class ShippingsService {
    private readonly shippingRepo;
    private readonly stopRepo;
    private readonly truckRepo;
    private readonly warehouseRepo;
    private readonly branchRepo;
    private readonly userRepo;
    private readonly soRepo;
    private readonly addressRepo;
    private readonly dataSource;
    private readonly transfers;
    private readonly delivery;
    private readonly notices;
    private readonly processRules;
    constructor(shippingRepo: Repository<Shipping>, stopRepo: Repository<ShippingStop>, truckRepo: Repository<Truck>, warehouseRepo: Repository<Warehouse>, branchRepo: Repository<BillingBranch>, userRepo: Repository<User>, soRepo: Repository<SalesOrder>, addressRepo: Repository<CustomerAddress>, dataSource: DataSource, transfers: InventoryTransferService, delivery: ShippingDeliveryService, notices: DriverNoticesService, processRules: ControlDeskSettingsService);
    preview(dto: PreviewShippingDto, tenantId: string): Promise<{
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
            location_status: LocationStatus;
            distance_from_previous_km: number | null;
        };
        orders: {
            label: string;
            sales_order_id: string;
            folio: string;
            customer_id: number | null;
            customer_name: string | null;
            stop_sequence: number;
            location_status: LocationStatus;
            delivery_latitude: number | null;
            delivery_longitude: number | null;
            address_summary: string | null;
            customer_address_id: number | null;
            address_type: string | null;
            customer_addresses: CustomerAddressOption[];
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
            location_status: LocationStatus;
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
            location_status: LocationStatus;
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
    create(dto: CreateShippingDto, tenantId: string, userId: string): Promise<Shipping & {
        delivery_progress: import("./services/shipping-delivery.service").ShippingDeliveryProgress;
        departure_documents: import("../delivery-billing/utils/delivery-gate.util").DepartureDocuments | null;
    }>;
    findAll(tenantId: string, query?: QueryShippingDto, userId?: string, unrestricted?: boolean): Promise<{
        data: Shipping[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
        hasNext: boolean;
        hasPrev: boolean;
    }>;
    findAvailableOrders(tenantId: string, query: QueryAvailableShippingOrdersDto): Promise<{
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
    findOne(id: string, tenantId: string): Promise<Shipping & {
        delivery_progress: import("./services/shipping-delivery.service").ShippingDeliveryProgress;
        departure_documents: import("../delivery-billing/utils/delivery-gate.util").DepartureDocuments | null;
    }>;
    setStopAddress(shippingId: string, salesOrderId: string, addressId: number, tenantId: string): Promise<Shipping & {
        delivery_progress: import("./services/shipping-delivery.service").ShippingDeliveryProgress;
        departure_documents: import("../delivery-billing/utils/delivery-gate.util").DepartureDocuments | null;
    }>;
    addStops(id: string, dto: AddShippingStopsDto, tenantId: string): Promise<Shipping & {
        delivery_progress: import("./services/shipping-delivery.service").ShippingDeliveryProgress;
        departure_documents: import("../delivery-billing/utils/delivery-gate.util").DepartureDocuments | null;
    }>;
    createPlanned(input: {
        shipping_date: string;
        truck_id: string;
        driver_id: string;
        billing_branch_id: string | null;
        notes?: string | null;
    }, tenantId: string, userId: string): Promise<string>;
    setPlannedDate(id: string, date: string, tenantId: string): Promise<void>;
    syncPlannedStops(id: string, orderIds: string[], tenantId: string): Promise<void>;
    markPlannedStopLoaded(id: string, salesOrderId: string, tenantId: string): Promise<boolean>;
    hasLoadedStops(id: string, tenantId: string): Promise<boolean>;
    private defaultBranchId;
    addTransfers(id: string, dto: AddShippingTransfersDto, tenantId: string): Promise<Shipping & {
        delivery_progress: import("./services/shipping-delivery.service").ShippingDeliveryProgress;
        departure_documents: import("../delivery-billing/utils/delivery-gate.util").DepartureDocuments | null;
    }>;
    recalculateDistance(id: string, tenantId: string): Promise<Shipping & {
        delivery_progress: import("./services/shipping-delivery.service").ShippingDeliveryProgress;
        departure_documents: import("../delivery-billing/utils/delivery-gate.util").DepartureDocuments | null;
    }>;
    updateCrew(id: string, dto: UpdateShippingCrewDto, tenantId: string, userId?: string): Promise<Shipping & {
        delivery_progress: import("./services/shipping-delivery.service").ShippingDeliveryProgress;
        departure_documents: import("../delivery-billing/utils/delivery-gate.util").DepartureDocuments | null;
    }>;
    updateStatus(id: string, dto: UpdateShippingStatusDto, tenantId: string, userId: string): Promise<Shipping & {
        delivery_progress: import("./services/shipping-delivery.service").ShippingDeliveryProgress;
        departure_documents: import("../delivery-billing/utils/delivery-gate.util").DepartureDocuments | null;
    }>;
    resolveOrders(dto: ResolveOrdersDto, tenantId: string): Promise<{
        orders: {
            sales_order_id: string;
            found: boolean;
            folio?: string;
            customer_name?: string | null;
            customer_address_id?: number | null;
            location_status: LocationStatus | string;
            delivery_latitude?: number | null;
            delivery_longitude?: number | null;
            address_summary?: string | null;
        }[];
        missing_location_count: number;
    }>;
    getShippingSummaryForOrder(salesOrderId: string, tenantId: string): Promise<{
        has_shipping: boolean;
        shipping_id: null;
        status: null;
        driver_name: null;
        truck_name: null;
        stop_sequence: null;
        route_summary: null;
        delivery?: undefined;
    } | {
        has_shipping: boolean;
        shipping_id: string;
        status: "Cancelado" | "En Ruta" | "Creado" | "Completado";
        delivery: {
            reported_status: "delivered" | "partial" | "not_delivered" | null;
            reason: "missing" | "other" | "customer_rejected_good" | "damaged" | "customer_absent" | null;
            notes: string | null;
            reported_at: Date | null;
            approved_status: "delivered" | "partial" | "not_delivered" | null;
            approved_at: Date | null;
            lines: {
                sales_order_detail_id: string;
                ordered_quantity: number;
                delivered_quantity: number | null;
                returned_good_quantity: number | null;
                returned_damaged_quantity: number | null;
            }[];
        };
        driver_name: string | null;
        truck_name: string | null;
        stop_sequence: number;
        route_summary: {
            distance_km: number | null;
            stops_count: number;
        };
    }>;
    private warehousePlace;
    private joinPlace;
    private coord;
    private attachTransferView;
    private distanceWithTransfers;
    private buildStopDistances;
    private resolveStops;
    private resolveAddressForOrder;
    private addressSelection;
    private loadActiveAddresses;
    private attachCustomerAddresses;
    private toAddressOption;
    private addressTypeLabel;
    private sortStopsByDistanceFromOrigin;
    private buildPreviewResponse;
    private addressSummary;
    private customerName;
    private originFromBranch;
    private originFromWarehouse;
    private getOriginBranch;
    private getRouteOriginFromBranch;
    private getRouteOriginFromShipping;
    private assertCrewNotInRoute;
    private carrierFromTruck;
    private resolveCrewDriver;
    private getActiveTruck;
    listDrivers(tenantId: string, userId?: string, billingBranchId?: string, unrestricted?: boolean): Promise<{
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
            active_shipping_status: "Cancelado" | "En Ruta" | "Creado" | "Completado" | null;
            active_shipping_date: string | null;
            active_shipping_truck_name: string | null;
        }[];
    }>;
    private activeShippingByDriver;
    private shippingDay;
    private applyInvolvedBranch;
    private getDriver;
}
