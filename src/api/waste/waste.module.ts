import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WasteRecord } from '../../entities/waste/waste-record.entity';
import { InventoryBatch } from '../../entities/purchase-orders/inventory-batch.entity';
import { Module as ModuleEntity, TenantModule } from '../../entities/rbac';
import { AuthModule } from '../auth/auth.module';
import { InventoryStockLedgerModule } from '../inventory/inventory-stock-ledger.module';
import { WasteController } from './waste.controller';
import { WasteService } from './waste.service';

/**
 * Mermas. Exporta WasteService para que la recepción de OC
 * registre la merma dentro de su transacción (sin dependencia circular).
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([WasteRecord, InventoryBatch, ModuleEntity, TenantModule]),
    AuthModule,
    InventoryStockLedgerModule,
  ],
  controllers: [WasteController],
  providers: [WasteService],
  exports: [WasteService],
})
export class WasteModule {}
