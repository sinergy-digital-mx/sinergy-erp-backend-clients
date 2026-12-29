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
exports.PriceAgentController = void 0;
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const swagger_1 = require("@nestjs/swagger");
const agent_dto_1 = require("../../ai/dto/agent.dto");
const agent_input_util_1 = require("../../ai/utils/agent-input.util");
const jwt_auth_guard_1 = require("../../auth/jwt-auth.guard");
const require_permissions_decorator_1 = require("../../rbac/decorators/require-permissions.decorator");
const permission_guard_1 = require("../../rbac/guards/permission.guard");
const price_updates_constants_1 = require("../price-updates.constants");
const price_agent_service_1 = require("../services/price-agent.service");
const ENTER = ['Read', 'ViewMenu', 'Costs'].map((action) => ({ entityType: price_updates_constants_1.PRICE_UPDATE_ENTITY_CODE, action }));
let PriceAgentController = class PriceAgentController {
    agent;
    constructor(agent) {
        this.agent = agent;
    }
    turn(req, dto, files) {
        return this.agent.turn((0, agent_input_util_1.callerFrom)(req.user), {
            message: dto.message ?? '',
            history: (0, agent_input_util_1.parseHistory)(dto.history),
            files: files ?? [],
        });
    }
    confirm(req, dto) {
        return this.agent.confirm((0, agent_input_util_1.callerFrom)(req.user), dto.kind, dto.payload);
    }
};
exports.PriceAgentController = PriceAgentController;
__decorate([
    (0, common_1.Post)('turn'),
    (0, common_1.HttpCode)(200),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...ENTER),
    (0, common_1.UseInterceptors)((0, platform_express_1.FilesInterceptor)('files', 4, { limits: { fileSize: 11 * 1024 * 1024 } })),
    (0, swagger_1.ApiConsumes)('multipart/form-data'),
    (0, swagger_1.ApiOperation)({ summary: 'Un mensaje del chat. Los cambios regresan como tarjetas; no guarda nada' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.UploadedFiles)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, agent_dto_1.AgentTurnDto, Array]),
    __metadata("design:returntype", void 0)
], PriceAgentController.prototype, "turn", null);
__decorate([
    (0, common_1.Post)('confirm'),
    (0, common_1.HttpCode)(200),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...ENTER),
    (0, swagger_1.ApiOperation)({ summary: 'Guardar lo confirmado en una tarjeta' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, agent_dto_1.AgentConfirmDto]),
    __metadata("design:returntype", void 0)
], PriceAgentController.prototype, "confirm", null);
exports.PriceAgentController = PriceAgentController = __decorate([
    (0, swagger_1.ApiTags)('Actualización de precio · agente de IA'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('tenant/price-updates/agent'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, permission_guard_1.PermissionGuard),
    __metadata("design:paramtypes", [price_agent_service_1.PriceAgentService])
], PriceAgentController);
//# sourceMappingURL=price-agent.controller.js.map