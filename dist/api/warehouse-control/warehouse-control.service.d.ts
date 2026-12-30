import { DataSource, Repository } from 'typeorm';
import { SalesOrder } from '../../entities/sales-orders/sales-order.entity';
import { BillingBranch } from '../../entities/billing/billing-branch.entity';
import { Warehouse } from '../../entities/warehouse/warehouse.entity';
import { ControlDeskJob } from '../../entities/control-desk/control-desk-job.entity';
import { ControlDeskPickTask } from '../../entities/control-desk/control-desk-pick-task.entity';
import { ControlDeskPosition } from '../../entities/control-desk/control-desk-position.entity';
import { UserWarehouseAssignment } from '../../entities/control-desk/user-warehouse-assignment.entity';
import { SalesOrderFulfillmentService } from '../sales-orders/services/sales-order-fulfillment.service';
import { ModuleRef } from '@nestjs/core';
import { ControlDeskLifecycleService } from './control-desk-lifecycle.service';
import { QueryControlDeskBoardDto } from './dto/query-control-desk-board.dto';
import { AssignPositionDto } from './dto/assign-position.dto';
import { CompletePickTaskDto } from './dto/complete-pick-task.dto';
import { ReturnPickTaskDto } from './dto/return-pick-task.dto';
import { CorroborateSalesOrderDto } from './dto/corroborate-sales-order.dto';
import { CreateControlDeskPositionDto } from './dto/create-control-desk-position.dto';
import { UpdateControlDeskPositionDto } from './dto/update-control-desk-position.dto';
import { QueryControlDeskPositionsDto } from './dto/query-control-desk-positions.dto';
import { DispatchControlDeskJobDto, UpdateControlDeskSettingsDto, UpdateWarehouseStorageKindDto } from './dto/control-desk-process.dto';
import { ControlDeskSettings, ControlDeskSettingsService } from '../realtime/control-desk-settings.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { ShippingsService } from '../shippings/shippings.service';
import { PlannerService } from '../planner/planner.service';
type Actor = {
    userId: string;
    hasAdminRole: boolean;
    canManage?: boolean;
};
export declare class WarehouseControlService {
    private readonly soRepo;
    private readonly jobRepo;
    private readonly taskRepo;
    private readonly positionRepo;
    private readonly assignmentRepo;
    private readonly branchRepo;
    private readonly warehouseRepo;
    private readonly fulfillmentService;
    private readonly lifecycle;
    private readonly dataSource;
    private readonly settingsService;
    private readonly realtime;
    private readonly shippings;
    private readonly planner;
    private readonly moduleRef;
    private readonly logger;
    constructor(soRepo: Repository<SalesOrder>, jobRepo: Repository<ControlDeskJob>, taskRepo: Repository<ControlDeskPickTask>, positionRepo: Repository<ControlDeskPosition>, assignmentRepo: Repository<UserWarehouseAssignment>, branchRepo: Repository<BillingBranch>, warehouseRepo: Repository<Warehouse>, fulfillmentService: SalesOrderFulfillmentService, lifecycle: ControlDeskLifecycleService, dataSource: DataSource, settingsService: ControlDeskSettingsService, realtime: RealtimeGateway, shippings: ShippingsService, planner: PlannerService, moduleRef: ModuleRef);
    getSettings(tenantId: string): Promise<ControlDeskSettings>;
    updateSettings(tenantId: string, dto: UpdateControlDeskSettingsDto): Promise<ControlDeskSettings>;
    listWarehouses(tenantId: string, billingBranchId?: string): Promise<{
        id: string;
        name: string;
        code: string;
        prefix: string | null;
        billing_branch_id: string;
        storage_kind: string | null;
    }[]>;
    updateWarehouseKind(tenantId: string, id: string, dto: UpdateWarehouseStorageKindDto): Promise<{
        id: string;
        name: string;
        code: string;
        prefix: string | null;
        storage_kind: string | null;
    }>;
    dispatch(jobId: string, dto: DispatchControlDeskJobDto, tenantId: string, actor: Actor): Promise<{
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
    private notify;
    getBoard(tenantId: string, actor: Actor, filters: QueryControlDeskBoardDto): Promise<{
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
        settings: ControlDeskSettings;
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
    getStats(tenantId: string, actor: Actor, filters: QueryControlDeskBoardDto): Promise<{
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
    findOneJob(id: string, tenantId: string, actor: Actor): Promise<{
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
    assignPosition(jobId: string, dto: AssignPositionDto, tenantId: string, actor: Actor): Promise<{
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
    clearPosition(jobId: string, tenantId: string, actor: Actor): Promise<{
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
    startTask(jobId: string, taskId: string, tenantId: string, actor: Actor): Promise<{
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
    completeTask(jobId: string, taskId: string, dto: CompletePickTaskDto, tenantId: string, actor: Actor): Promise<{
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
    assemble(jobId: string, tenantId: string, actor: Actor): Promise<{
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
    corroborate(jobId: string, dto: CorroborateSalesOrderDto, tenantId: string, actor: Actor): Promise<{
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
    private trimRedelivery;
    private shortagePlan;
    private createBackorder;
    private applyShortage;
    returnTask(jobId: string, taskId: string, dto: ReturnPickTaskDto, tenantId: string, actor: Actor): Promise<{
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
    listPositions(tenantId: string, query: QueryControlDeskPositionsDto): Promise<{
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
    createPosition(tenantId: string, dto: CreateControlDeskPositionDto): Promise<ControlDeskPosition>;
    updatePosition(id: string, tenantId: string, dto: UpdateControlDeskPositionDto): Promise<ControlDeskPosition>;
    deletePosition(id: string, tenantId: string): Promise<{
        id: string;
        deleted: boolean;
    }>;
    getSalesOrderSummary(salesOrderId: string, tenantId: string): Promise<{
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
    } | null>;
    private ensureJobsForOpenOrders;
    private resolveScope;
    private uniqueBranches;
    private formatBranch;
    private getAssignedWarehouses;
    private buildStats;
    private listPositionsInternal;
    private releaseStaleOpenPositions;
    private attachRedeliveries;
    private withRedelivery;
    private attachDeskDates;
    private loadDeskDays;
    private attachPlannerSeq;
    private attachPlannedShipments;
    private resolveDeskDay;
    private isWaitingPallet;
    private deskBucket;
    private stageOf;
    private isSameLocalDay;
    private filterJobsByStage;
    private mapJob;
    private mapTask;
    private toQty;
    private toSalesUomQty;
    private loadJobOrFail;
    private requireTask;
    private assertTasksTerminal;
    private assertCanActOnWarehouse;
    private assertAdminOrUnscoped;
    private requirePosition;
    private nextFreePosition;
    private assertBranch;
}
export {};
