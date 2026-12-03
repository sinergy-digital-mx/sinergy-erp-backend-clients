"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationsModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const contract_entity_1 = require("../../entities/contracts/contract.entity");
const contract_downpayment_payment_entity_1 = require("../../entities/contracts/contract-downpayment-payment.entity");
const payment_entity_1 = require("../../entities/contracts/payment.entity");
const notification_delivery_entity_1 = require("../../entities/notifications/notification-delivery.entity");
const notification_rule_entity_1 = require("../../entities/notifications/notification-rule.entity");
const auth_module_1 = require("../auth/auth.module");
const payments_module_1 = require("../contracts/contract-payments/payments.module");
const rbac_module_1 = require("../rbac/rbac.module");
const whatsapp_module_1 = require("../whatsapp/whatsapp.module");
const notifications_controller_1 = require("./notifications.controller");
const notification_rules_service_1 = require("./services/notification-rules.service");
const notification_scheduler_service_1 = require("./services/notification-scheduler.service");
const payment_reminder_service_1 = require("./services/payment-reminder.service");
let NotificationsModule = class NotificationsModule {
};
exports.NotificationsModule = NotificationsModule;
exports.NotificationsModule = NotificationsModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([
                notification_rule_entity_1.NotificationRule,
                notification_delivery_entity_1.NotificationDelivery,
                contract_entity_1.Contract,
                payment_entity_1.Payment,
                contract_downpayment_payment_entity_1.ContractDownpaymentPayment,
            ]),
            auth_module_1.AuthModule,
            rbac_module_1.RBACModule,
            whatsapp_module_1.WhatsappModule,
            payments_module_1.PaymentsModule,
        ],
        controllers: [notifications_controller_1.NotificationsController],
        providers: [payment_reminder_service_1.PaymentReminderService, notification_rules_service_1.NotificationRulesService, notification_scheduler_service_1.NotificationSchedulerService],
        exports: [payment_reminder_service_1.PaymentReminderService],
    })
], NotificationsModule);
//# sourceMappingURL=notifications.module.js.map