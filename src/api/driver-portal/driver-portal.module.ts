import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Shipping } from '../../entities/logistics/shipping.entity';
import { ShippingStop } from '../../entities/logistics/shipping-stop.entity';
import { ShippingStopLine } from '../../entities/logistics/shipping-stop-line.entity';
import { SalesOrderDetail } from '../../entities/sales-orders/sales-order-detail.entity';
import { S3Service } from '../../common/services/s3.service';
import { AuthModule } from '../auth/auth.module';
import { RBACModule } from '../rbac/rbac.module';
import { ShippingsModule } from '../shippings/shippings.module';
import { DriverPortalController } from './driver-portal.controller';
import { DriverPortalService } from './driver-portal.service';

/** Portal del chofer (móvil): su envío y el pre-reporte de cada entrega. */
@Module({
  imports: [
    TypeOrmModule.forFeature([Shipping, ShippingStop, ShippingStopLine, SalesOrderDetail]),
    AuthModule,
    RBACModule,
    ShippingsModule,
  ],
  controllers: [DriverPortalController],
  providers: [DriverPortalService, S3Service],
})
export class DriverPortalModule {}
