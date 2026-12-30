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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AccessAssistantController = void 0;
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const swagger_1 = require("@nestjs/swagger");
const agent_input_util_1 = require("../ai/utils/agent-input.util");
const jwt_auth_guard_1 = require("../auth/jwt-auth.guard");
const access_assistant_dto_1 = require("./dto/access-assistant.dto");
const access_agent_service_1 = require("./services/access-agent.service");
const access_session_service_1 = require("./services/access-session.service");
let AccessAssistantController = class AccessAssistantController {
    sessions;
    agent;
    constructor(sessions, agent) {
        this.sessions = sessions;
        this.agent = agent;
    }
    open(req, dto) {
        return this.sessions.open(caller(req), dto.password);
    }
    close(req, dto) {
        return this.sessions.close(caller(req), dto.session_token);
    }
    turn(req, dto, files) {
        return this.agent.turn(caller(req), dto.session_token, {
            message: dto.message ?? '',
            history: (0, agent_input_util_1.parseHistory)(dto.history),
            files: files ?? [],
        });
    }
    confirm(req, dto) {
        return this.agent.confirm(caller(req), dto.session_token, dto.payload);
    }
};
exports.AccessAssistantController = AccessAssistantController;
__decorate([
    (0, common_1.Post)('session'),
    (0, common_1.HttpCode)(200),
    (0, swagger_1.ApiOperation)({
        summary: 'Abrir la sesión con la contraseña. Dura máximo 20 minutos, 10 sin uso',
    }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, access_assistant_dto_1.OpenAccessSessionDto]),
    __metadata("design:returntype", void 0)
], AccessAssistantController.prototype, "open", null);
__decorate([
    (0, common_1.Post)('session/close'),
    (0, common_1.HttpCode)(204),
    (0, swagger_1.ApiOperation)({ summary: 'Cerrar la sesión' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, access_assistant_dto_1.AccessSessionDto]),
    __metadata("design:returntype", void 0)
], AccessAssistantController.prototype, "close", null);
__decorate([
    (0, common_1.Post)('turn'),
    (0, common_1.HttpCode)(200),
    (0, common_1.UseInterceptors)((0, platform_express_1.FilesInterceptor)('files', 4, { limits: { fileSize: 11 * 1024 * 1024 } })),
    (0, swagger_1.ApiConsumes)('multipart/form-data'),
    (0, swagger_1.ApiOperation)({
        summary: 'Un mensaje del chat. Los cambios regresan como tarjetas; no guarda nada',
    }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.UploadedFiles)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, access_assistant_dto_1.AccessTurnDto, Array]),
    __metadata("design:returntype", void 0)
], AccessAssistantController.prototype, "turn", null);
__decorate([
    (0, common_1.Post)('confirm'),
    (0, common_1.HttpCode)(200),
    (0, swagger_1.ApiOperation)({
        summary: 'Aplicar el cambio de una tarjeta. Solo llega su id: el contenido está en el servidor',
    }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, access_assistant_dto_1.AccessConfirmDto]),
    __metadata("design:returntype", void 0)
], AccessAssistantController.prototype, "confirm", null);
exports.AccessAssistantController = AccessAssistantController = __decorate([
    (0, swagger_1.ApiTags)('Roles y permisos · asistente de IA'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('tenant/access-assistant'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    __metadata("design:paramtypes", [access_session_service_1.AccessSessionService,
        access_agent_service_1.AccessAgentService])
], AccessAssistantController);
function caller(req) {
    const from = (0, agent_input_util_1.callerFrom)(req.user ?? {});
    const header = req.headers?.['x-tenant-id'];
    if (header && header !== from.tenantId)
        throw new common_1.ForbiddenException('Solo puedes trabajar con tu propia empresa.');
    return from;
}
//# sourceMappingURL=access-assistant.controller.js.map