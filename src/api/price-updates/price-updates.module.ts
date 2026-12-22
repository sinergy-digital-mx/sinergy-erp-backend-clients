import { Module } from '@nestjs/common';
import { S3Service } from '../../common/services/s3.service';
import { AuthModule } from '../auth/auth.module';
import { MailerConfigurationModule } from '../mailer-configuration/mailer-configuration.module';
import { ProductsModule } from '../products/products.module';
import { RBACModule } from '../rbac/rbac.module';
import { PriceListVersionsController } from './controllers/price-list-versions.controller';
import { PriceListExportService } from './services/price-list-export.service';
import { PriceListSendService } from './services/price-list-send.service';
import { PriceListVersionsService } from './services/price-list-versions.service';
import { PriceRuleService } from './services/price-rule.service';
import { PriceUpdateDataService } from './services/price-update-data.service';

@Module({
  imports: [AuthModule, RBACModule, MailerConfigurationModule, ProductsModule],
  controllers: [PriceListVersionsController],
  providers: [
    PriceUpdateDataService,
    PriceRuleService,
    PriceListVersionsService,
    PriceListExportService,
    PriceListSendService,
    S3Service,
  ],
})
export class PriceUpdatesModule {}
