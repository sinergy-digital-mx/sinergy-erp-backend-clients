import { RBACTenant } from '../rbac/tenant.entity';
export declare class PriceList {
    id: string;
    tenant: RBACTenant;
    tenant_id: string;
    name: string;
    list_number: number | null;
    margin_percent: number | null;
    description: string;
    is_active: boolean;
    fiscal_configuration_id: string | null;
    billing_branch_id: string | null;
    is_margin_default: boolean;
    created_at: Date;
    updated_at: Date;
}
