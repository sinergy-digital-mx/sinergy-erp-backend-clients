import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Shipping } from '../../entities/logistics/shipping.entity';
import { ShippingStop } from '../../entities/logistics/shipping-stop.entity';
import { ShippingStopLine } from '../../entities/logistics/shipping-stop-line.entity';
import { AuthModule } from '../auth/auth.module';
import { RBACModule } from '../rbac/rbac.module';
import { ShippingsModule } from '../shippings/shippings.module';
import { InventoryModule } from '../inventory/inventory.module';
import { InventoryStockLedgerModule } from '../inventory/inventory-stock-ledger.module';
import { SalesOrdersModule } from '../sales-orders/sales-orders.module';
import { WasteModule } from '../waste/waste.module';
import { UnitReturnsController } from './unit-returns.controller';
import { UnitReturnsService } from './unit-returns.service';

/** Retorno de unidad: aprobación de entregas y cierre del envío. */
@Module({
  imports: [
    TypeOrmModule.forFeature([Shipping, ShippingStop, ShippingStopLine]),
    AuthModule,
    RBACModule,
    ShippingsModule,
    InventoryModule,
    InventoryStockLedgerModule,
    WasteModule,
    SalesOrdersModule,
  ],
  controllers: [UnitReturnsController],
  providers: [UnitReturnsService],
})
export class UnitReturnsModule {}
