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
var NotificationRulesService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationRulesService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const contract_entity_1 = require("../../../entities/contracts/contract.entity");
const notification_delivery_entity_1 = require("../../../entities/notifications/notification-delivery.entity");
const notification_rule_entity_1 = require("../../../entities/notifications/notification-rule.entity");
const notifications_constants_1 = require("../notifications.constants");
const notification_schedule_util_1 = require("../utils/notification-schedule.util");
const payment_reminder_util_1 = require("../utils/payment-reminder.util");
const payment_reminder_image_util_1 = require("../utils/payment-reminder-image.util");
const payment_reminder_service_1 = require("./payment-reminder.service");
let NotificationRulesService = NotificationRulesService_1 = class NotificationRulesService {
    ruleRepo;
    deliveryRepo;
    contractRepo;
    reminders;
    logger = new common_1.Logger(NotificationRulesService_1.name);
    constructor(ruleRepo, deliveryRepo, contractRepo, reminders) {
        this.ruleRepo = ruleRepo;
        this.deliveryRepo = deliveryRepo;
        this.contractRepo = contractRepo;
        this.reminders = reminders;
    }
    defaults() {
        return {
            types: [{ value: 'payment_reminder', label: 'Recordatorio de pago' }],
            timezone: notifications_constants_1.DEFAULT_NOTIFICATION_TIMEZONE,
            recommended_send_times: { 1: (0, notification_schedule_util_1.normalizeSendTimes)(1), 2: (0, notification_schedule_util_1.normalizeSendTimes)(2) },
            config: (0, payment_reminder_util_1.normalizeReminderConfig)(null),
            message_template: payment_reminder_util_1.DEFAULT_PAYMENT_REMINDER_TEMPLATE,
            template_variables: payment_reminder_util_1.PAYMENT_REMINDER_TEMPLATE_VARIABLES,
        };
    }
    async list(tenantId) {
        const rows = await this.ruleRepo.find({ where: { tenant_id: tenantId }, order: { created_at: 'DESC' } });
        return { data: rows.map((row) => this.toView(row)) };
    }
    async findOne(tenantId, id) {
        return this.toView(await this.requireRule(tenantId, id));
    }
    async create(tenantId, userId, dto) {
        const timesPerDay = dto.times_per_day === 2 ? 2 : 1;
        const timezone = (0, notification_schedule_util_1.resolveTimeZone)(dto.timezone);
        const sendTimes = (0, notification_schedule_util_1.normalizeSendTimes)(timesPerDay, dto.send_times);
        const enabled = !!dto.enabled;
        const rule = this.ruleRepo.create({
            tenant_id: tenantId,
            type: dto.type || 'payment_reminder',
            name: dto.name.trim(),
            description: dto.description?.trim() || null,
            channels: [...new Set(dto.channels)],
            enabled,
            times_per_day: timesPerDay,
            send_times: sendTimes,
            timezone,
            config: (0, payment_reminder_util_1.normalizeReminderConfig)(dto.config),
            message_template: this.cleanTemplate(dto.message_template),
            last_slot_key: enabled ? (0, notification_schedule_util_1.latestDueSlot)(sendTimes, new Date(), timezone) : null,
            created_by: userId,
        });
        return this.toView(await this.ruleRepo.save(rule));
    }
    async update(tenantId, id, dto) {
        const rule = await this.requireRule(tenantId, id);
        const wasEnabled = !!rule.enabled;
        const previousTimes = JSON.stringify(rule.send_times);
        if (dto.name !== undefined)
            rule.name = dto.name.trim();
        if (dto.description !== undefined)
            rule.description = dto.description?.trim() || null;
        if (dto.channels !== undefined)
            rule.channels = [...new Set(dto.channels)];
        if (dto.enabled !== undefined)
            rule.enabled = !!dto.enabled;
        if (dto.timezone !== undefined)
            rule.timezone = (0, notification_schedule_util_1.resolveTimeZone)(dto.timezone);
        if (dto.times_per_day !== undefined || dto.send_times !== undefined) {
            rule.times_per_day = (dto.times_per_day ?? rule.times_per_day) === 2 ? 2 : 1;
            rule.send_times = (0, notification_schedule_util_1.normalizeSendTimes)(rule.times_per_day, dto.send_times ?? rule.send_times);
        }
        if (dto.config !== undefined) {
            rule.config = (0, payment_reminder_util_1.normalizeReminderConfig)({
                ...(rule.config ?? {}),
                ...dto.config,
            });
        }
        if (dto.message_template !== undefined)
            rule.message_template = this.cleanTemplate(dto.message_template);
        const timesChanged = previousTimes !== JSON.stringify(rule.send_times);
        if (rule.enabled && (!wasEnabled || timesChanged)) {
            const due = (0, notification_schedule_util_1.latestDueSlot)(rule.send_times, new Date(), rule.timezone);
            if (due && (!rule.last_slot_key || due > rule.last_slot_key))
                rule.last_slot_key = due;
        }
        return this.toView(await this.ruleRepo.save(rule));
    }
    async remove(tenantId, id) {
        const rule = await this.requireRule(tenantId, id);
        await this.ruleRepo.remove(rule);
        return { ok: true };
    }
    async previewRule(tenantId, id, includeImage = false) {
        const rule = await this.requireRule(tenantId, id);
        return this.preview(tenantId, {
            config: (0, payment_reminder_util_1.normalizeReminderConfig)(rule.config),
            message_template: rule.message_template,
            timezone: rule.timezone,
            include_image: includeImage,
        });
    }
    async previewDraft(tenantId, dto) {
        return this.preview(tenantId, {
            config: (0, payment_reminder_util_1.normalizeReminderConfig)(dto.config),
            message_template: this.cleanTemplate(dto.message_template),
            timezone: (0, notification_schedule_util_1.resolveTimeZone)(dto.timezone),
            include_image: !!dto.include_image,
        });
    }
    async preview(tenantId, input) {
        const today = (0, notification_schedule_util_1.localToday)(new Date(), input.timezone);
        const groups = await this.reminders.findGroups(tenantId, input.config, today);
        const customers = new Set(groups.map((group) => group.customer_id));
        const totals = new Map();
        for (const group of groups) {
            const entry = totals.get(group.currency) ?? { currency: group.currency, total: 0, interest: 0 };
            entry.total = Math.round((entry.total + group.total_due) * 100) / 100;
            entry.interest = Math.round((entry.interest + group.interest_total) * 100) / 100;
            totals.set(group.currency, entry);
        }
        const sampleGroup = groups[0] ?? this.exampleGroup();
        let sampleImage = null;
        if (input.include_image) {
            const branding = await this.reminders
                .branding(tenantId, sampleGroup)
                .catch(() => ({ organization_name: '', organization_rfc: '', logo_data: '' }));
            const png = (0, payment_reminder_image_util_1.renderPaymentReminderImage)(this.reminders.imageInput(sampleGroup, branding));
            sampleImage = png ? `data:image/png;base64,${png.toString('base64')}` : null;
        }
        return {
            date: (0, notification_schedule_util_1.localDateKey)(new Date(), input.timezone),
            customers: customers.size,
            contracts: groups.length,
            installments: groups.reduce((sum, group) => sum + group.items.length, 0),
            without_phone: groups.filter((group) => !group.phone).length,
            without_email: groups.filter((group) => !group.email).length,
            totals: [...totals.values()].map((entry) => ({
                ...entry,
                total_label: (0, payment_reminder_util_1.formatReminderMoney)(entry.total, entry.currency),
                interest_label: (0, payment_reminder_util_1.formatReminderMoney)(entry.interest, entry.currency),
            })),
            sample: {
                is_example: !groups.length,
                customer_name: sampleGroup.customer_name,
                contract_number: sampleGroup.contract_number,
                caption: (0, payment_reminder_util_1.buildPaymentReminderCaption)(sampleGroup, input.message_template),
                image: sampleImage,
            },
            recipients: groups.slice(0, 100).map((group) => this.groupView(group)),
        };
    }
    async sendNow(tenantId, userId, id) {
        const rule = await this.requireRule(tenantId, id);
        const config = (0, payment_reminder_util_1.normalizeReminderConfig)(rule.config);
        const groups = await this.reminders.findGroups(tenantId, config, (0, notification_schedule_util_1.localToday)(new Date(), rule.timezone));
        return this.sendGroups(tenantId, rule, groups, {
            userId,
            trigger: 'manual',
            slotKey: (0, notification_schedule_util_1.manualSlotKey)(new Date(), rule.timezone),
        });
    }
    async runScheduled(rule, now = new Date()) {
        const timezone = (0, notification_schedule_util_1.resolveTimeZone)(rule.timezone);
        const slot = (0, notification_schedule_util_1.latestDueSlot)(rule.send_times ?? [], now, timezone);
        if (!(0, notification_schedule_util_1.shouldRunSlot)(slot, rule.last_slot_key))
            return null;
        const claim = await this.ruleRepo
            .createQueryBuilder()
            .update(notification_rule_entity_1.NotificationRule)
            .set({ last_slot_key: slot, last_run_at: () => 'CURRENT_TIMESTAMP' })
            .where('id = :id', { id: rule.id })
            .andWhere('enabled = 1')
            .andWhere('(last_slot_key IS NULL OR last_slot_key < :slot)', { slot })
            .execute();
        if (!claim.affected)
            return null;
        const config = (0, payment_reminder_util_1.normalizeReminderConfig)(rule.config);
        const todayKey = (0, notification_schedule_util_1.localDateKey)(now, timezone);
        const groups = await this.reminders.findGroups(rule.tenant_id, config, (0, notification_schedule_util_1.localToday)(now, timezone));
        const lastDates = await this.reminders.lastScheduledDates(rule.id);
        return this.sendGroups(rule.tenant_id, rule, groups, {
            userId: rule.created_by || '',
            trigger: 'scheduled',
            slotKey: slot,
            channelFilter: (group, channel) => (0, notification_schedule_util_1.isRepeatAllowed)(lastDates.get((0, payment_reminder_service_1.repeatKey)(group.customer_id, group.contract_id, channel)), todayKey, config.repeat_every_days),
        });
    }
    async sendGroups(tenantId, rule, groups, options) {
        const summary = {
            customers: new Set(groups.map((group) => group.customer_id)).size,
            contracts: groups.length,
            sent: 0,
            queued: 0,
            failed: 0,
            skipped: 0,
            duplicate: 0,
        };
        const channels = (rule.channels ?? []);
        const brandingCache = new Map();
        const whatsappConnected = channels.includes('whatsapp')
            ? await this.reminders.isWhatsappConnected(tenantId)
            : false;
        if (!options.userId) {
            this.logger.warn(`La regla ${rule.id} no tiene usuario creador; se omite el envío.`);
            return summary;
        }
        for (const group of groups) {
            const allowed = options.channelFilter
                ? channels.filter((channel) => options.channelFilter(group, channel))
                : channels;
            if (!allowed.length)
                continue;
            const results = await this.reminders.sendGroup(tenantId, group, {
                channels: allowed,
                rule,
                trigger: options.trigger,
                slotKey: options.slotKey,
                userId: options.userId,
                brandingCache,
                whatsappConnected,
            });
            results.forEach((result) => (summary[result.status] += 1));
        }
        return summary;
    }
    async composeForContract(tenantId, contractId) {
        await this.requireContract(tenantId, contractId);
        const group = await this.contractGroup(tenantId, contractId);
        return {
            has_overdue: !!group,
            whatsapp_connected: await this.reminders.isWhatsappConnected(tenantId),
            caption: group ? (0, payment_reminder_util_1.buildPaymentReminderCaption)(group) : '',
            ...(group ? this.groupView(group) : {}),
        };
    }
    async sendForContract(tenantId, userId, contractId, dto) {
        await this.requireContract(tenantId, contractId);
        const kinds = (dto.kinds?.length ? dto.kinds : undefined);
        const group = await this.contractGroup(tenantId, contractId, kinds);
        if (!group)
            throw new common_1.BadRequestException('Este contrato no tiene pagos vencidos.');
        const channels = (dto.channels?.length ? dto.channels : ['whatsapp']);
        const results = await this.reminders.sendGroup(tenantId, group, {
            channels,
            rule: null,
            trigger: 'manual',
            slotKey: `manual:${new Date().toISOString().slice(0, 19)}`,
            userId,
            caption: dto.message,
            phone: dto.phone?.trim() || null,
            email: dto.email?.trim() || null,
        });
        return { results };
    }
    async contractGroup(tenantId, contractId, kinds) {
        const config = (0, payment_reminder_util_1.normalizeReminderConfig)({ kinds, min_days_overdue: 1, repeat_every_days: 1 });
        const groups = await this.reminders.findGroups(tenantId, config, (0, notification_schedule_util_1.localToday)(new Date(), notifications_constants_1.DEFAULT_NOTIFICATION_TIMEZONE), contractId);
        return groups[0] ?? null;
    }
    async deliveries(tenantId, query) {
        const page = Math.max(1, Number(query.page) || 1);
        const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
        const qb = this.deliveryRepo
            .createQueryBuilder('d')
            .leftJoin('d.rule', 'r')
            .addSelect(['r.id', 'r.name'])
            .where('d.tenant_id = :tenantId', { tenantId });
        if (query.rule_id)
            qb.andWhere('d.rule_id = :ruleId', { ruleId: query.rule_id });
        if (query.contract_id)
            qb.andWhere('d.contract_id = :contractId', { contractId: query.contract_id });
        if (query.channel)
            qb.andWhere('d.channel = :channel', { channel: query.channel });
        if (query.status)
            qb.andWhere('d.status = :status', { status: query.status });
        if (query.trigger)
            qb.andWhere('d.trigger = :trigger', { trigger: query.trigger });
        if (query.search?.trim()) {
            const term = `%${query.search.trim()}%`;
            qb.andWhere("(d.recipient LIKE :term OR JSON_UNQUOTE(JSON_EXTRACT(d.payload, '$.customer_name')) LIKE :term OR JSON_UNQUOTE(JSON_EXTRACT(d.payload, '$.contract_number')) LIKE :term)", { term });
        }
        qb.orderBy('d.created_at', 'DESC');
        const [rows, total] = await qb.skip((page - 1) * limit).take(limit).getManyAndCount();
        const totalPages = Math.ceil(total / limit);
        return {
            data: rows.map((row) => ({
                id: row.id,
                rule_id: row.rule_id,
                rule_name: row.rule?.name ?? null,
                customer_id: row.customer_id,
                contract_id: row.contract_id,
                channel: row.channel,
                status: row.status,
                trigger: row.trigger,
                slot_key: row.slot_key,
                recipient: row.recipient,
                error_message: row.error_message,
                whatsapp_message_id: row.whatsapp_message_id,
                payload: row.payload,
                created_at: row.created_at,
            })),
            total,
            page,
            limit,
            totalPages,
            hasNext: page < totalPages,
            hasPrev: page > 1,
        };
    }
    async requireRule(tenantId, id) {
        const rule = await this.ruleRepo.findOne({ where: { id, tenant_id: tenantId } });
        if (!rule)
            throw new common_1.NotFoundException('No se encontró la notificación.');
        return rule;
    }
    async requireContract(tenantId, contractId) {
        const exists = await this.contractRepo.exist({ where: { id: contractId, tenant_id: tenantId } });
        if (!exists)
            throw new common_1.NotFoundException('No se encontró el contrato.');
    }
    cleanTemplate(value) {
        const text = value?.replace(/\r\n/g, '\n').trim();
        if (!text || text === payment_reminder_util_1.DEFAULT_PAYMENT_REMINDER_TEMPLATE.trim())
            return null;
        return text;
    }
    groupView(group) {
        return {
            customer_id: group.customer_id,
            customer_name: group.customer_name,
            contract_id: group.contract_id,
            contract_number: group.contract_number,
            lot: group.lot,
            phone: group.phone,
            email: group.email,
            currency: group.currency,
            items: group.items,
            pending_total: group.pending_total,
            interest_total: group.interest_total,
            total_due: group.total_due,
            total_label: (0, payment_reminder_util_1.formatReminderMoney)(group.total_due, group.currency),
            max_days_overdue: group.max_days_overdue,
        };
    }
    exampleGroup() {
        return {
            contract_id: 'example',
            contract_number: 'CONT-1-01',
            fiscal_configuration_id: null,
            currency: 'USD',
            lot: 'lote 1, manzana 6',
            customer_id: 0,
            customer_name: 'Ana López',
            first_name: 'Ana',
            phone: '',
            email: '',
            items: [
                { id: 'a', kind: 'payment', payment_number: '3', due_date: '2026-10-05', days_overdue: 58, pending: 250, interest: 25, total: 275 },
                { id: 'b', kind: 'payment', payment_number: '4', due_date: '2026-11-05', days_overdue: 27, pending: 250, interest: 25, total: 275 },
            ],
            pending_total: 500,
            interest_total: 50,
            total_due: 550,
            max_days_overdue: 58,
        };
    }
    toView(rule) {
        const config = (0, payment_reminder_util_1.normalizeReminderConfig)(rule.config);
        const sendTimes = Array.isArray(rule.send_times) ? rule.send_times : [];
        return {
            id: rule.id,
            type: rule.type,
            name: rule.name,
            description: rule.description,
            channels: rule.channels ?? [],
            enabled: !!rule.enabled,
            times_per_day: Number(rule.times_per_day) || 1,
            send_times: sendTimes,
            timezone: rule.timezone,
            config,
            message_template: rule.message_template ?? payment_reminder_util_1.DEFAULT_PAYMENT_REMINDER_TEMPLATE,
            uses_default_message: !rule.message_template,
            schedule_summary: (0, notification_schedule_util_1.scheduleSummary)(sendTimes),
            last_run_at: rule.last_run_at,
            last_slot_key: rule.last_slot_key,
            created_by: rule.created_by,
            created_at: rule.created_at,
            updated_at: rule.updated_at,
        };
    }
};
exports.NotificationRulesService = NotificationRulesService;
exports.NotificationRulesService = NotificationRulesService = NotificationRulesService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(notification_rule_entity_1.NotificationRule)),
    __param(1, (0, typeorm_1.InjectRepository)(notification_delivery_entity_1.NotificationDelivery)),
    __param(2, (0, typeorm_1.InjectRepository)(contract_entity_1.Contract)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        payment_reminder_service_1.PaymentReminderService])
], NotificationRulesService);
//# sourceMappingURL=notification-rules.service.js.map