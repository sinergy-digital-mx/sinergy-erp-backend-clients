import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { S3Service } from '../../common/services/s3.service';
import { EmailCampaign } from '../../entities/bulk-emails/email-campaign.entity';
import { EmailCampaignImage } from '../../entities/bulk-emails/email-campaign-image.entity';
import { EmailCampaignSettings } from '../../entities/bulk-emails/email-campaign-settings.entity';
import { AiModule } from '../ai/ai.module';
import { MailerConfigurationModule } from '../mailer-configuration/mailer-configuration.module';
import { RBACModule } from '../rbac/rbac.module';
import { BulkEmailsPublicController } from './bulk-emails-public.controller';
import { BulkEmailsController } from './bulk-emails.controller';
import { BulkEmailAudienceService } from './services/bulk-email-audience.service';
import { BulkEmailCampaignsService } from './services/bulk-email-campaigns.service';
import { BulkEmailEventsService } from './services/bulk-email-events.service';
import { BulkEmailSenderService } from './services/bulk-email-sender.service';
import { BulkEmailSettingsService } from './services/bulk-email-settings.service';
import { DesignAgentService } from './services/design-agent.service';
import { ResendClientService } from './services/resend-client.service';

/** Correos masivos: campañas con la cuenta de Resend de cada organización. */
@Module({
  imports: [TypeOrmModule.forFeature([EmailCampaign, EmailCampaignImage, EmailCampaignSettings]), RBACModule, MailerConfigurationModule, AiModule],
  controllers: [BulkEmailsController, BulkEmailsPublicController],
  providers: [
    BulkEmailAudienceService,
    BulkEmailCampaignsService,
    BulkEmailEventsService,
    BulkEmailSenderService,
    BulkEmailSettingsService,
    DesignAgentService,
    ResendClientService,
    S3Service,
  ],
})
export class BulkEmailsModule {}
