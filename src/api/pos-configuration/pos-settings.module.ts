import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PosSettings } from '../../entities/pos/pos-settings.entity';
import { RBACModule } from '../rbac/rbac.module';
import { PosSettingsController } from './pos-settings.controller';
import { PosSettingsService } from './services/pos-settings.service';

/** Configuración › Punto de venta (por organización). */
@Module({
  imports: [TypeOrmModule.forFeature([PosSettings]), RBACModule],
  controllers: [PosSettingsController],
  providers: [PosSettingsService],
  exports: [PosSettingsService],
})
export class PosSettingsModule {}
