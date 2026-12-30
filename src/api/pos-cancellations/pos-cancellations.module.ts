import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PosCancellationRequest } from '../../entities/pos/pos-cancellation-request.entity';
import { PosSettingsModule } from '../pos-configuration/pos-settings.module';
import { PosCancellationsService } from './pos-cancellations.service';

/** Sin rutas propias: la usan órdenes, cotizaciones y Caja (`tenant/pos/cancellation-requests`). */
@Module({
  imports: [TypeOrmModule.forFeature([PosCancellationRequest]), PosSettingsModule],
  providers: [PosCancellationsService],
  exports: [PosCancellationsService],
})
export class PosCancellationsModule {}
