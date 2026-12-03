import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Contract } from '../../entities/contracts/contract.entity';
import { ContractDownpaymentPayment } from '../../entities/contracts/contract-downpayment-payment.entity';
import { Payment } from '../../entities/contracts/payment.entity';
import { NotificationDelivery } from '../../entities/notifications/notification-delivery.entity';
import { NotificationRule } from '../../entities/notifications/notification-rule.entity';
import { AuthModule } from '../auth/auth.module';
import { PaymentsModule } from '../contracts/contract-payments/payments.module';
import { RBACModule } from '../rbac/rbac.module';
import { WhatsappModule } from '../whatsapp/whatsapp.module';
import { NotificationsController } from './notifications.controller';
import { NotificationRulesService } from './services/notification-rules.service';
import { NotificationSchedulerService } from './services/notification-scheduler.service';
import { PaymentReminderService } from './services/payment-reminder.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      NotificationRule,
      NotificationDelivery,
      Contract,
      Payment,
      ContractDownpaymentPayment,
    ]),
    AuthModule,
    RBACModule,
    WhatsappModule,
    PaymentsModule,
  ],
  controllers: [NotificationsController],
  providers: [PaymentReminderService, NotificationRulesService, NotificationSchedulerService],
  exports: [PaymentReminderService],
})
export class NotificationsModule {}
