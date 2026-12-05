import { JwtService } from '@nestjs/jwt';
import { OnGatewayConnection } from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
export declare class RealtimeGateway implements OnGatewayConnection {
    private readonly jwt;
    private readonly logger;
    server: Server;
    constructor(jwt: JwtService);
    handleConnection(client: Socket): Promise<void>;
    emitToTenant(tenantId: string, event: string, payload: unknown): void;
}
