"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BulkEmailsModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const s3_service_1 = require("../../common/services/s3.service");
const email_campaign_entity_1 = require("../../entities/bulk-emails/email-campaign.entity");
const email_campaign_image_entity_1 = require("../../entities/bulk-emails/email-campaign-image.entity");
const email_campaign_settings_entity_1 = require("../../entities/bulk-emails/email-campaign-settings.entity");
const ai_module_1 = require("../ai/ai.module");
const mailer_configuration_module_1 = require("../mailer-configuration/mailer-configuration.module");
const rbac_module_1 = require("../rbac/rbac.module");
const bulk_emails_public_controller_1 = require("./bulk-emails-public.controller");
const bulk_emails_controller_1 = require("./bulk-emails.controller");
const bulk_email_audience_service_1 = require("./services/bulk-email-audience.service");
const bulk_email_campaigns_service_1 = require("./services/bulk-email-campaigns.service");
const bulk_email_events_service_1 = require("./services/bulk-email-events.service");
const bulk_email_sender_service_1 = require("./services/bulk-email-sender.service");
const bulk_email_settings_service_1 = require("./services/bulk-email-settings.service");
const design_agent_service_1 = require("./services/design-agent.service");
const resend_client_service_1 = require("./services/resend-client.service");
let BulkEmailsModule = class BulkEmailsModule {
};
exports.BulkEmailsModule = BulkEmailsModule;
exports.BulkEmailsModule = BulkEmailsModule = __decorate([
    (0, common_1.Module)({
        imports: [typeorm_1.TypeOrmModule.forFeature([email_campaign_entity_1.EmailCampaign, email_campaign_image_entity_1.EmailCampaignImage, email_campaign_settings_entity_1.EmailCampaignSettings]), rbac_module_1.RBACModule, mailer_configuration_module_1.MailerConfigurationModule, ai_module_1.AiModule],
        controllers: [bulk_emails_controller_1.BulkEmailsController, bulk_emails_public_controller_1.BulkEmailsPublicController],
        providers: [
            bulk_email_audience_service_1.BulkEmailAudienceService,
            bulk_email_campaigns_service_1.BulkEmailCampaignsService,
            bulk_email_events_service_1.BulkEmailEventsService,
            bulk_email_sender_service_1.BulkEmailSenderService,
            bulk_email_settings_service_1.BulkEmailSettingsService,
            design_agent_service_1.DesignAgentService,
            resend_client_service_1.ResendClientService,
            s3_service_1.S3Service,
        ],
    })
], BulkEmailsModule);
//# sourceMappingURL=bulk-emails.module.js.map