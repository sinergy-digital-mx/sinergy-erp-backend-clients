import { TenantContextService } from '../rbac/services/tenant-context.service';
import { CreateNotificationRuleDto, PreviewPaymentReminderDto, QueryNotificationDeliveriesDto, SendContractPaymentReminderDto, UpdateNotificationRuleDto } from './dto/notification.dto';
import { NotificationRulesService } from './services/notification-rules.service';
export declare class NotificationsController {
    private readonly rules;
    private readonly tenantContext;
    constructor(rules: NotificationRulesService, tenantContext: TenantContextService);
    defaults(): {
        types: {
            value: string;
            label: string;
        }[];
        timezone: string;
        recommended_send_times: {
            1: string[];
            2: string[];
        };
        config: import("./notifications.constants").PaymentReminderConfig;
        message_template: string;
        template_variables: readonly [{
            readonly key: "{nombre}";
            readonly label: "Nombre del cliente";
        }, {
            readonly key: "{pagos}";
            readonly label: "\"2 pagos vencidos\"";
        }, {
            readonly key: "{contrato}";
            readonly label: "Número de contrato";
        }, {
            readonly key: "{lote}";
            readonly label: "Lote y manzana";
        }, {
            readonly key: "{total}";
            readonly label: "Total a pagar hoy";
        }, {
            readonly key: "{interes}";
            readonly label: "Interés moratorio";
        }];
    };
    list(): Promise<{
        data: {
            id: string;
            type: string;
            name: string;
            description: string | null;
            channels: string[];
            enabled: boolean;
            times_per_day: number;
            send_times: string[];
            timezone: string;
            config: import("./notifications.constants").PaymentReminderConfig;
            message_template: string;
            uses_default_message: boolean;
            schedule_summary: string;
            last_run_at: Date | null;
            last_slot_key: string | null;
            created_by: string | null;
            created_at: Date;
            updated_at: Date;
        }[];
    }>;
    previewDraft(dto: PreviewPaymentReminderDto): Promise<{
        date: string;
        customers: number;
        contracts: number;
        installments: number;
        without_phone: number;
        without_email: number;
        totals: {
            total_label: string;
            interest_label: string;
            currency: string;
            total: number;
            interest: number;
        }[];
        sample: {
            is_example: boolean;
            customer_name: string;
            contract_number: string;
            caption: string;
            image: string | null;
        };
        recipients: {
            customer_id: number;
            customer_name: string;
            contract_id: string;
            contract_number: string;
            lot: string;
            phone: string;
            email: string;
            currency: string;
            items: import("./utils/payment-reminder.util").PaymentReminderItem[];
            pending_total: number;
            interest_total: number;
            total_due: number;
            total_label: string;
            max_days_overdue: number;
        }[];
    }>;
    findOne(id: string): Promise<{
        id: string;
        type: string;
        name: string;
        description: string | null;
        channels: string[];
        enabled: boolean;
        times_per_day: number;
        send_times: string[];
        timezone: string;
        config: import("./notifications.constants").PaymentReminderConfig;
        message_template: string;
        uses_default_message: boolean;
        schedule_summary: string;
        last_run_at: Date | null;
        last_slot_key: string | null;
        created_by: string | null;
        created_at: Date;
        updated_at: Date;
    }>;
    create(dto: CreateNotificationRuleDto): Promise<{
        id: string;
        type: string;
        name: string;
        description: string | null;
        channels: string[];
        enabled: boolean;
        times_per_day: number;
        send_times: string[];
        timezone: string;
        config: import("./notifications.constants").PaymentReminderConfig;
        message_template: string;
        uses_default_message: boolean;
        schedule_summary: string;
        last_run_at: Date | null;
        last_slot_key: string | null;
        created_by: string | null;
        created_at: Date;
        updated_at: Date;
    }>;
    update(id: string, dto: UpdateNotificationRuleDto): Promise<{
        id: string;
        type: string;
        name: string;
        description: string | null;
        channels: string[];
        enabled: boolean;
        times_per_day: number;
        send_times: string[];
        timezone: string;
        config: import("./notifications.constants").PaymentReminderConfig;
        message_template: string;
        uses_default_message: boolean;
        schedule_summary: string;
        last_run_at: Date | null;
        last_slot_key: string | null;
        created_by: string | null;
        created_at: Date;
        updated_at: Date;
    }>;
    remove(id: string): Promise<{
        ok: boolean;
    }>;
    previewRule(id: string, includeImage?: string): Promise<{
        date: string;
        customers: number;
        contracts: number;
        installments: number;
        without_phone: number;
        without_email: number;
        totals: {
            total_label: string;
            interest_label: string;
            currency: string;
            total: number;
            interest: number;
        }[];
        sample: {
            is_example: boolean;
            customer_name: string;
            contract_number: string;
            caption: string;
            image: string | null;
        };
        recipients: {
            customer_id: number;
            customer_name: string;
            contract_id: string;
            contract_number: string;
            lot: string;
            phone: string;
            email: string;
            currency: string;
            items: import("./utils/payment-reminder.util").PaymentReminderItem[];
            pending_total: number;
            interest_total: number;
            total_due: number;
            total_label: string;
            max_days_overdue: number;
        }[];
    }>;
    sendNow(id: string): Promise<import("./services/notification-rules.service").SendSummary>;
    deliveries(query: QueryNotificationDeliveriesDto): Promise<{
        data: {
            id: string;
            rule_id: string | null;
            rule_name: string | null;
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
            created_at: Date;
        }[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
        hasNext: boolean;
        hasPrev: boolean;
    }>;
    composeForContract(contractId: string): Promise<{
        customer_id?: number | undefined;
        customer_name?: string | undefined;
        contract_id?: string | undefined;
        contract_number?: string | undefined;
        lot?: string | undefined;
        phone?: string | undefined;
        email?: string | undefined;
        currency?: string | undefined;
        items?: import("./utils/payment-reminder.util").PaymentReminderItem[] | undefined;
        pending_total?: number | undefined;
        interest_total?: number | undefined;
        total_due?: number | undefined;
        total_label?: string | undefined;
        max_days_overdue?: number | undefined;
        has_overdue: boolean;
        whatsapp_connected: boolean;
        caption: string;
    }>;
    sendForContract(contractId: string, dto: SendContractPaymentReminderDto): Promise<{
        results: import("./services/payment-reminder.service").ReminderChannelResult[];
    }>;
    private tenantId;
    private userId;
}
