import { RBACTenant } from '../rbac/tenant.entity';
import { NotificationRule } from './notification-rule.entity';
export declare class NotificationDelivery {
    id: string;
    tenant: RBACTenant;
    tenant_id: string;
    rule: NotificationRule | null;
    rule_id: string | null;
    customer_id: number | null;
    contract_id: string | null;
    channel: string;
    status: string;
    trigger: string;
    slot_key: string;
    recipient: string | null;
    error_message: string | null;
    whatsapp_message_id: string | null;
    payload: Record<string, any> | null;
    created_by: string | null;
    created_at: Date;
}
