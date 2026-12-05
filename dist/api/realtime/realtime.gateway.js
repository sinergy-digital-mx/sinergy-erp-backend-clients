"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var RealtimeGateway_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.RealtimeGateway = void 0;
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const websockets_1 = require("@nestjs/websockets");
let RealtimeGateway = RealtimeGateway_1 = class RealtimeGateway {
    jwt;
    logger = new common_1.Logger(RealtimeGateway_1.name);
    server;
    constructor(jwt) {
        this.jwt = jwt;
    }
    async handleConnection(client) {
        try {
            const raw = client.handshake.auth?.token ||
                String(client.handshake.headers?.authorization ?? '').replace(/^Bearer\s+/i, '');
            if (!raw)
                throw new Error('sin token');
            const payload = await this.jwt.verifyAsync(raw, {
                secret: process.env.JWT_SECRET,
            });
            if (!payload?.tenant_id)
                throw new Error('token sin organización');
            client.data.tenantId = payload.tenant_id;
            client.data.userId = payload.sub;
            await client.join(`tenant:${payload.tenant_id}`);
        }
        catch (err) {
            this.logger.debug(`Socket rechazado: ${err.message}`);
            client.disconnect(true);
        }
    }
    emitToTenant(tenantId, event, payload) {
        if (!this.server || !tenantId)
            return;
        try {
            this.server.to(`tenant:${tenantId}`).emit(event, payload);
        }
        catch (err) {
            this.logger.warn(`No se pudo emitir ${event}: ${err.message}`);
        }
    }
};
exports.RealtimeGateway = RealtimeGateway;
__decorate([
    (0, websockets_1.WebSocketServer)(),
    __metadata("design:type", Function)
], RealtimeGateway.prototype, "server", void 0);
exports.RealtimeGateway = RealtimeGateway = RealtimeGateway_1 = __decorate([
    (0, websockets_1.WebSocketGateway)({
        path: '/api/socket.io',
        cors: { origin: true, credentials: true },
    }),
    __metadata("design:paramtypes", [jwt_1.JwtService])
], RealtimeGateway);
//# sourceMappingURL=realtime.gateway.js.map