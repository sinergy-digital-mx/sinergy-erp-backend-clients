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
exports.AiController = void 0;
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../auth/jwt-auth.guard");
const permission_guard_1 = require("../rbac/guards/permission.guard");
const require_permissions_decorator_1 = require("../rbac/decorators/require-permissions.decorator");
const ai_settings_service_1 = require("./services/ai-settings.service");
const ai_client_service_1 = require("./services/ai-client.service");
const driver_license_reader_service_1 = require("./services/driver-license-reader.service");
const bank_cover_reader_service_1 = require("./services/bank-cover-reader.service");
const update_ai_settings_dto_1 = require("./dto/update-ai-settings.dto");
const sales_order_assistant_dto_1 = require("./dto/sales-order-assistant.dto");
const sales_order_assistant_service_1 = require("./services/sales-order-assistant.service");
const purchase_order_assistant_service_1 = require("./services/purchase-order-assistant.service");
const purchase_order_assistant_dto_1 = require("./dto/purchase-order-assistant.dto");
const ai_constants_1 = require("./ai.constants");
const central_assistant_service_1 = require("./services/central-assistant.service");
const central_assistant_dto_1 = require("./dto/central-assistant.dto");
let AiController = class AiController {
    settings;
    client;
    driverLicense;
    bankCover;
    orderAssistant;
    centralAssistant;
    purchaseAssistant;
    constructor(settings, client, driverLicense, bankCover, orderAssistant, centralAssistant, purchaseAssistant) {
        this.settings = settings;
        this.client = client;
        this.driverLicense = driverLicense;
        this.bankCover = bankCover;
        this.orderAssistant = orderAssistant;
        this.centralAssistant = centralAssistant;
        this.purchaseAssistant = purchaseAssistant;
    }
    assistantWhatsapp(dto, file, req) {
        const user = req.user ?? {};
        return this.centralAssistant.sendWhatsapp({ tenantId: this.tenantId(req), userId: user.user_id ?? user.id, name: '' }, dto, file);
    }
    assistantTurn(dto, files, req) {
        const user = req.user ?? {};
        return this.centralAssistant.turn({
            tenantId: this.tenantId(req),
            userId: user.user_id ?? user.id,
            name: [user.first_name, user.last_name].filter(Boolean).join(' ') || user.email || '',
        }, { message: dto.message ?? '', history: parseJsonArray(dto.history) }, files ?? []);
    }
    readBankCover(file, req) {
        return this.bankCover.read(this.tenantId(req), file);
    }
    getSettings(req) {
        return this.settings.get(this.tenantId(req));
    }
    updateSettings(dto, req) {
        return this.settings.update(this.tenantId(req), req.user?.id ?? req.user?.user_id ?? null, dto);
    }
    removeSettings(req) {
        return this.settings.remove(this.tenantId(req));
    }
    test(req) {
        return this.client.testConnection(this.tenantId(req));
    }
    readDriverLicense(file, req) {
        return this.driverLicense.read(this.tenantId(req), file);
    }
    salesOrderTurn(dto, files, req) {
        return this.orderAssistant.turn(this.tenantId(req), {
            message: dto.message ?? '',
            history: parseJsonArray(dto.history),
            lines: parseJsonArray(dto.lines),
            customer_id: dto.customer_id?.trim() || null,
            billing_branch_id: dto.billing_branch_id?.trim() || null,
            notes: dto.notes?.trim() || null,
        }, files ?? []);
    }
    salesOrderProducts(search, branchId, req) {
        return this.orderAssistant.searchProducts(this.tenantId(req), search, branchId?.trim() || null);
    }
    salesOrderUnits(dto, req) {
        return this.orderAssistant.customerUnits(this.tenantId(req), dto.customer_id, dto.product_ids);
    }
    salesOrderLearn(dto, req) {
        return this.orderAssistant.learn(this.tenantId(req), dto.customer_id?.trim() || null, dto.items ?? []);
    }
    purchaseOrderTurn(dto, files, req) {
        return this.purchaseAssistant.turn(this.tenantId(req), {
            message: dto.message ?? '',
            history: parseJsonArray(dto.history),
            draft: parseJsonObject(dto.draft),
            vendor_id: dto.vendor_id?.trim() || null,
            billing_branch_id: dto.billing_branch_id?.trim() || null,
        }, files ?? []);
    }
    purchaseOrderProducts(search, branchId, req) {
        return this.purchaseAssistant.searchProducts(this.tenantId(req), search, branchId?.trim() || null);
    }
    purchaseOrderReview(dto, req) {
        return this.purchaseAssistant.review(this.tenantId(req), dto.vendor_id ?? null, dto.product_ids, dto.invoice_numbers);
    }
    purchaseOrderLearn(dto, req) {
        return this.purchaseAssistant.learn(this.tenantId(req), dto.vendor_id, dto.items);
    }
    tenantId(req) {
        return req.user.tenant_id ?? req.user.tenantId;
    }
};
exports.AiController = AiController;
__decorate([
    (0, common_1.Post)('assistant/whatsapp'),
    (0, common_1.HttpCode)(common_1.HttpStatus.ACCEPTED),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'whatsapp', action: 'Create' }),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('file', { limits: { fileSize: 16 * 1024 * 1024 } })),
    (0, swagger_1.ApiConsumes)('multipart/form-data'),
    (0, swagger_1.ApiOperation)({
        summary: 'Asistente IA: enviar por WhatsApp lo confirmado en la tarjeta',
        description: 'Texto y/o un archivo (imagen o PDF). Con save_phone="true" y customer_id guarda el número en el cliente.',
    }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.UploadedFile)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [central_assistant_dto_1.AssistantWhatsappSendDto, Object, Object]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "assistantWhatsapp", null);
__decorate([
    (0, common_1.Post)('assistant/turn'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, common_1.UseInterceptors)((0, platform_express_1.FilesInterceptor)('files', 4, { limits: { fileSize: 11 * 1024 * 1024 } })),
    (0, swagger_1.ApiConsumes)('multipart/form-data'),
    (0, swagger_1.ApiOperation)({
        summary: 'Asistente IA: un mensaje del chat (texto + fotos o PDF)',
        description: 'Solo con el submódulo ai_assistant. Las herramientas dependen de los permisos del usuario; las altas regresan como tarjetas que el usuario confirma.',
    }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.UploadedFiles)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [central_assistant_dto_1.CentralAssistantTurnDto, Array, Object]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "assistantTurn", null);
__decorate([
    (0, common_1.Post)('bank-cover'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, require_permissions_decorator_1.RequireAnyPermissions)({ entityType: 'vendors', action: 'Create' }, { entityType: 'vendors', action: 'Update' }),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('file', { limits: { fileSize: 10 * 1024 * 1024 } })),
    (0, swagger_1.ApiConsumes)('multipart/form-data'),
    (0, swagger_1.ApiOperation)({ summary: 'Leer la carátula bancaria de un proveedor: banco, CLABE, cuenta y titular. No la guarda' }),
    __param(0, (0, common_1.UploadedFile)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "readBankCover", null);
__decorate([
    (0, common_1.Get)('settings'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'settings', action: 'ViewMenu' }),
    (0, swagger_1.ApiOperation)({ summary: 'Configuración de IA (proveedor, modelo, últimos 4 de la llave)' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "getSettings", null);
__decorate([
    (0, common_1.Put)('settings'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'settings', action: 'ViewMenu' }),
    (0, swagger_1.ApiOperation)({ summary: 'Guardar proveedor, modelo y llave de IA (la llave se cifra)' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [update_ai_settings_dto_1.UpdateAiSettingsDto, Object]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "updateSettings", null);
__decorate([
    (0, common_1.Delete)('settings'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'settings', action: 'ViewMenu' }),
    (0, swagger_1.ApiOperation)({ summary: 'Quitar la IA de la organización' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "removeSettings", null);
__decorate([
    (0, common_1.Post)('settings/test'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'settings', action: 'ViewMenu' }),
    (0, swagger_1.ApiOperation)({ summary: 'Probar la llave y el modelo de IA' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "test", null);
__decorate([
    (0, common_1.Post)('driver-license/read'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Shipping', action: 'Read' }),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('file', { limits: { fileSize: 6 * 1024 * 1024 } })),
    (0, swagger_1.ApiConsumes)('multipart/form-data'),
    (0, swagger_1.ApiBody)({ schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } } }),
    (0, swagger_1.ApiOperation)({ summary: 'Leer la foto de la licencia del chofer con la IA de la organización' }),
    __param(0, (0, common_1.UploadedFile)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "readDriverLicense", null);
__decorate([
    (0, common_1.Post)('sales-order/turn'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'sales_orders', action: 'Create' }),
    (0, common_1.UseInterceptors)((0, platform_express_1.FilesInterceptor)('files', 6, { limits: { fileSize: 11 * 1024 * 1024 } })),
    (0, swagger_1.ApiConsumes)('multipart/form-data'),
    (0, swagger_1.ApiOperation)({ summary: 'Crear orden con IA: un mensaje del chat (texto + fotos, PDF o Excel) → renglones con su producto' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.UploadedFiles)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [sales_order_assistant_dto_1.SalesOrderAssistantTurnDto, Array, Object]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "salesOrderTurn", null);
__decorate([
    (0, common_1.Get)('sales-order/products'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'sales_orders', action: 'Create' }),
    (0, swagger_1.ApiOperation)({ summary: 'Crear orden con IA: buscar un producto a mano' }),
    __param(0, (0, common_1.Query)('search')),
    __param(1, (0, common_1.Query)('billing_branch_id')),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "salesOrderProducts", null);
__decorate([
    (0, common_1.Post)('sales-order/units'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'sales_orders', action: 'Create' }),
    (0, swagger_1.ApiOperation)({ summary: 'Crear orden con IA: unidades de cada producto y cuáles tienen precio en la lista del cliente' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [sales_order_assistant_dto_1.SalesOrderAssistantUnitsDto, Object]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "salesOrderUnits", null);
__decorate([
    (0, common_1.Post)('sales-order/learn'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'sales_orders', action: 'Create' }),
    (0, swagger_1.ApiOperation)({ summary: 'Crear orden con IA: recordar qué producto es cada referencia del cliente' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [sales_order_assistant_dto_1.SalesOrderAssistantLearnDto, Object]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "salesOrderLearn", null);
__decorate([
    (0, common_1.Post)('purchase-order/turn'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ai_constants_1.PURCHASE_ORDER_AI_ENTITY, action: ai_constants_1.PURCHASE_ORDER_AI_ACTION }),
    (0, common_1.UseInterceptors)((0, platform_express_1.FilesInterceptor)('files', 6, { limits: { fileSize: 11 * 1024 * 1024 } })),
    (0, swagger_1.ApiConsumes)('multipart/form-data'),
    (0, swagger_1.ApiOperation)({ summary: 'Crear orden de compra con IA: un mensaje del chat (texto + fotos, PDF o Excel) → proveedor, productos y gastos' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.UploadedFiles)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [purchase_order_assistant_dto_1.PurchaseOrderAssistantTurnDto, Array, Object]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "purchaseOrderTurn", null);
__decorate([
    (0, common_1.Get)('purchase-order/products'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ai_constants_1.PURCHASE_ORDER_AI_ENTITY, action: ai_constants_1.PURCHASE_ORDER_AI_ACTION }),
    (0, swagger_1.ApiOperation)({ summary: 'Crear orden de compra con IA: buscar un producto a mano' }),
    __param(0, (0, common_1.Query)('search')),
    __param(1, (0, common_1.Query)('billing_branch_id')),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "purchaseOrderProducts", null);
__decorate([
    (0, common_1.Post)('purchase-order/review'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ai_constants_1.PURCHASE_ORDER_AI_ENTITY, action: ai_constants_1.PURCHASE_ORDER_AI_ACTION }),
    (0, swagger_1.ApiOperation)({ summary: 'Crear orden de compra con IA: unidades y último costo de los productos, y facturas ya capturadas' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [purchase_order_assistant_dto_1.PurchaseOrderAssistantReviewDto, Object]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "purchaseOrderReview", null);
__decorate([
    (0, common_1.Post)('purchase-order/learn'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ai_constants_1.PURCHASE_ORDER_AI_ENTITY, action: ai_constants_1.PURCHASE_ORDER_AI_ACTION }),
    (0, swagger_1.ApiOperation)({ summary: 'Crear orden de compra con IA: recordar qué producto es cada referencia del proveedor' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [purchase_order_assistant_dto_1.PurchaseOrderAssistantLearnDto, Object]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "purchaseOrderLearn", null);
exports.AiController = AiController = __decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, permission_guard_1.PermissionGuard),
    (0, common_1.Controller)('tenant/ai'),
    (0, swagger_1.ApiTags)('AI'),
    (0, swagger_1.ApiBearerAuth)(),
    __metadata("design:paramtypes", [ai_settings_service_1.AiSettingsService,
        ai_client_service_1.AiClientService,
        driver_license_reader_service_1.DriverLicenseReaderService,
        bank_cover_reader_service_1.BankCoverReaderService,
        sales_order_assistant_service_1.SalesOrderAssistantService,
        central_assistant_service_1.CentralAssistantService,
        purchase_order_assistant_service_1.PurchaseOrderAssistantService])
], AiController);
function parseJsonArray(raw) {
    if (!raw)
        return [];
    try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    }
    catch {
        return [];
    }
}
function parseJsonObject(raw) {
    if (!raw)
        return {};
    try {
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    }
    catch {
        return {};
    }
}
//# sourceMappingURL=ai.controller.js.map