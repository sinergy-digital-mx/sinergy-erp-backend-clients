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
exports.PublicLeadsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const public_leads_service_1 = require("./public-leads.service");
const submit_public_lead_dto_1 = require("./dto/submit-public-lead.dto");
let PublicLeadsController = class PublicLeadsController {
    publicLeadsService;
    constructor(publicLeadsService) {
        this.publicLeadsService = publicLeadsService;
    }
    submit(dto, req) {
        const forwarded = String(req.headers?.['x-forwarded-for'] ?? '').split(',')[0].trim();
        const ip = forwarded || req.ip || req.socket?.remoteAddress || 'unknown';
        return this.publicLeadsService.submit(dto, { ip, origin: req.headers?.origin });
    }
};
exports.PublicLeadsController = PublicLeadsController;
__decorate([
    (0, common_1.Post)(),
    (0, common_1.HttpCode)(202),
    (0, swagger_1.ApiOperation)({ summary: 'Recibe el formulario de contacto de un sitio público y crea el lead en su empresa' }),
    (0, swagger_1.ApiResponse)({ status: 202, description: 'Recibido' }),
    (0, swagger_1.ApiResponse)({ status: 403, description: 'Origen no permitido o captcha inválido' }),
    (0, swagger_1.ApiResponse)({ status: 429, description: 'Demasiados envíos' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [submit_public_lead_dto_1.SubmitPublicLeadDto, Object]),
    __metadata("design:returntype", void 0)
], PublicLeadsController.prototype, "submit", null);
exports.PublicLeadsController = PublicLeadsController = __decorate([
    (0, swagger_1.ApiTags)('Public Leads'),
    (0, common_1.Controller)('public/leads'),
    __metadata("design:paramtypes", [public_leads_service_1.PublicLeadsService])
], PublicLeadsController);
//# sourceMappingURL=public-leads.controller.js.map