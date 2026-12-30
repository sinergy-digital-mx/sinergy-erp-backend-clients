import { Module } from '@nestjs/common';
import { S3Service } from '../../common/services/s3.service';
import { AiModule } from '../ai/ai.module';
import { AuthModule } from '../auth/auth.module';
import { MailerConfigurationModule } from '../mailer-configuration/mailer-configuration.module';
import { ProductsModule } from '../products/products.module';
import { RBACModule } from '../rbac/rbac.module';
import { PriceAgentController } from './controllers/price-agent.controller';
import { PriceListFilesController } from './controllers/price-list-files.controller';
import { PriceListVersionsController } from './controllers/price-list-versions.controller';
import { PurchaseCostsController } from './controllers/purchase-costs.controller';
import { PriceAgentDataService } from './services/price-agent-data.service';
import { PriceAgentService } from './services/price-agent.service';
import { PriceListExportService } from './services/price-list-export.service';
import { PriceListFormatService } from './services/price-list-format.service';
import { PriceListScheduleService } from './services/price-list-schedule.service';
import { PriceListSendService } from './services/price-list-send.service';
import { PriceListVersionsService } from './services/price-list-versions.service';
import { PriceRuleService } from './services/price-rule.service';
import { PriceUpdateDataService } from './services/price-update-data.service';
import { PurchaseCostService } from './services/purchase-cost.service';

@Module({
  imports: [AiModule, AuthModule, RBACModule, MailerConfigurationModule, ProductsModule],
  controllers: [PriceAgentController, PriceListVersionsController, PriceListFilesController, PurchaseCostsController],
  providers: [
    PriceUpdateDataService,
    PriceRuleService,
    PriceListVersionsService,
    PurchaseCostService,
    PriceListExportService,
    PriceListFormatService,
    PriceListSendService,
    PriceListScheduleService,
    PriceAgentDataService,
    PriceAgentService,
    S3Service,
  ],
})
export class PriceUpdatesModule {}
