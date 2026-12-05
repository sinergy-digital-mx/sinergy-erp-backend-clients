import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  OnGatewayConnection,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';

/**
 * Avisos en tiempo real (Socket.IO). Cada cliente se autentica con su JWT y entra al
 * cuarto de su organización (`tenant:<id>`). Los servicios llaman `emitToTenant`.
 * Ruta: `/api/socket.io` (pasa por el mismo proxy que el API).
 */
@WebSocketGateway({
  path: '/api/socket.io',
  cors: { origin: true, credentials: true },
})
export class RealtimeGateway implements OnGatewayConnection {
  private readonly logger = new Logger(RealtimeGateway.name);

  @WebSocketServer()
  server: Server;

  constructor(private readonly jwt: JwtService) {}

  async handleConnection(client: Socket): Promise<void> {
    try {
      const raw =
        (client.handshake.auth?.token as string | undefined) ||
        String(client.handshake.headers?.authorization ?? '').replace(/^Bearer\s+/i, '');
      if (!raw) throw new Error('sin token');
      const payload = await this.jwt.verifyAsync<{ sub: string; tenant_id: string }>(raw, {
        secret: process.env.JWT_SECRET,
      });
      if (!payload?.tenant_id) throw new Error('token sin organización');
      client.data.tenantId = payload.tenant_id;
      client.data.userId = payload.sub;
      await client.join(`tenant:${payload.tenant_id}`);
    } catch (err) {
      this.logger.debug(`Socket rechazado: ${(err as Error).message}`);
      client.disconnect(true);
    }
  }

  emitToTenant(tenantId: string, event: string, payload: unknown): void {
    if (!this.server || !tenantId) return;
    try {
      this.server.to(`tenant:${tenantId}`).emit(event, payload);
    } catch (err) {
      this.logger.warn(`No se pudo emitir ${event}: ${(err as Error).message}`);
    }
  }
}
