import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { ShippingDriversService } from './services/shipping-drivers.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Shipping } from '../../entities/logistics/shipping.entity';
import { ShippingStop } from '../../entities/logistics/shipping-stop.entity';
import { ShippingStopLine } from '../../entities/logistics/shipping-stop-line.entity';
import { S3Service } from '../../common/services/s3.service';
import { ShippingDeliveryService } from './services/shipping-delivery.service';
import { ShippingDriverNotice } from '../../entities/logistics/shipping-driver-notice.entity';
import { DriverNoticesService } from './services/driver-notices.service';
import { ShippingStopMoveService } from './services/shipping-stop-move.service';
import { Truck } from '../../entities/logistics/truck.entity';
import { Warehouse } from '../../entities/warehouse/warehouse.entity';
import { BillingBranch } from '../../entities/billing/billing-branch.entity';
import { User } from '../../entities/users/user.entity';
import { SalesOrder } from '../../entities/sales-orders/sales-order.entity';
import { SalesOrderDetail } from '../../entities/sales-orders/sales-order-detail.entity';
import { ElectronicInvoicingModule } from '../electronic-invoicing/electronic-invoicing.module';
import { CartaPorteService } from './services/carta-porte.service';
import { CartaPortePdfService } from './services/carta-porte-pdf.service';
import { CustomerAddress } from '../../entities/customers/customer-address.entity';
import { AuthModule } from '../auth/auth.module';
import { RBACModule } from '../rbac/rbac.module';
import { ShippingsController } from './shippings.controller';
import { ShippingsService } from './shippings.service';
import { InventoryModule } from '../inventory/inventory.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Shipping,
      ShippingStop,
      ShippingStopLine,
      ShippingDriverNotice,
      Truck,
      Warehouse,
      BillingBranch,
      User,
      SalesOrder,
      SalesOrderDetail,
      CustomerAddress,
    ]),
    AuthModule,
    RBACModule,
    ElectronicInvoicingModule,
    InventoryModule,
    UsersModule,
  ],
  controllers: [ShippingsController],
  providers: [
    ShippingsService,
    CartaPorteService,
    CartaPortePdfService,
    ShippingDeliveryService,
    S3Service,
    ShippingDriversService,
    DriverNoticesService,
    ShippingStopMoveService,
  ],
  exports: [ShippingsService, ShippingDeliveryService, DriverNoticesService],
})
export class ShippingsModule {}
