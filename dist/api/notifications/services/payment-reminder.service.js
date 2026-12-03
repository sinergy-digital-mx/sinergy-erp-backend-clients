"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var PaymentReminderService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentReminderService = void 0;
exports.repeatKey = repeatKey;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const contract_entity_1 = require("../../../entities/contracts/contract.entity");
const contract_downpayment_payment_entity_1 = require("../../../entities/contracts/contract-downpayment-payment.entity");
const payment_entity_1 = require("../../../entities/contracts/payment.entity");
const notification_delivery_entity_1 = require("../../../entities/notifications/notification-delivery.entity");
const payment_receipt_service_1 = require("../../contracts/contract-payments/payment-receipt.service");
const payment_receipt_whatsapp_util_1 = require("../../contracts/contract-payments/payment-receipt-whatsapp.util");
const whatsapp_message_service_1 = require("../../whatsapp/services/whatsapp-message.service");
const whatsapp_session_service_1 = require("../../whatsapp/services/whatsapp-session.service");
const whatsapp_errors_1 = require("../../whatsapp/utils/whatsapp-errors");
const notifications_constants_1 = require("../notifications.constants");
const payment_reminder_util_1 = require("../utils/payment-reminder.util");
const payment_reminder_image_util_1 = require("../utils/payment-reminder-image.util");
const IMAGE_CID = 'payment-reminder';
const CHUNK = 500;
let PaymentReminderService = PaymentReminderService_1 = class PaymentReminderService {
    contractRepo;
    paymentRepo;
    downpaymentRepo;
    deliveryRepo;
    receipts;
    whatsapp;
    sessions;
    logger = new common_1.Logger(PaymentReminderService_1.name);
    constructor(contractRepo, paymentRepo, downpaymentRepo, deliveryRepo, receipts, whatsapp, sessions) {
        this.contractRepo = contractRepo;
        this.paymentRepo = paymentRepo;
        this.downpaymentRepo = downpaymentRepo;
        this.deliveryRepo = deliveryRepo;
        this.receipts = receipts;
        this.whatsapp = whatsapp;
        this.sessions = sessions;
    }
    async findGroups(tenantId, config, today, contractId) {
        const cutoff = new Date(today.getFullYear(), today.getMonth(), today.getDate() - config.min_days_overdue);
        const cutoffKey = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, '0')}-${String(cutoff.getDate()).padStart(2, '0')}`;
        const baseWhere = {
            tenant_id: tenantId,
            status: (0, typeorm_2.In)(['pendiente', 'parcial']),
            due_date: (0, typeorm_2.LessThanOrEqual)(cutoffKey),
            ...(contractId ? { contract_id: contractId } : {}),
        };
        const installments = new Map();
        const push = (contract, row) => {
            const list = installments.get(contract) ?? [];
            list.push(row);
            installments.set(contract, list);
        };
        if (config.kinds.includes('payment')) {
            const rows = await this.paymentRepo.find({
                where: baseWhere,
                select: [
                    'id', 'contract_id', 'payment_number', 'amount', 'amount_pending', 'status',
                    'due_date', 'late_interest_amount', 'late_interest_waived',
                ],
            });
            rows.forEach((row) => push(row.contract_id, { ...row, kind: 'payment' }));
        }
        if (config.kinds.includes('downpayment')) {
            const rows = await this.downpaymentRepo.find({
                where: baseWhere,
                select: ['id', 'contract_id', 'payment_number', 'amount', 'amount_pending', 'status', 'due_date'],
            });
            rows.forEach((row) => push(row.contract_id, { ...row, kind: 'downpayment' }));
        }
        if (!installments.size)
            return [];
        const ids = [...installments.keys()];
        const contracts = [];
        for (let i = 0; i < ids.length; i += CHUNK) {
            contracts.push(...(await this.contractRepo.find({
                where: { tenant_id: tenantId, id: (0, typeorm_2.In)(ids.slice(i, i + CHUNK)) },
                relations: ['customer', 'property'],
            })));
        }
        const inputs = contracts.map((contract) => {
            const property = contract.property;
            const lotBits = [
                property?.lot_number ? `lote ${property.lot_number}` : '',
                property?.block ? `manzana ${property.block}` : '',
            ].filter(Boolean);
            return {
                id: contract.id,
                contract_number: contract.contract_number,
                status: contract.status,
                currency: contract.currency,
                interest_rate: contract.interest_rate,
                payment_due_day: contract.payment_due_day,
                fiscal_configuration_id: contract.fiscal_configuration_id,
                lot: lotBits.join(', ') || property?.code || '',
                customer: contract.customer ?? null,
                installments: installments.get(contract.id) ?? [],
            };
        });
        return (0, payment_reminder_util_1.buildPaymentReminderGroups)(inputs, config, today);
    }
    async isWhatsappConnected(tenantId) {
        try {
            await this.sessions.requireConnected(tenantId);
            return true;
        }
        catch {
            return false;
        }
    }
    branding(tenantId, group, cache) {
        const key = group.fiscal_configuration_id || '__default';
        const cached = cache?.get(key);
        if (cached)
            return cached;
        const pending = this.receipts
            .branding(tenantId, group.fiscal_configuration_id)
            .catch(() => ({ organization_name: '', organization_rfc: '', logo_data: '' }));
        cache?.set(key, pending);
        return pending;
    }
    imageInput(group, branding) {
        return {
            organizationName: branding.organization_name,
            organizationRfc: branding.organization_rfc || null,
            logoData: branding.logo_data || null,
            customerName: group.customer_name,
            totalDue: (0, payment_reminder_util_1.formatReminderMoney)(group.total_due, group.currency),
            interestTotal: group.interest_total > 0 ? (0, payment_reminder_util_1.formatReminderMoney)(group.interest_total, group.currency) : null,
            contractNumber: group.contract_number,
            lot: group.lot || null,
            items: group.items.map((item) => ({
                label: (0, payment_reminder_util_1.reminderItemLabel)(item),
                dueDate: (0, payment_reminder_util_1.formatReminderDate)(item.due_date),
                daysOverdue: item.days_overdue,
                total: (0, payment_reminder_util_1.formatReminderMoney)(item.total, group.currency),
                interest: item.interest > 0 ? (0, payment_reminder_util_1.formatReminderMoney)(item.interest, group.currency) : null,
            })),
        };
    }
    async renderImage(tenantId, group, cache) {
        const branding = await this.branding(tenantId, group, cache);
        try {
            return { branding, image: (0, payment_reminder_image_util_1.renderPaymentReminderImage)(this.imageInput(group, branding)) };
        }
        catch (error) {
            this.logger.warn(`No se pudo generar la imagen del recordatorio: ${error?.message}`);
            return { branding, image: null };
        }
    }
    async sendGroup(tenantId, group, options) {
        const caption = options.caption?.trim() || (0, payment_reminder_util_1.buildPaymentReminderCaption)(group, options.rule?.message_template);
        let rendered = null;
        const render = () => (rendered ??= this.renderImage(tenantId, group, options.brandingCache));
        const results = [];
        for (const channel of [...new Set(options.channels)]) {
            const delivery = await this.claim(tenantId, group, channel, options);
            if (!delivery) {
                results.push({ channel, status: 'duplicate', error_message: null, delivery_id: null, recipient: null });
                continue;
            }
            let outcome;
            try {
                if (channel === 'sms') {
                    outcome = { status: 'skipped', error_message: notifications_constants_1.SMS_NOT_AVAILABLE_MESSAGE, whatsapp_message_id: null, recipient: null };
                }
                else if (channel === 'whatsapp') {
                    outcome = await this.sendWhatsapp(tenantId, group, caption, options, render);
                }
                else {
                    outcome = await this.sendEmail(tenantId, group, caption, options, render);
                }
            }
            catch (error) {
                const message = error instanceof common_1.HttpException
                    ? String(error.getResponse()?.message ?? error.message)
                    : 'No se pudo enviar el recordatorio.';
                this.logger.warn(`Recordatorio ${channel} falló (${group.contract_number}): ${error?.message}`);
                outcome = { status: 'failed', error_message: message, whatsapp_message_id: null, recipient: delivery.recipient };
            }
            await this.deliveryRepo.update({ id: delivery.id }, {
                status: outcome.status,
                error_message: outcome.error_message ? outcome.error_message.slice(0, 500) : null,
                whatsapp_message_id: outcome.whatsapp_message_id ?? null,
                recipient: outcome.recipient ? outcome.recipient.slice(0, 190) : null,
            });
            results.push({
                channel,
                status: outcome.status,
                error_message: outcome.error_message ?? null,
                delivery_id: delivery.id,
                recipient: outcome.recipient ?? null,
            });
        }
        return results;
    }
    async claim(tenantId, group, channel, options) {
        try {
            return await this.deliveryRepo.save(this.deliveryRepo.create({
                tenant_id: tenantId,
                rule_id: options.rule?.id ?? null,
                customer_id: group.customer_id,
                contract_id: group.contract_id,
                channel,
                status: 'queued',
                trigger: options.trigger,
                slot_key: options.slotKey,
                payload: (0, payment_reminder_util_1.reminderPayloadSummary)(group),
                created_by: options.userId || null,
            }));
        }
        catch (error) {
            const code = error?.code || error?.driverError?.code;
            if (code === 'ER_DUP_ENTRY')
                return null;
            throw error;
        }
    }
    async sendWhatsapp(tenantId, group, caption, options, render) {
        const destination = (0, payment_receipt_whatsapp_util_1.resolveReceiptWhatsappPhone)(options.phone || group.phone, null, process.env.WHATSAPP_DEFAULT_COUNTRY_CODE?.trim());
        if ('error' in destination) {
            return {
                status: 'skipped',
                error_message: group.phone || options.phone ? destination.error : 'El cliente no tiene teléfono registrado.',
                whatsapp_message_id: null,
                recipient: options.phone || group.phone || null,
            };
        }
        const connected = options.whatsappConnected ?? (await this.isWhatsappConnected(tenantId));
        if (!connected) {
            return { status: 'failed', error_message: whatsapp_errors_1.WHATSAPP_NOT_CONNECTED_MESSAGE, whatsapp_message_id: null, recipient: destination.phone };
        }
        const { image } = await render();
        const reference = { reference_type: notifications_constants_1.PAYMENT_REMINDER_REFERENCE_TYPE, reference_id: group.contract_id };
        const message = image
            ? await this.whatsapp.sendBuffer(tenantId, options.userId, {
                phone: destination.phone,
                data: image,
                file_name: `Recordatorio de pago - ${group.contract_number || 'contrato'}.png`,
                mimetype: 'image/png',
                caption,
                ...reference,
            })
            : await this.whatsapp.sendText(tenantId, options.userId, { phone: destination.phone, text: caption, ...reference });
        return { status: 'queued', error_message: null, whatsapp_message_id: message.id, recipient: destination.phone };
    }
    async sendEmail(tenantId, group, caption, options, render) {
        const email = String(options.email || group.email || '').trim();
        if (!email) {
            return { status: 'skipped', error_message: 'El cliente no tiene correo registrado.', whatsapp_message_id: null, recipient: null };
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return { status: 'skipped', error_message: 'El correo no es válido.', whatsapp_message_id: null, recipient: email };
        }
        const { branding, image } = await render();
        await this.receipts.sendEmail(tenantId, {
            toEmail: email,
            subject: (0, payment_reminder_util_1.paymentReminderSubject)(group, branding.organization_name),
            html: (0, payment_reminder_util_1.paymentReminderEmailHtml)(caption, image ? IMAGE_CID : null),
            attachments: image
                ? [{ filename: 'recordatorio-de-pago.png', content: image.toString('base64'), content_id: IMAGE_CID }]
                : [],
        });
        return { status: 'sent', error_message: null, whatsapp_message_id: null, recipient: email };
    }
    async lastScheduledDates(ruleId) {
        const rows = await this.deliveryRepo
            .createQueryBuilder('d')
            .select('d.customer_id', 'customer_id')
            .addSelect('d.contract_id', 'contract_id')
            .addSelect('d.channel', 'channel')
            .addSelect('MAX(LEFT(d.slot_key, 10))', 'last_date')
            .where('d.rule_id = :ruleId', { ruleId })
            .andWhere('d.trigger = :trigger', { trigger: 'scheduled' })
            .andWhere("d.status IN ('sent', 'queued')")
            .groupBy('d.customer_id')
            .addGroupBy('d.contract_id')
            .addGroupBy('d.channel')
            .getRawMany();
        return new Map(rows.map((row) => [repeatKey(row.customer_id, row.contract_id, row.channel), row.last_date]));
    }
};
exports.PaymentReminderService = PaymentReminderService;
exports.PaymentReminderService = PaymentReminderService = PaymentReminderService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(contract_entity_1.Contract)),
    __param(1, (0, typeorm_1.InjectRepository)(payment_entity_1.Payment)),
    __param(2, (0, typeorm_1.InjectRepository)(contract_downpayment_payment_entity_1.ContractDownpaymentPayment)),
    __param(3, (0, typeorm_1.InjectRepository)(notification_delivery_entity_1.NotificationDelivery)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        payment_receipt_service_1.PaymentReceiptService,
        whatsapp_message_service_1.WhatsappMessageService,
        whatsapp_session_service_1.WhatsappSessionService])
], PaymentReminderService);
function repeatKey(customerId, contractId, channel) {
    return `${customerId}|${contractId}|${channel}`;
}
//# sourceMappingURL=payment-reminder.service.js.map