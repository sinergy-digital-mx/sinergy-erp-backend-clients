import { RBACTenant } from '../rbac/tenant.entity';
export declare class NotificationRule {
    id: string;
    tenant: RBACTenant;
    tenant_id: string;
    type: string;
    name: string;
    description: string | null;
    channels: string[];
    enabled: boolean;
    times_per_day: number;
    send_times: string[];
    timezone: string;
    config: Record<string, any> | null;
    message_template: string | null;
    last_run_at: Date | null;
    last_slot_key: string | null;
    created_by: string | null;
    created_at: Date;
    updated_at: Date;
}
