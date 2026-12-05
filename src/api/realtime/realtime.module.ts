import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { RealtimeGateway } from './realtime.gateway';
import { ControlDeskSettingsService } from './control-desk-settings.service';

/**
 * Global: cualquier servicio puede inyectar `RealtimeGateway` (avisos en vivo) y
 * `ControlDeskSettingsService` (interruptores del proceso de Mesa de Control).
 */
@Global()
@Module({
  imports: [JwtModule.register({ secret: process.env.JWT_SECRET })],
  providers: [RealtimeGateway, ControlDeskSettingsService],
  exports: [RealtimeGateway, ControlDeskSettingsService],
})
export class RealtimeModule {}
