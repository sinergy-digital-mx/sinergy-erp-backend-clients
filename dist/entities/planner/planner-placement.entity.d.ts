import { RBACTenant } from '../rbac/tenant.entity';
import { SalesOrder } from '../sales-orders/sales-order.entity';
export declare class PlannerPlacement {
    id: string;
    tenant: RBACTenant;
    tenant_id: string;
    sales_order: SalesOrder;
    sales_order_id: string;
    planned_date: string | null;
    sort_order: number;
    planner_shipment_id: string | null;
    created_at: Date;
    updated_at: Date;
}
