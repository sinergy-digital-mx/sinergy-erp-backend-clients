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
var NotificationSchedulerService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationSchedulerService = void 0;
exports.isNotificationsSchedulerEnabled = isNotificationsSchedulerEnabled;
const common_1 = require("@nestjs/common");
const schedule_1 = require("@nestjs/schedule");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const notification_rule_entity_1 = require("../../../entities/notifications/notification-rule.entity");
const notifications_constants_1 = require("../notifications.constants");
const notification_rules_service_1 = require("./notification-rules.service");
function isNotificationsSchedulerEnabled(value = process.env.NOTIFICATIONS_SCHEDULER_ENABLED) {
    const normalized = String(value ?? '').trim().toLowerCase();
    return !['false', '0', 'no', 'off'].includes(normalized);
}
let NotificationSchedulerService = NotificationSchedulerService_1 = class NotificationSchedulerService {
    ruleRepo;
    rules;
    logger = new common_1.Logger(NotificationSchedulerService_1.name);
    running = false;
    constructor(ruleRepo, rules) {
        this.ruleRepo = ruleRepo;
        this.rules = rules;
    }
    async tick() {
        if (!isNotificationsSchedulerEnabled() || this.running)
            return;
        this.running = true;
        try {
            await this.runDue();
        }
        catch (error) {
            this.logger.error(`Notificaciones programadas: ${error?.message}`);
        }
        finally {
            this.running = false;
        }
    }
    async runDue(now = new Date()) {
        const rules = await this.ruleRepo
            .createQueryBuilder('r')
            .innerJoin('tenant_modules', 'tm', 'tm.tenant_id = r.tenant_id AND tm.is_enabled = 1')
            .innerJoin('modules', 'm', 'm.id = tm.module_id AND m.code = :code', { code: notifications_constants_1.NOTIFICATIONS_MODULE_CODE })
            .where('r.enabled = 1')
            .getMany();
        for (const rule of rules) {
            try {
                const summary = await this.rules.runScheduled(rule, now);
                if (summary && (summary.contracts || summary.failed)) {
                    this.logger.log(`Regla "${rule.name}" (${rule.tenant_id}): ${summary.contracts} contratos · ` +
                        `${summary.queued} en cola · ${summary.sent} enviados · ${summary.failed} con error · ${summary.skipped} omitidos`);
                }
            }
            catch (error) {
                this.logger.error(`Regla ${rule.id}: ${error?.message}`);
            }
        }
    }
};
exports.NotificationSchedulerService = NotificationSchedulerService;
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_5_MINUTES),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], NotificationSchedulerService.prototype, "tick", null);
exports.NotificationSchedulerService = NotificationSchedulerService = NotificationSchedulerService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(notification_rule_entity_1.NotificationRule)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        notification_rules_service_1.NotificationRulesService])
], NotificationSchedulerService);
//# sourceMappingURL=notification-scheduler.service.js.map