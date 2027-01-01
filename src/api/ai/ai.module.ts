import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThirdPartyConfig } from '../../entities/integrations/third-party-config.entity';
import { RBACModule } from '../rbac/rbac.module';
import { WhatsappModule } from '../whatsapp/whatsapp.module';
import { AiController } from './ai.controller';
import { AiSecretCipherService } from './services/ai-secret-cipher.service';
import { AiSettingsService } from './services/ai-settings.service';
import { AgentLoopService } from './services/agent-loop.service';
import { AiClientService } from './services/ai-client.service';
import { DriverLicenseReaderService } from './services/driver-license-reader.service';
import { BankCoverReaderService } from './services/bank-cover-reader.service';
import { SalesOrderAssistantService } from './services/sales-order-assistant.service';
import { PurchaseOrderAssistantService } from './services/purchase-order-assistant.service';
import { CentralAssistantService } from './services/central-assistant.service';
import { AssistantToolsService } from './services/assistant-tools.service';
import { AssistantMetricsService } from './services/assistant-metrics.service';
import { S3Service } from '../../common/services/s3.service';

@Module({
  imports: [TypeOrmModule.forFeature([ThirdPartyConfig]), RBACModule, WhatsappModule],
  controllers: [AiController],
  providers: [AiSecretCipherService, AiSettingsService, AiClientService, AgentLoopService, DriverLicenseReaderService, BankCoverReaderService, SalesOrderAssistantService, PurchaseOrderAssistantService, CentralAssistantService, AssistantToolsService, AssistantMetricsService, S3Service],
  exports: [AiClientService, AiSettingsService, AgentLoopService],
})
export class AiModule {}
