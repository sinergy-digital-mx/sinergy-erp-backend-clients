import { Repository } from 'typeorm';
import { Contract } from '../../../entities/contracts/contract.entity';
import { ContractDownpaymentPayment } from '../../../entities/contracts/contract-downpayment-payment.entity';
import { Payment } from '../../../entities/contracts/payment.entity';
import { NotificationDelivery } from '../../../entities/notifications/notification-delivery.entity';
import { NotificationRule } from '../../../entities/notifications/notification-rule.entity';
import { PaymentReceiptService } from '../../contracts/contract-payments/payment-receipt.service';
import { WhatsappMessageService } from '../../whatsapp/services/whatsapp-message.service';
import { WhatsappSessionService } from '../../whatsapp/services/whatsapp-session.service';
import { NotificationChannel, NotificationDeliveryStatus, NotificationTrigger, PaymentReminderConfig } from '../notifications.constants';
import { PaymentReminderGroup } from '../utils/payment-reminder.util';
import { ReminderImageInput } from '../utils/payment-reminder-image.util';
export interface ReminderBranding {
    organization_name: string;
    organization_rfc: string;
    logo_data: string;
}
export interface ReminderSendOptions {
    channels: NotificationChannel[];
    rule: NotificationRule | null;
    trigger: NotificationTrigger;
    slotKey: string;
    userId: string;
    caption?: string | null;
    phone?: string | null;
    email?: string | null;
    brandingCache?: Map<string, Promise<ReminderBranding>>;
    whatsappConnected?: boolean;
}
export interface ReminderChannelResult {
    channel: NotificationChannel;
    status: NotificationDeliveryStatus | 'duplicate';
    error_message: string | null;
    delivery_id: string | null;
    recipient: string | null;
}
export declare class PaymentReminderService {
    private readonly contractRepo;
    private readonly paymentRepo;
    private readonly downpaymentRepo;
    private readonly deliveryRepo;
    private readonly receipts;
    private readonly whatsapp;
    private readonly sessions;
    private readonly logger;
    constructor(contractRepo: Repository<Contract>, paymentRepo: Repository<Payment>, downpaymentRepo: Repository<ContractDownpaymentPayment>, deliveryRepo: Repository<NotificationDelivery>, receipts: PaymentReceiptService, whatsapp: WhatsappMessageService, sessions: WhatsappSessionService);
    findGroups(tenantId: string, config: PaymentReminderConfig, today: Date, contractId?: string): Promise<PaymentReminderGroup[]>;
    isWhatsappConnected(tenantId: string): Promise<boolean>;
    branding(tenantId: string, group: PaymentReminderGroup, cache?: Map<string, Promise<ReminderBranding>>): Promise<ReminderBranding>;
    imageInput(group: PaymentReminderGroup, branding: ReminderBranding): ReminderImageInput;
    renderImage(tenantId: string, group: PaymentReminderGroup, cache?: Map<string, Promise<ReminderBranding>>): Promise<{
        branding: ReminderBranding;
        image: Buffer<ArrayBufferLike> | null;
    }>;
    sendGroup(tenantId: string, group: PaymentReminderGroup, options: ReminderSendOptions): Promise<ReminderChannelResult[]>;
    private claim;
    private sendWhatsapp;
    private sendEmail;
    lastScheduledDates(ruleId: string): Promise<Map<string, string>>;
}
export declare function repeatKey(customerId: number | string, contractId: string, channel: string): string;
