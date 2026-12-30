import { WarehouseControlService } from './warehouse-control.service';
import { PermissionService } from '../rbac/services/permission.service';
import { DispatchControlDeskJobDto, UpdateControlDeskSettingsDto, UpdateWarehouseStorageKindDto } from './dto/control-desk-process.dto';
import { QueryControlDeskBoardDto } from './dto/query-control-desk-board.dto';
import { AssignPositionDto } from './dto/assign-position.dto';
import { CompletePickTaskDto } from './dto/complete-pick-task.dto';
import { ReturnPickTaskDto } from './dto/return-pick-task.dto';
import { CorroborateSalesOrderDto } from './dto/corroborate-sales-order.dto';
import { CreateControlDeskPositionDto } from './dto/create-control-desk-position.dto';
import { UpdateControlDeskPositionDto } from './dto/update-control-desk-position.dto';
import { QueryControlDeskPositionsDto } from './dto/query-control-desk-positions.dto';
export declare class WarehouseControlController {
    private readonly service;
    private readonly permissionService;
    constructor(service: WarehouseControlService, permissionService: PermissionService);
    getBoard(query: QueryControlDeskBoardDto, req: any): Promise<{
        view: string;
        scope_label: string | null;
        assigned_warehouses: {
            id: string;
            name: string;
            code: string;
            billing_branch_id: string;
            billing_branch: {
                id: string;
                code: string;
                display_name: string;
            } | null;
        }[];
        billing_branches: {
            id: string;
            code: string;
            display_name: string;
        }[];
        billing_branch_id: string | null;
        settings: import("../realtime/control-desk-settings.service").ControlDeskSettings;
        planned_shipments: import("../planner/planner-week.util").PlannerShipmentCard[];
        stats: {
            warehouse: {
                pending: number;
                in_progress: number;
                picked_today: number;
            };
            in_desk: number;
            queue: number;
            created: number;
            created_peps: number;
            selecting: number;
            ready_to_ship: number;
            on_truck: number;
            released: number;
            picking: number;
            waiting_assembly: number;
            assembling: number;
            assembled: number;
            assembled_today: number;
            with_shortage: number;
            positions_free: number;
            positions_occupied: number;
        };
        positions: never[] | {
            id: string;
            code: string;
            name: string | null;
            row: number;
            col: number;
            sort_order: number;
            is_active: boolean;
            kind: "assembly" | "storage";
            occupied: boolean;
            job: {
                id: string;
                sales_order_id: string;
                folio: string;
                customer_name: string | null;
                customer_display_name: string | null;
                expected_delivery_date: Date;
                status: "cancelled" | "released" | "picking" | "waiting_assembly" | "assembling" | "assembled";
                has_shortage: boolean;
                assembly_started_at: Date | null;
                stored_at: Date | null;
                planned_shipment_id: string | null;
                created_at: Date;
                updated_at: Date;
                sales_order: {
                    id: string;
                    folio: string;
                    general_status: string;
                    expected_delivery_date: Date;
                    notes: string | null;
                    total: number;
                    created_at: Date;
                    customer_display_name: string | null;
                    customer: {
                        id: number;
                        name: string;
                        lastname: string;
                        display_name: string | null;
                        phone: string;
                        company_name: string;
                    } | null;
                } | null;
                billing_branch: {
                    id: string;
                    code: string;
                    display_name: string;
                } | null;
                position: {
                    id: string;
                    code: string;
                    name: string | null;
                    row: number;
                    col: number;
                    kind: "assembly" | "storage";
                } | null;
                progress: {
                    warehouses_done: number;
                    warehouses_total: number;
                };
                tasks: {
                    id: string;
                    status: "pending" | "short" | "cancelled" | "in_progress" | "picked";
                    warehouse: {
                        id: string;
                        name: string;
                        code: string;
                        storage_kind: string | null;
                    } | null;
                    started_at: Date | null;
                    completed_at: Date | null;
                    return_note: string | null;
                    returned_at: Date | null;
                    return_count: number;
                    started_by_user: {
                        id: string;
                        first_name: string;
                        last_name: string;
                        pos_user_code: number | null;
                        pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
                    } | null;
                    completed_by_user: {
                        id: string;
                        first_name: string;
                        last_name: string;
                        pos_user_code: number | null;
                        pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
                    } | null;
                    lines_count: number;
                    quantity_requested_total: number;
                    lines: {
                        id: string;
                        sales_order_detail_id: string;
                        product_id: string;
                        product_name: string;
                        product_sku: string;
                        quantity: number;
                        quantity_picked: number;
                        uom_name: string;
                        weighed: boolean;
                        open_quantity: boolean;
                        uom_factor: number;
                        verify_issue: string | null;
                        verify_qty: number | null;
                        quantity_base_requested: number;
                        quantity_base_picked: number;
                        quantity_base_missing: number;
                        status: "pending" | "short" | "cancelled" | "picked";
                    }[];
                }[];
                pick_tasks: {
                    id: string;
                    status: "pending" | "short" | "cancelled" | "in_progress" | "picked";
                    warehouse: {
                        id: string;
                        name: string;
                        code: string;
                        storage_kind: string | null;
                    } | null;
                    started_at: Date | null;
                    completed_at: Date | null;
                    return_note: string | null;
                    returned_at: Date | null;
                    return_count: number;
                    started_by_user: {
                        id: string;
                        first_name: string;
                        last_name: string;
                        pos_user_code: number | null;
                        pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
                    } | null;
                    completed_by_user: {
                        id: string;
                        first_name: string;
                        last_name: string;
                        pos_user_code: number | null;
                        pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
                    } | null;
                    lines_count: number;
                    quantity_requested_total: number;
                    lines: {
                        id: string;
                        sales_order_detail_id: string;
                        product_id: string;
                        product_name: string;
                        product_sku: string;
                        quantity: number;
                        quantity_picked: number;
                        uom_name: string;
                        weighed: boolean;
                        open_quantity: boolean;
                        uom_factor: number;
                        verify_issue: string | null;
                        verify_qty: number | null;
                        quantity_base_requested: number;
                        quantity_base_picked: number;
                        quantity_base_missing: number;
                        status: "pending" | "short" | "cancelled" | "picked";
                    }[];
                }[];
                missing: {
                    warehouse_id: string | null;
                    warehouse_name: string | null;
                    product_name: string;
                    product_sku: string;
                    quantity_base_missing: number;
                }[];
            } | null;
        }[];
        queue: {
            id: string;
            sales_order_id: string;
            folio: string;
            customer_name: string | null;
            customer_display_name: string | null;
            expected_delivery_date: Date;
            status: "cancelled" | "released" | "picking" | "waiting_assembly" | "assembling" | "assembled";
            has_shortage: boolean;
            assembly_started_at: Date | null;
            stored_at: Date | null;
            planned_shipment_id: string | null;
            created_at: Date;
            updated_at: Date;
            sales_order: {
                id: string;
                folio: string;
                general_status: string;
                expected_delivery_date: Date;
                notes: string | null;
                total: number;
                created_at: Date;
                customer_display_name: string | null;
                customer: {
                    id: number;
                    name: string;
                    lastname: string;
                    display_name: string | null;
                    phone: string;
                    company_name: string;
                } | null;
            } | null;
            billing_branch: {
                id: string;
                code: string;
                display_name: string;
            } | null;
            position: {
                id: string;
                code: string;
                name: string | null;
                row: number;
                col: number;
                kind: "assembly" | "storage";
            } | null;
            progress: {
                warehouses_done: number;
                warehouses_total: number;
            };
            tasks: {
                id: string;
                status: "pending" | "short" | "cancelled" | "in_progress" | "picked";
                warehouse: {
                    id: string;
                    name: string;
                    code: string;
                    storage_kind: string | null;
                } | null;
                started_at: Date | null;
                completed_at: Date | null;
                return_note: string | null;
                returned_at: Date | null;
                return_count: number;
                started_by_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                completed_by_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                lines_count: number;
                quantity_requested_total: number;
                lines: {
                    id: string;
                    sales_order_detail_id: string;
                    product_id: string;
                    product_name: string;
                    product_sku: string;
                    quantity: number;
                    quantity_picked: number;
                    uom_name: string;
                    weighed: boolean;
                    open_quantity: boolean;
                    uom_factor: number;
                    verify_issue: string | null;
                    verify_qty: number | null;
                    quantity_base_requested: number;
                    quantity_base_picked: number;
                    quantity_base_missing: number;
                    status: "pending" | "short" | "cancelled" | "picked";
                }[];
            }[];
            pick_tasks: {
                id: string;
                status: "pending" | "short" | "cancelled" | "in_progress" | "picked";
                warehouse: {
                    id: string;
                    name: string;
                    code: string;
                    storage_kind: string | null;
                } | null;
                started_at: Date | null;
                completed_at: Date | null;
                return_note: string | null;
                returned_at: Date | null;
                return_count: number;
                started_by_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                completed_by_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                lines_count: number;
                quantity_requested_total: number;
                lines: {
                    id: string;
                    sales_order_detail_id: string;
                    product_id: string;
                    product_name: string;
                    product_sku: string;
                    quantity: number;
                    quantity_picked: number;
                    uom_name: string;
                    weighed: boolean;
                    open_quantity: boolean;
                    uom_factor: number;
                    verify_issue: string | null;
                    verify_qty: number | null;
                    quantity_base_requested: number;
                    quantity_base_picked: number;
                    quantity_base_missing: number;
                    status: "pending" | "short" | "cancelled" | "picked";
                }[];
            }[];
            missing: {
                warehouse_id: string | null;
                warehouse_name: string | null;
                product_name: string;
                product_sku: string;
                quantity_base_missing: number;
            }[];
        }[];
        jobs: {
            id: string;
            sales_order_id: string;
            folio: string;
            customer_name: string | null;
            customer_display_name: string | null;
            expected_delivery_date: Date;
            status: "cancelled" | "released" | "picking" | "waiting_assembly" | "assembling" | "assembled";
            has_shortage: boolean;
            assembly_started_at: Date | null;
            stored_at: Date | null;
            planned_shipment_id: string | null;
            created_at: Date;
            updated_at: Date;
            sales_order: {
                id: string;
                folio: string;
                general_status: string;
                expected_delivery_date: Date;
                notes: string | null;
                total: number;
                created_at: Date;
                customer_display_name: string | null;
                customer: {
                    id: number;
                    name: string;
                    lastname: string;
                    display_name: string | null;
                    phone: string;
                    company_name: string;
                } | null;
            } | null;
            billing_branch: {
                id: string;
                code: string;
                display_name: string;
            } | null;
            position: {
                id: string;
                code: string;
                name: string | null;
                row: number;
                col: number;
                kind: "assembly" | "storage";
            } | null;
            progress: {
                warehouses_done: number;
                warehouses_total: number;
            };
            tasks: {
                id: string;
                status: "pending" | "short" | "cancelled" | "in_progress" | "picked";
                warehouse: {
                    id: string;
                    name: string;
                    code: string;
                    storage_kind: string | null;
                } | null;
                started_at: Date | null;
                completed_at: Date | null;
                return_note: string | null;
                returned_at: Date | null;
                return_count: number;
                started_by_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                completed_by_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                lines_count: number;
                quantity_requested_total: number;
                lines: {
                    id: string;
                    sales_order_detail_id: string;
                    product_id: string;
                    product_name: string;
                    product_sku: string;
                    quantity: number;
                    quantity_picked: number;
                    uom_name: string;
                    weighed: boolean;
                    open_quantity: boolean;
                    uom_factor: number;
                    verify_issue: string | null;
                    verify_qty: number | null;
                    quantity_base_requested: number;
                    quantity_base_picked: number;
                    quantity_base_missing: number;
                    status: "pending" | "short" | "cancelled" | "picked";
                }[];
            }[];
            pick_tasks: {
                id: string;
                status: "pending" | "short" | "cancelled" | "in_progress" | "picked";
                warehouse: {
                    id: string;
                    name: string;
                    code: string;
                    storage_kind: string | null;
                } | null;
                started_at: Date | null;
                completed_at: Date | null;
                return_note: string | null;
                returned_at: Date | null;
                return_count: number;
                started_by_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                completed_by_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                lines_count: number;
                quantity_requested_total: number;
                lines: {
                    id: string;
                    sales_order_detail_id: string;
                    product_id: string;
                    product_name: string;
                    product_sku: string;
                    quantity: number;
                    quantity_picked: number;
                    uom_name: string;
                    weighed: boolean;
                    open_quantity: boolean;
                    uom_factor: number;
                    verify_issue: string | null;
                    verify_qty: number | null;
                    quantity_base_requested: number;
                    quantity_base_picked: number;
                    quantity_base_missing: number;
                    status: "pending" | "short" | "cancelled" | "picked";
                }[];
            }[];
            missing: {
                warehouse_id: string | null;
                warehouse_name: string | null;
                product_name: string;
                product_sku: string;
                quantity_base_missing: number;
            }[];
        }[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    }>;
    getStats(query: QueryControlDeskBoardDto, req: any): Promise<{
        view: string;
        scope_label: string | null;
        assigned_warehouses: {
            id: string;
            name: string;
            code: string;
            billing_branch_id: string;
            billing_branch: {
                id: string;
                code: string;
                display_name: string;
            } | null;
        }[];
        billing_branches: {
            id: string;
            code: string;
            display_name: string;
        }[];
        billing_branch_id: string | null;
        stats: {
            warehouse: {
                pending: number;
                in_progress: number;
                picked_today: number;
            };
            in_desk: number;
            queue: number;
            created: number;
            created_peps: number;
            selecting: number;
            ready_to_ship: number;
            on_truck: number;
            released: number;
            picking: number;
            waiting_assembly: number;
            assembling: number;
            assembled: number;
            assembled_today: number;
            with_shortage: number;
            positions_free: number;
            positions_occupied: number;
        };
    }>;
    listPositions(query: QueryControlDeskPositionsDto, req: any): Promise<{
        id: string;
        code: string;
        name: string | null;
        row: number;
        col: number;
        sort_order: number;
        is_active: boolean;
        kind: "assembly" | "storage";
        occupied: boolean;
        job: {
            id: string;
            sales_order_id: string;
            folio: string;
            customer_name: string | null;
            customer_display_name: string | null;
            expected_delivery_date: Date;
            status: "cancelled" | "released" | "picking" | "waiting_assembly" | "assembling" | "assembled";
            has_shortage: boolean;
            assembly_started_at: Date | null;
            stored_at: Date | null;
            planned_shipment_id: string | null;
            created_at: Date;
            updated_at: Date;
            sales_order: {
                id: string;
                folio: string;
                general_status: string;
                expected_delivery_date: Date;
                notes: string | null;
                total: number;
                created_at: Date;
                customer_display_name: string | null;
                customer: {
                    id: number;
                    name: string;
                    lastname: string;
                    display_name: string | null;
                    phone: string;
                    company_name: string;
                } | null;
            } | null;
            billing_branch: {
                id: string;
                code: string;
                display_name: string;
            } | null;
            position: {
                id: string;
                code: string;
                name: string | null;
                row: number;
                col: number;
                kind: "assembly" | "storage";
            } | null;
            progress: {
                warehouses_done: number;
                warehouses_total: number;
            };
            tasks: {
                id: string;
                status: "pending" | "short" | "cancelled" | "in_progress" | "picked";
                warehouse: {
                    id: string;
                    name: string;
                    code: string;
                    storage_kind: string | null;
                } | null;
                started_at: Date | null;
                completed_at: Date | null;
                return_note: string | null;
                returned_at: Date | null;
                return_count: number;
                started_by_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                completed_by_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                lines_count: number;
                quantity_requested_total: number;
                lines: {
                    id: string;
                    sales_order_detail_id: string;
                    product_id: string;
                    product_name: string;
                    product_sku: string;
                    quantity: number;
                    quantity_picked: number;
                    uom_name: string;
                    weighed: boolean;
                    open_quantity: boolean;
                    uom_factor: number;
                    verify_issue: string | null;
                    verify_qty: number | null;
                    quantity_base_requested: number;
                    quantity_base_picked: number;
                    quantity_base_missing: number;
                    status: "pending" | "short" | "cancelled" | "picked";
                }[];
            }[];
            pick_tasks: {
                id: string;
                status: "pending" | "short" | "cancelled" | "in_progress" | "picked";
                warehouse: {
                    id: string;
                    name: string;
                    code: string;
                    storage_kind: string | null;
                } | null;
                started_at: Date | null;
                completed_at: Date | null;
                return_note: string | null;
                returned_at: Date | null;
                return_count: number;
                started_by_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                completed_by_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                lines_count: number;
                quantity_requested_total: number;
                lines: {
                    id: string;
                    sales_order_detail_id: string;
                    product_id: string;
                    product_name: string;
                    product_sku: string;
                    quantity: number;
                    quantity_picked: number;
                    uom_name: string;
                    weighed: boolean;
                    open_quantity: boolean;
                    uom_factor: number;
                    verify_issue: string | null;
                    verify_qty: number | null;
                    quantity_base_requested: number;
                    quantity_base_picked: number;
                    quantity_base_missing: number;
                    status: "pending" | "short" | "cancelled" | "picked";
                }[];
            }[];
            missing: {
                warehouse_id: string | null;
                warehouse_name: string | null;
                product_name: string;
                product_sku: string;
                quantity_base_missing: number;
            }[];
        } | null;
    }[]>;
    createPosition(dto: CreateControlDeskPositionDto, req: any): Promise<import("../../entities/control-desk").ControlDeskPosition>;
    updatePosition(positionId: string, dto: UpdateControlDeskPositionDto, req: any): Promise<import("../../entities/control-desk").ControlDeskPosition>;
    deletePosition(positionId: string, req: any): Promise<{
        id: string;
        deleted: boolean;
    }>;
    getSettings(req: any): Promise<import("../realtime/control-desk-settings.service").ControlDeskSettings>;
    updateSettings(dto: UpdateControlDeskSettingsDto, req: any): Promise<import("../realtime/control-desk-settings.service").ControlDeskSettings>;
    listWarehouses(billingBranchId: string, req: any): Promise<{
        id: string;
        name: string;
        code: string;
        prefix: string | null;
        billing_branch_id: string;
        storage_kind: string | null;
    }[]>;
    updateWarehouseKind(warehouseId: string, dto: UpdateWarehouseStorageKindDto, req: any): Promise<{
        id: string;
        name: string;
        code: string;
        prefix: string | null;
        storage_kind: string | null;
    }>;
    findOne(jobId: string, req: any): Promise<{
        id: string;
        sales_order_id: string;
        folio: string;
        customer_name: string | null;
        customer_display_name: string | null;
        expected_delivery_date: Date;
        status: "cancelled" | "released" | "picking" | "waiting_assembly" | "assembling" | "assembled";
        has_shortage: boolean;
        assembly_started_at: Date | null;
        stored_at: Date | null;
        planned_shipment_id: string | null;
        created_at: Date;
        updated_at: Date;
        sales_order: {
            id: string;
            folio: string;
            general_status: string;
            expected_delivery_date: Date;
            notes: string | null;
            total: number;
            created_at: Date;
            customer_display_name: string | null;
            customer: {
                id: number;
                name: string;
                lastname: string;
                display_name: string | null;
                phone: string;
                company_name: string;
            } | null;
        } | null;
        billing_branch: {
            id: string;
            code: string;
            display_name: string;
        } | null;
        position: {
            id: string;
            code: string;
            name: string | null;
            row: number;
            col: number;
            kind: "assembly" | "storage";
        } | null;
        progress: {
            warehouses_done: number;
            warehouses_total: number;
        };
        tasks: {
            id: string;
            status: "pending" | "short" | "cancelled" | "in_progress" | "picked";
            warehouse: {
                id: string;
                name: string;
                code: string;
                storage_kind: string | null;
            } | null;
            started_at: Date | null;
            completed_at: Date | null;
            return_note: string | null;
            returned_at: Date | null;
            return_count: number;
            started_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            completed_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            lines_count: number;
            quantity_requested_total: number;
            lines: {
                id: string;
                sales_order_detail_id: string;
                product_id: string;
                product_name: string;
                product_sku: string;
                quantity: number;
                quantity_picked: number;
                uom_name: string;
                weighed: boolean;
                open_quantity: boolean;
                uom_factor: number;
                verify_issue: string | null;
                verify_qty: number | null;
                quantity_base_requested: number;
                quantity_base_picked: number;
                quantity_base_missing: number;
                status: "pending" | "short" | "cancelled" | "picked";
            }[];
        }[];
        pick_tasks: {
            id: string;
            status: "pending" | "short" | "cancelled" | "in_progress" | "picked";
            warehouse: {
                id: string;
                name: string;
                code: string;
                storage_kind: string | null;
            } | null;
            started_at: Date | null;
            completed_at: Date | null;
            return_note: string | null;
            returned_at: Date | null;
            return_count: number;
            started_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            completed_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            lines_count: number;
            quantity_requested_total: number;
            lines: {
                id: string;
                sales_order_detail_id: string;
                product_id: string;
                product_name: string;
                product_sku: string;
                quantity: number;
                quantity_picked: number;
                uom_name: string;
                weighed: boolean;
                open_quantity: boolean;
                uom_factor: number;
                verify_issue: string | null;
                verify_qty: number | null;
                quantity_base_requested: number;
                quantity_base_picked: number;
                quantity_base_missing: number;
                status: "pending" | "short" | "cancelled" | "picked";
            }[];
        }[];
        missing: {
            warehouse_id: string | null;
            warehouse_name: string | null;
            product_name: string;
            product_sku: string;
            quantity_base_missing: number;
        }[];
    }>;
    clearPosition(jobId: string, req: any): Promise<{
        id: string;
        sales_order_id: string;
        folio: string;
        customer_name: string | null;
        customer_display_name: string | null;
        expected_delivery_date: Date;
        status: "cancelled" | "released" | "picking" | "waiting_assembly" | "assembling" | "assembled";
        has_shortage: boolean;
        assembly_started_at: Date | null;
        stored_at: Date | null;
        planned_shipment_id: string | null;
        created_at: Date;
        updated_at: Date;
        sales_order: {
            id: string;
            folio: string;
            general_status: string;
            expected_delivery_date: Date;
            notes: string | null;
            total: number;
            created_at: Date;
            customer_display_name: string | null;
            customer: {
                id: number;
                name: string;
                lastname: string;
                display_name: string | null;
                phone: string;
                company_name: string;
            } | null;
        } | null;
        billing_branch: {
            id: string;
            code: string;
            display_name: string;
        } | null;
        position: {
            id: string;
            code: string;
            name: string | null;
            row: number;
            col: number;
            kind: "assembly" | "storage";
        } | null;
        progress: {
            warehouses_done: number;
            warehouses_total: number;
        };
        tasks: {
            id: string;
            status: "pending" | "short" | "cancelled" | "in_progress" | "picked";
            warehouse: {
                id: string;
                name: string;
                code: string;
                storage_kind: string | null;
            } | null;
            started_at: Date | null;
            completed_at: Date | null;
            return_note: string | null;
            returned_at: Date | null;
            return_count: number;
            started_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            completed_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            lines_count: number;
            quantity_requested_total: number;
            lines: {
                id: string;
                sales_order_detail_id: string;
                product_id: string;
                product_name: string;
                product_sku: string;
                quantity: number;
                quantity_picked: number;
                uom_name: string;
                weighed: boolean;
                open_quantity: boolean;
                uom_factor: number;
                verify_issue: string | null;
                verify_qty: number | null;
                quantity_base_requested: number;
                quantity_base_picked: number;
                quantity_base_missing: number;
                status: "pending" | "short" | "cancelled" | "picked";
            }[];
        }[];
        pick_tasks: {
            id: string;
            status: "pending" | "short" | "cancelled" | "in_progress" | "picked";
            warehouse: {
                id: string;
                name: string;
                code: string;
                storage_kind: string | null;
            } | null;
            started_at: Date | null;
            completed_at: Date | null;
            return_note: string | null;
            returned_at: Date | null;
            return_count: number;
            started_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            completed_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            lines_count: number;
            quantity_requested_total: number;
            lines: {
                id: string;
                sales_order_detail_id: string;
                product_id: string;
                product_name: string;
                product_sku: string;
                quantity: number;
                quantity_picked: number;
                uom_name: string;
                weighed: boolean;
                open_quantity: boolean;
                uom_factor: number;
                verify_issue: string | null;
                verify_qty: number | null;
                quantity_base_requested: number;
                quantity_base_picked: number;
                quantity_base_missing: number;
                status: "pending" | "short" | "cancelled" | "picked";
            }[];
        }[];
        missing: {
            warehouse_id: string | null;
            warehouse_name: string | null;
            product_name: string;
            product_sku: string;
            quantity_base_missing: number;
        }[];
    }>;
    assignPosition(jobId: string, dto: AssignPositionDto, req: any): Promise<{
        id: string;
        sales_order_id: string;
        folio: string;
        customer_name: string | null;
        customer_display_name: string | null;
        expected_delivery_date: Date;
        status: "cancelled" | "released" | "picking" | "waiting_assembly" | "assembling" | "assembled";
        has_shortage: boolean;
        assembly_started_at: Date | null;
        stored_at: Date | null;
        planned_shipment_id: string | null;
        created_at: Date;
        updated_at: Date;
        sales_order: {
            id: string;
            folio: string;
            general_status: string;
            expected_delivery_date: Date;
            notes: string | null;
            total: number;
            created_at: Date;
            customer_display_name: string | null;
            customer: {
                id: number;
                name: string;
                lastname: string;
                display_name: string | null;
                phone: string;
                company_name: string;
            } | null;
        } | null;
        billing_branch: {
            id: string;
            code: string;
            display_name: string;
        } | null;
        position: {
            id: string;
            code: string;
            name: string | null;
            row: number;
            col: number;
            kind: "assembly" | "storage";
        } | null;
        progress: {
            warehouses_done: number;
            warehouses_total: number;
        };
        tasks: {
            id: string;
            status: "pending" | "short" | "cancelled" | "in_progress" | "picked";
            warehouse: {
                id: string;
                name: string;
                code: string;
                storage_kind: string | null;
            } | null;
            started_at: Date | null;
            completed_at: Date | null;
            return_note: string | null;
            returned_at: Date | null;
            return_count: number;
            started_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            completed_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            lines_count: number;
            quantity_requested_total: number;
            lines: {
                id: string;
                sales_order_detail_id: string;
                product_id: string;
                product_name: string;
                product_sku: string;
                quantity: number;
                quantity_picked: number;
                uom_name: string;
                weighed: boolean;
                open_quantity: boolean;
                uom_factor: number;
                verify_issue: string | null;
                verify_qty: number | null;
                quantity_base_requested: number;
                quantity_base_picked: number;
                quantity_base_missing: number;
                status: "pending" | "short" | "cancelled" | "picked";
            }[];
        }[];
        pick_tasks: {
            id: string;
            status: "pending" | "short" | "cancelled" | "in_progress" | "picked";
            warehouse: {
                id: string;
                name: string;
                code: string;
                storage_kind: string | null;
            } | null;
            started_at: Date | null;
            completed_at: Date | null;
            return_note: string | null;
            returned_at: Date | null;
            return_count: number;
            started_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            completed_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            lines_count: number;
            quantity_requested_total: number;
            lines: {
                id: string;
                sales_order_detail_id: string;
                product_id: string;
                product_name: string;
                product_sku: string;
                quantity: number;
                quantity_picked: number;
                uom_name: string;
                weighed: boolean;
                open_quantity: boolean;
                uom_factor: number;
                verify_issue: string | null;
                verify_qty: number | null;
                quantity_base_requested: number;
                quantity_base_picked: number;
                quantity_base_missing: number;
                status: "pending" | "short" | "cancelled" | "picked";
            }[];
        }[];
        missing: {
            warehouse_id: string | null;
            warehouse_name: string | null;
            product_name: string;
            product_sku: string;
            quantity_base_missing: number;
        }[];
    }>;
    startTask(jobId: string, taskId: string, req: any): Promise<{
        id: string;
        sales_order_id: string;
        folio: string;
        customer_name: string | null;
        customer_display_name: string | null;
        expected_delivery_date: Date;
        status: "cancelled" | "released" | "picking" | "waiting_assembly" | "assembling" | "assembled";
        has_shortage: boolean;
        assembly_started_at: Date | null;
        stored_at: Date | null;
        planned_shipment_id: string | null;
        created_at: Date;
        updated_at: Date;
        sales_order: {
            id: string;
            folio: string;
            general_status: string;
            expected_delivery_date: Date;
            notes: string | null;
            total: number;
            created_at: Date;
            customer_display_name: string | null;
            customer: {
                id: number;
                name: string;
                lastname: string;
                display_name: string | null;
                phone: string;
                company_name: string;
            } | null;
        } | null;
        billing_branch: {
            id: string;
            code: string;
            display_name: string;
        } | null;
        position: {
            id: string;
            code: string;
            name: string | null;
            row: number;
            col: number;
            kind: "assembly" | "storage";
        } | null;
        progress: {
            warehouses_done: number;
            warehouses_total: number;
        };
        tasks: {
            id: string;
            status: "pending" | "short" | "cancelled" | "in_progress" | "picked";
            warehouse: {
                id: string;
                name: string;
                code: string;
                storage_kind: string | null;
            } | null;
            started_at: Date | null;
            completed_at: Date | null;
            return_note: string | null;
            returned_at: Date | null;
            return_count: number;
            started_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            completed_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            lines_count: number;
            quantity_requested_total: number;
            lines: {
                id: string;
                sales_order_detail_id: string;
                product_id: string;
                product_name: string;
                product_sku: string;
                quantity: number;
                quantity_picked: number;
                uom_name: string;
                weighed: boolean;
                open_quantity: boolean;
                uom_factor: number;
                verify_issue: string | null;
                verify_qty: number | null;
                quantity_base_requested: number;
                quantity_base_picked: number;
                quantity_base_missing: number;
                status: "pending" | "short" | "cancelled" | "picked";
            }[];
        }[];
        pick_tasks: {
            id: string;
            status: "pending" | "short" | "cancelled" | "in_progress" | "picked";
            warehouse: {
                id: string;
                name: string;
                code: string;
                storage_kind: string | null;
            } | null;
            started_at: Date | null;
            completed_at: Date | null;
            return_note: string | null;
            returned_at: Date | null;
            return_count: number;
            started_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            completed_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            lines_count: number;
            quantity_requested_total: number;
            lines: {
                id: string;
                sales_order_detail_id: string;
                product_id: string;
                product_name: string;
                product_sku: string;
                quantity: number;
                quantity_picked: number;
                uom_name: string;
                weighed: boolean;
                open_quantity: boolean;
                uom_factor: number;
                verify_issue: string | null;
                verify_qty: number | null;
                quantity_base_requested: number;
                quantity_base_picked: number;
                quantity_base_missing: number;
                status: "pending" | "short" | "cancelled" | "picked";
            }[];
        }[];
        missing: {
            warehouse_id: string | null;
            warehouse_name: string | null;
            product_name: string;
            product_sku: string;
            quantity_base_missing: number;
        }[];
    }>;
    completeTask(jobId: string, taskId: string, dto: CompletePickTaskDto, req: any): Promise<{
        id: string;
        sales_order_id: string;
        folio: string;
        customer_name: string | null;
        customer_display_name: string | null;
        expected_delivery_date: Date;
        status: "cancelled" | "released" | "picking" | "waiting_assembly" | "assembling" | "assembled";
        has_shortage: boolean;
        assembly_started_at: Date | null;
        stored_at: Date | null;
        planned_shipment_id: string | null;
        created_at: Date;
        updated_at: Date;
        sales_order: {
            id: string;
            folio: string;
            general_status: string;
            expected_delivery_date: Date;
            notes: string | null;
            total: number;
            created_at: Date;
            customer_display_name: string | null;
            customer: {
                id: number;
                name: string;
                lastname: string;
                display_name: string | null;
                phone: string;
                company_name: string;
            } | null;
        } | null;
        billing_branch: {
            id: string;
            code: string;
            display_name: string;
        } | null;
        position: {
            id: string;
            code: string;
            name: string | null;
            row: number;
            col: number;
            kind: "assembly" | "storage";
        } | null;
        progress: {
            warehouses_done: number;
            warehouses_total: number;
        };
        tasks: {
            id: string;
            status: "pending" | "short" | "cancelled" | "in_progress" | "picked";
            warehouse: {
                id: string;
                name: string;
                code: string;
                storage_kind: string | null;
            } | null;
            started_at: Date | null;
            completed_at: Date | null;
            return_note: string | null;
            returned_at: Date | null;
            return_count: number;
            started_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            completed_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            lines_count: number;
            quantity_requested_total: number;
            lines: {
                id: string;
                sales_order_detail_id: string;
                product_id: string;
                product_name: string;
                product_sku: string;
                quantity: number;
                quantity_picked: number;
                uom_name: string;
                weighed: boolean;
                open_quantity: boolean;
                uom_factor: number;
                verify_issue: string | null;
                verify_qty: number | null;
                quantity_base_requested: number;
                quantity_base_picked: number;
                quantity_base_missing: number;
                status: "pending" | "short" | "cancelled" | "picked";
            }[];
        }[];
        pick_tasks: {
            id: string;
            status: "pending" | "short" | "cancelled" | "in_progress" | "picked";
            warehouse: {
                id: string;
                name: string;
                code: string;
                storage_kind: string | null;
            } | null;
            started_at: Date | null;
            completed_at: Date | null;
            return_note: string | null;
            returned_at: Date | null;
            return_count: number;
            started_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            completed_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            lines_count: number;
            quantity_requested_total: number;
            lines: {
                id: string;
                sales_order_detail_id: string;
                product_id: string;
                product_name: string;
                product_sku: string;
                quantity: number;
                quantity_picked: number;
                uom_name: string;
                weighed: boolean;
                open_quantity: boolean;
                uom_factor: number;
                verify_issue: string | null;
                verify_qty: number | null;
                quantity_base_requested: number;
                quantity_base_picked: number;
                quantity_base_missing: number;
                status: "pending" | "short" | "cancelled" | "picked";
            }[];
        }[];
        missing: {
            warehouse_id: string | null;
            warehouse_name: string | null;
            product_name: string;
            product_sku: string;
            quantity_base_missing: number;
        }[];
    }>;
    returnTask(jobId: string, taskId: string, dto: ReturnPickTaskDto, req: any): Promise<{
        id: string;
        sales_order_id: string;
        folio: string;
        customer_name: string | null;
        customer_display_name: string | null;
        expected_delivery_date: Date;
        status: "cancelled" | "released" | "picking" | "waiting_assembly" | "assembling" | "assembled";
        has_shortage: boolean;
        assembly_started_at: Date | null;
        stored_at: Date | null;
        planned_shipment_id: string | null;
        created_at: Date;
        updated_at: Date;
        sales_order: {
            id: string;
            folio: string;
            general_status: string;
            expected_delivery_date: Date;
            notes: string | null;
            total: number;
            created_at: Date;
            customer_display_name: string | null;
            customer: {
                id: number;
                name: string;
                lastname: string;
                display_name: string | null;
                phone: string;
                company_name: string;
            } | null;
        } | null;
        billing_branch: {
            id: string;
            code: string;
            display_name: string;
        } | null;
        position: {
            id: string;
            code: string;
            name: string | null;
            row: number;
            col: number;
            kind: "assembly" | "storage";
        } | null;
        progress: {
            warehouses_done: number;
            warehouses_total: number;
        };
        tasks: {
            id: string;
            status: "pending" | "short" | "cancelled" | "in_progress" | "picked";
            warehouse: {
                id: string;
                name: string;
                code: string;
                storage_kind: string | null;
            } | null;
            started_at: Date | null;
            completed_at: Date | null;
            return_note: string | null;
            returned_at: Date | null;
            return_count: number;
            started_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            completed_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            lines_count: number;
            quantity_requested_total: number;
            lines: {
                id: string;
                sales_order_detail_id: string;
                product_id: string;
                product_name: string;
                product_sku: string;
                quantity: number;
                quantity_picked: number;
                uom_name: string;
                weighed: boolean;
                open_quantity: boolean;
                uom_factor: number;
                verify_issue: string | null;
                verify_qty: number | null;
                quantity_base_requested: number;
                quantity_base_picked: number;
                quantity_base_missing: number;
                status: "pending" | "short" | "cancelled" | "picked";
            }[];
        }[];
        pick_tasks: {
            id: string;
            status: "pending" | "short" | "cancelled" | "in_progress" | "picked";
            warehouse: {
                id: string;
                name: string;
                code: string;
                storage_kind: string | null;
            } | null;
            started_at: Date | null;
            completed_at: Date | null;
            return_note: string | null;
            returned_at: Date | null;
            return_count: number;
            started_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            completed_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            lines_count: number;
            quantity_requested_total: number;
            lines: {
                id: string;
                sales_order_detail_id: string;
                product_id: string;
                product_name: string;
                product_sku: string;
                quantity: number;
                quantity_picked: number;
                uom_name: string;
                weighed: boolean;
                open_quantity: boolean;
                uom_factor: number;
                verify_issue: string | null;
                verify_qty: number | null;
                quantity_base_requested: number;
                quantity_base_picked: number;
                quantity_base_missing: number;
                status: "pending" | "short" | "cancelled" | "picked";
            }[];
        }[];
        missing: {
            warehouse_id: string | null;
            warehouse_name: string | null;
            product_name: string;
            product_sku: string;
            quantity_base_missing: number;
        }[];
    }>;
    assemble(jobId: string, req: any): Promise<{
        id: string;
        sales_order_id: string;
        folio: string;
        customer_name: string | null;
        customer_display_name: string | null;
        expected_delivery_date: Date;
        status: "cancelled" | "released" | "picking" | "waiting_assembly" | "assembling" | "assembled";
        has_shortage: boolean;
        assembly_started_at: Date | null;
        stored_at: Date | null;
        planned_shipment_id: string | null;
        created_at: Date;
        updated_at: Date;
        sales_order: {
            id: string;
            folio: string;
            general_status: string;
            expected_delivery_date: Date;
            notes: string | null;
            total: number;
            created_at: Date;
            customer_display_name: string | null;
            customer: {
                id: number;
                name: string;
                lastname: string;
                display_name: string | null;
                phone: string;
                company_name: string;
            } | null;
        } | null;
        billing_branch: {
            id: string;
            code: string;
            display_name: string;
        } | null;
        position: {
            id: string;
            code: string;
            name: string | null;
            row: number;
            col: number;
            kind: "assembly" | "storage";
        } | null;
        progress: {
            warehouses_done: number;
            warehouses_total: number;
        };
        tasks: {
            id: string;
            status: "pending" | "short" | "cancelled" | "in_progress" | "picked";
            warehouse: {
                id: string;
                name: string;
                code: string;
                storage_kind: string | null;
            } | null;
            started_at: Date | null;
            completed_at: Date | null;
            return_note: string | null;
            returned_at: Date | null;
            return_count: number;
            started_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            completed_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            lines_count: number;
            quantity_requested_total: number;
            lines: {
                id: string;
                sales_order_detail_id: string;
                product_id: string;
                product_name: string;
                product_sku: string;
                quantity: number;
                quantity_picked: number;
                uom_name: string;
                weighed: boolean;
                open_quantity: boolean;
                uom_factor: number;
                verify_issue: string | null;
                verify_qty: number | null;
                quantity_base_requested: number;
                quantity_base_picked: number;
                quantity_base_missing: number;
                status: "pending" | "short" | "cancelled" | "picked";
            }[];
        }[];
        pick_tasks: {
            id: string;
            status: "pending" | "short" | "cancelled" | "in_progress" | "picked";
            warehouse: {
                id: string;
                name: string;
                code: string;
                storage_kind: string | null;
            } | null;
            started_at: Date | null;
            completed_at: Date | null;
            return_note: string | null;
            returned_at: Date | null;
            return_count: number;
            started_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            completed_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            lines_count: number;
            quantity_requested_total: number;
            lines: {
                id: string;
                sales_order_detail_id: string;
                product_id: string;
                product_name: string;
                product_sku: string;
                quantity: number;
                quantity_picked: number;
                uom_name: string;
                weighed: boolean;
                open_quantity: boolean;
                uom_factor: number;
                verify_issue: string | null;
                verify_qty: number | null;
                quantity_base_requested: number;
                quantity_base_picked: number;
                quantity_base_missing: number;
                status: "pending" | "short" | "cancelled" | "picked";
            }[];
        }[];
        missing: {
            warehouse_id: string | null;
            warehouse_name: string | null;
            product_name: string;
            product_sku: string;
            quantity_base_missing: number;
        }[];
    }>;
    corroborate(jobId: string, dto: CorroborateSalesOrderDto, req: any): Promise<{
        id: string;
        sales_order_id: string;
        folio: string;
        customer_name: string | null;
        customer_display_name: string | null;
        expected_delivery_date: Date;
        status: "cancelled" | "released" | "picking" | "waiting_assembly" | "assembling" | "assembled";
        has_shortage: boolean;
        assembly_started_at: Date | null;
        stored_at: Date | null;
        planned_shipment_id: string | null;
        created_at: Date;
        updated_at: Date;
        sales_order: {
            id: string;
            folio: string;
            general_status: string;
            expected_delivery_date: Date;
            notes: string | null;
            total: number;
            created_at: Date;
            customer_display_name: string | null;
            customer: {
                id: number;
                name: string;
                lastname: string;
                display_name: string | null;
                phone: string;
                company_name: string;
            } | null;
        } | null;
        billing_branch: {
            id: string;
            code: string;
            display_name: string;
        } | null;
        position: {
            id: string;
            code: string;
            name: string | null;
            row: number;
            col: number;
            kind: "assembly" | "storage";
        } | null;
        progress: {
            warehouses_done: number;
            warehouses_total: number;
        };
        tasks: {
            id: string;
            status: "pending" | "short" | "cancelled" | "in_progress" | "picked";
            warehouse: {
                id: string;
                name: string;
                code: string;
                storage_kind: string | null;
            } | null;
            started_at: Date | null;
            completed_at: Date | null;
            return_note: string | null;
            returned_at: Date | null;
            return_count: number;
            started_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            completed_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            lines_count: number;
            quantity_requested_total: number;
            lines: {
                id: string;
                sales_order_detail_id: string;
                product_id: string;
                product_name: string;
                product_sku: string;
                quantity: number;
                quantity_picked: number;
                uom_name: string;
                weighed: boolean;
                open_quantity: boolean;
                uom_factor: number;
                verify_issue: string | null;
                verify_qty: number | null;
                quantity_base_requested: number;
                quantity_base_picked: number;
                quantity_base_missing: number;
                status: "pending" | "short" | "cancelled" | "picked";
            }[];
        }[];
        pick_tasks: {
            id: string;
            status: "pending" | "short" | "cancelled" | "in_progress" | "picked";
            warehouse: {
                id: string;
                name: string;
                code: string;
                storage_kind: string | null;
            } | null;
            started_at: Date | null;
            completed_at: Date | null;
            return_note: string | null;
            returned_at: Date | null;
            return_count: number;
            started_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            completed_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            lines_count: number;
            quantity_requested_total: number;
            lines: {
                id: string;
                sales_order_detail_id: string;
                product_id: string;
                product_name: string;
                product_sku: string;
                quantity: number;
                quantity_picked: number;
                uom_name: string;
                weighed: boolean;
                open_quantity: boolean;
                uom_factor: number;
                verify_issue: string | null;
                verify_qty: number | null;
                quantity_base_requested: number;
                quantity_base_picked: number;
                quantity_base_missing: number;
                status: "pending" | "short" | "cancelled" | "picked";
            }[];
        }[];
        missing: {
            warehouse_id: string | null;
            warehouse_name: string | null;
            product_name: string;
            product_sku: string;
            quantity_base_missing: number;
        }[];
    } | {
        backorder: {
            id: string;
            folio: string;
        };
        original_cancelled: boolean;
        id?: string | undefined;
        sales_order_id?: string | undefined;
        folio?: string | undefined;
        customer_name?: string | null | undefined;
        customer_display_name?: string | null | undefined;
        expected_delivery_date?: Date | undefined;
        status?: "cancelled" | "released" | "picking" | "waiting_assembly" | "assembling" | "assembled" | undefined;
        has_shortage?: boolean | undefined;
        assembly_started_at?: Date | null | undefined;
        stored_at?: Date | null | undefined;
        planned_shipment_id?: string | null | undefined;
        created_at?: Date | undefined;
        updated_at?: Date | undefined;
        sales_order?: {
            id: string;
            folio: string;
            general_status: string;
            expected_delivery_date: Date;
            notes: string | null;
            total: number;
            created_at: Date;
            customer_display_name: string | null;
            customer: {
                id: number;
                name: string;
                lastname: string;
                display_name: string | null;
                phone: string;
                company_name: string;
            } | null;
        } | null | undefined;
        billing_branch?: {
            id: string;
            code: string;
            display_name: string;
        } | null | undefined;
        position?: {
            id: string;
            code: string;
            name: string | null;
            row: number;
            col: number;
            kind: "assembly" | "storage";
        } | null | undefined;
        progress?: {
            warehouses_done: number;
            warehouses_total: number;
        } | undefined;
        tasks?: {
            id: string;
            status: "pending" | "short" | "cancelled" | "in_progress" | "picked";
            warehouse: {
                id: string;
                name: string;
                code: string;
                storage_kind: string | null;
            } | null;
            started_at: Date | null;
            completed_at: Date | null;
            return_note: string | null;
            returned_at: Date | null;
            return_count: number;
            started_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            completed_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            lines_count: number;
            quantity_requested_total: number;
            lines: {
                id: string;
                sales_order_detail_id: string;
                product_id: string;
                product_name: string;
                product_sku: string;
                quantity: number;
                quantity_picked: number;
                uom_name: string;
                weighed: boolean;
                open_quantity: boolean;
                uom_factor: number;
                verify_issue: string | null;
                verify_qty: number | null;
                quantity_base_requested: number;
                quantity_base_picked: number;
                quantity_base_missing: number;
                status: "pending" | "short" | "cancelled" | "picked";
            }[];
        }[] | undefined;
        pick_tasks?: {
            id: string;
            status: "pending" | "short" | "cancelled" | "in_progress" | "picked";
            warehouse: {
                id: string;
                name: string;
                code: string;
                storage_kind: string | null;
            } | null;
            started_at: Date | null;
            completed_at: Date | null;
            return_note: string | null;
            returned_at: Date | null;
            return_count: number;
            started_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            completed_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            lines_count: number;
            quantity_requested_total: number;
            lines: {
                id: string;
                sales_order_detail_id: string;
                product_id: string;
                product_name: string;
                product_sku: string;
                quantity: number;
                quantity_picked: number;
                uom_name: string;
                weighed: boolean;
                open_quantity: boolean;
                uom_factor: number;
                verify_issue: string | null;
                verify_qty: number | null;
                quantity_base_requested: number;
                quantity_base_picked: number;
                quantity_base_missing: number;
                status: "pending" | "short" | "cancelled" | "picked";
            }[];
        }[] | undefined;
        missing?: {
            warehouse_id: string | null;
            warehouse_name: string | null;
            product_name: string;
            product_sku: string;
            quantity_base_missing: number;
        }[] | undefined;
    } | null>;
    dispatch(jobId: string, dto: DispatchControlDeskJobDto, req: any): Promise<{
        id: string;
        sales_order_id: string;
        folio: string;
        customer_name: string | null;
        customer_display_name: string | null;
        expected_delivery_date: Date;
        status: "cancelled" | "released" | "picking" | "waiting_assembly" | "assembling" | "assembled";
        has_shortage: boolean;
        assembly_started_at: Date | null;
        stored_at: Date | null;
        planned_shipment_id: string | null;
        created_at: Date;
        updated_at: Date;
        sales_order: {
            id: string;
            folio: string;
            general_status: string;
            expected_delivery_date: Date;
            notes: string | null;
            total: number;
            created_at: Date;
            customer_display_name: string | null;
            customer: {
                id: number;
                name: string;
                lastname: string;
                display_name: string | null;
                phone: string;
                company_name: string;
            } | null;
        } | null;
        billing_branch: {
            id: string;
            code: string;
            display_name: string;
        } | null;
        position: {
            id: string;
            code: string;
            name: string | null;
            row: number;
            col: number;
            kind: "assembly" | "storage";
        } | null;
        progress: {
            warehouses_done: number;
            warehouses_total: number;
        };
        tasks: {
            id: string;
            status: "pending" | "short" | "cancelled" | "in_progress" | "picked";
            warehouse: {
                id: string;
                name: string;
                code: string;
                storage_kind: string | null;
            } | null;
            started_at: Date | null;
            completed_at: Date | null;
            return_note: string | null;
            returned_at: Date | null;
            return_count: number;
            started_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            completed_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            lines_count: number;
            quantity_requested_total: number;
            lines: {
                id: string;
                sales_order_detail_id: string;
                product_id: string;
                product_name: string;
                product_sku: string;
                quantity: number;
                quantity_picked: number;
                uom_name: string;
                weighed: boolean;
                open_quantity: boolean;
                uom_factor: number;
                verify_issue: string | null;
                verify_qty: number | null;
                quantity_base_requested: number;
                quantity_base_picked: number;
                quantity_base_missing: number;
                status: "pending" | "short" | "cancelled" | "picked";
            }[];
        }[];
        pick_tasks: {
            id: string;
            status: "pending" | "short" | "cancelled" | "in_progress" | "picked";
            warehouse: {
                id: string;
                name: string;
                code: string;
                storage_kind: string | null;
            } | null;
            started_at: Date | null;
            completed_at: Date | null;
            return_note: string | null;
            returned_at: Date | null;
            return_count: number;
            started_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            completed_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            lines_count: number;
            quantity_requested_total: number;
            lines: {
                id: string;
                sales_order_detail_id: string;
                product_id: string;
                product_name: string;
                product_sku: string;
                quantity: number;
                quantity_picked: number;
                uom_name: string;
                weighed: boolean;
                open_quantity: boolean;
                uom_factor: number;
                verify_issue: string | null;
                verify_qty: number | null;
                quantity_base_requested: number;
                quantity_base_picked: number;
                quantity_base_missing: number;
                status: "pending" | "short" | "cancelled" | "picked";
            }[];
        }[];
        missing: {
            warehouse_id: string | null;
            warehouse_name: string | null;
            product_name: string;
            product_sku: string;
            quantity_base_missing: number;
        }[];
    }>;
    private pickActor;
    private actor;
}
