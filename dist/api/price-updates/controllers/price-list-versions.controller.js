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
exports.PriceListVersionsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../../auth/jwt-auth.guard");
const require_permissions_decorator_1 = require("../../rbac/decorators/require-permissions.decorator");
const permission_guard_1 = require("../../rbac/guards/permission.guard");
const price_list_version_dto_1 = require("../dto/price-list-version.dto");
const price_updates_constants_1 = require("../price-updates.constants");
const price_list_export_service_1 = require("../services/price-list-export.service");
const price_list_send_service_1 = require("../services/price-list-send.service");
const price_list_versions_service_1 = require("../services/price-list-versions.service");
const READ = [
    { entityType: price_updates_constants_1.PRICE_UPDATE_ENTITY_CODE, action: 'Read' },
    { entityType: price_updates_constants_1.PRICE_UPDATE_ENTITY_CODE, action: 'ViewMenu' },
];
let PriceListVersionsController = class PriceListVersionsController {
    versions;
    exporter;
    sender;
    constructor(versions, exporter, sender) {
        this.versions = versions;
        this.exporter = exporter;
        this.sender = sender;
    }
    list(query, req) {
        return this.versions.list(req.user.tenant_id, query);
    }
    create(dto, req) {
        return this.versions.createDraft(req.user.tenant_id, req.user.id ?? null, dto);
    }
    detail(id, req) {
        return this.versions.detail(req.user.tenant_id, id);
    }
    update(id, dto, req) {
        return this.versions.update(req.user.tenant_id, id, dto);
    }
    discard(id, req) {
        return this.versions.discard(req.user.tenant_id, id);
    }
    sheet(id, query, req) {
        return this.versions.sheet(req.user.tenant_id, id, query);
    }
    updateRow(id, productId, dto, req) {
        return this.versions.updateRow(req.user.tenant_id, id, productId, dto);
    }
    productHistory(id, productId, req) {
        return this.versions.productHistory(req.user.tenant_id, id, productId);
    }
    pullCost(id, productId, req) {
        return this.versions.pullCost(req.user.tenant_id, id, productId);
    }
    addList(id, dto, req) {
        return this.versions.addList(req.user.tenant_id, id, dto);
    }
    updateList(id, listId, dto, req) {
        return this.versions.updateList(req.user.tenant_id, id, listId, dto);
    }
    removeList(id, listId, req) {
        return this.versions.removeList(req.user.tenant_id, id, listId);
    }
    productOptions(id, query, req) {
        return this.versions.productOptions(req.user.tenant_id, id, query.search);
    }
    addProduct(id, dto, req) {
        return this.versions.addProduct(req.user.tenant_id, id, dto.product_id);
    }
    applyMargins(id, dto, req) {
        return this.versions.applyMargins(req.user.tenant_id, id, dto);
    }
    refresh(id, req) {
        return this.versions.refresh(req.user.tenant_id, id);
    }
    publish(id, dto, req) {
        return this.versions.publish(req.user.tenant_id, id, req.user.id ?? null, dto);
    }
    unschedule(id, req) {
        return this.versions.unschedule(req.user.tenant_id, id);
    }
    async export(id, query, req, res) {
        const file = await this.exporter.build(req.user.tenant_id, id, query.list_id, query.format);
        const record = await this.versions.findVersion(req.user.tenant_id, id);
        if (record.status !== 'draft') {
            await this.sender.logDownload(req.user.tenant_id, id, query.list_id, query.format, req.user.id ?? null);
        }
        const encoded = encodeURIComponent(file.filename);
        res.setHeader('Content-Type', file.mime);
        res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"; filename*=UTF-8''${encoded}`);
        res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');
        res.end(file.buffer);
    }
};
exports.PriceListVersionsController = PriceListVersionsController;
__decorate([
    (0, common_1.Get)(),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...READ),
    (0, swagger_1.ApiOperation)({ summary: 'Versiones de listas de precio y listas activas' }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [price_list_version_dto_1.QueryPriceListVersionsDto, Object]),
    __metadata("design:returntype", void 0)
], PriceListVersionsController.prototype, "list", null);
__decorate([
    (0, common_1.Post)(),
    (0, require_permissions_decorator_1.RequirePermission)(price_updates_constants_1.PRICE_UPDATE_ENTITY_CODE, 'Update'),
    (0, swagger_1.ApiOperation)({
        summary: 'Crear borrador',
        description: 'Trae solo los productos con precio en las listas elegidas. Una lista no puede estar en dos borradores.',
    }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [price_list_version_dto_1.CreatePriceListVersionDto, Object]),
    __metadata("design:returntype", void 0)
], PriceListVersionsController.prototype, "create", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...READ),
    (0, swagger_1.ApiOperation)({ summary: 'Detalle: listas incluidas, editables y conteos' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], PriceListVersionsController.prototype, "detail", null);
__decorate([
    (0, common_1.Patch)(':id'),
    (0, require_permissions_decorator_1.RequirePermission)(price_updates_constants_1.PRICE_UPDATE_ENTITY_CODE, 'Update'),
    (0, swagger_1.ApiOperation)({ summary: 'Nombre, notas y vigencia (borrador)' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, price_list_version_dto_1.UpdatePriceListVersionDto, Object]),
    __metadata("design:returntype", void 0)
], PriceListVersionsController.prototype, "update", null);
__decorate([
    (0, common_1.Delete)(':id'),
    (0, require_permissions_decorator_1.RequirePermission)(price_updates_constants_1.PRICE_UPDATE_ENTITY_CODE, 'Update'),
    (0, swagger_1.ApiOperation)({ summary: 'Descartar borrador' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], PriceListVersionsController.prototype, "discard", null);
__decorate([
    (0, common_1.Get)(':id/sheet'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...READ),
    (0, swagger_1.ApiOperation)({ summary: 'Hoja de la versión: costos y precios por lista y unidad' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Query)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, price_list_version_dto_1.QueryVersionSheetDto, Object]),
    __metadata("design:returntype", void 0)
], PriceListVersionsController.prototype, "sheet", null);
__decorate([
    (0, common_1.Patch)(':id/products/:productId'),
    (0, require_permissions_decorator_1.RequirePermission)(price_updates_constants_1.PRICE_UPDATE_ENTITY_CODE, 'Update'),
    (0, swagger_1.ApiOperation)({
        summary: 'Guardar costo o precios de un producto en el borrador',
        description: 'Si cambia el costo base se recalculan las listas editables con margen; los precios enviados se respetan.',
    }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Param)('productId', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, price_list_version_dto_1.UpdateVersionRowDto, Object]),
    __metadata("design:returntype", void 0)
], PriceListVersionsController.prototype, "updateRow", null);
__decorate([
    (0, common_1.Get)(':id/products/:productId/history'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...READ),
    (0, swagger_1.ApiOperation)({ summary: 'Versiones del costo de compra de un producto y sus precios en las listas publicadas' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Param)('productId', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", void 0)
], PriceListVersionsController.prototype, "productHistory", null);
__decorate([
    (0, common_1.Post)(':id/products/:productId/pull-cost'),
    (0, require_permissions_decorator_1.RequirePermission)(price_updates_constants_1.PRICE_UPDATE_ENTITY_CODE, 'Update'),
    (0, swagger_1.ApiOperation)({
        summary: 'Traer al borrador el último costo de compra de un producto',
        description: 'Recalcula sus precios y los de los productos que salen de él. Solo en borrador.',
    }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Param)('productId', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", void 0)
], PriceListVersionsController.prototype, "pullCost", null);
__decorate([
    (0, common_1.Post)(':id/lists'),
    (0, require_permissions_decorator_1.RequirePermission)(price_updates_constants_1.PRICE_UPDATE_ENTITY_CODE, 'Update'),
    (0, swagger_1.ApiOperation)({
        summary: 'Agregar lista al borrador',
        description: 'Agrega una lista activa que no esté en otro borrador, o crea una nueva con nombre y margen.',
    }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, price_list_version_dto_1.AddVersionListDto, Object]),
    __metadata("design:returntype", void 0)
], PriceListVersionsController.prototype, "addList", null);
__decorate([
    (0, common_1.Patch)(':id/lists/:listId'),
    (0, require_permissions_decorator_1.RequirePermission)(price_updates_constants_1.PRICE_UPDATE_ENTITY_CODE, 'Update'),
    (0, swagger_1.ApiOperation)({ summary: 'Cambiar nombre o margen de una lista del borrador' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Param)('listId', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, price_list_version_dto_1.UpdateVersionListDto, Object]),
    __metadata("design:returntype", void 0)
], PriceListVersionsController.prototype, "updateList", null);
__decorate([
    (0, common_1.Delete)(':id/lists/:listId'),
    (0, require_permissions_decorator_1.RequirePermission)(price_updates_constants_1.PRICE_UPDATE_ENTITY_CODE, 'Update'),
    (0, swagger_1.ApiOperation)({ summary: 'Quitar una lista del borrador (se pierde lo capturado en ella)' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Param)('listId', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", void 0)
], PriceListVersionsController.prototype, "removeList", null);
__decorate([
    (0, common_1.Get)(':id/product-options'),
    (0, require_permissions_decorator_1.RequirePermission)(price_updates_constants_1.PRICE_UPDATE_ENTITY_CODE, 'Update'),
    (0, swagger_1.ApiOperation)({ summary: 'Buscar productos que no están en el borrador' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Query)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, price_list_version_dto_1.QueryVersionProductsDto, Object]),
    __metadata("design:returntype", void 0)
], PriceListVersionsController.prototype, "productOptions", null);
__decorate([
    (0, common_1.Post)(':id/products'),
    (0, require_permissions_decorator_1.RequirePermission)(price_updates_constants_1.PRICE_UPDATE_ENTITY_CODE, 'Update'),
    (0, swagger_1.ApiOperation)({ summary: 'Agregar al borrador un producto sin precio en sus listas' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, price_list_version_dto_1.AddVersionProductDto, Object]),
    __metadata("design:returntype", void 0)
], PriceListVersionsController.prototype, "addProduct", null);
__decorate([
    (0, common_1.Post)(':id/apply-margins'),
    (0, require_permissions_decorator_1.RequirePermission)(price_updates_constants_1.PRICE_UPDATE_ENTITY_CODE, 'Update'),
    (0, swagger_1.ApiOperation)({ summary: 'Recalcular con margen todo el borrador' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, price_list_version_dto_1.ApplyMarginsDto, Object]),
    __metadata("design:returntype", void 0)
], PriceListVersionsController.prototype, "applyMargins", null);
__decorate([
    (0, common_1.Post)(':id/refresh'),
    (0, require_permissions_decorator_1.RequirePermission)(price_updates_constants_1.PRICE_UPDATE_ENTITY_CODE, 'Update'),
    (0, swagger_1.ApiOperation)({ summary: 'Traer al borrador todos los costos de compra y agregar productos nuevos' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], PriceListVersionsController.prototype, "refresh", null);
__decorate([
    (0, common_1.Post)(':id/publish'),
    (0, require_permissions_decorator_1.RequirePermission)(price_updates_constants_1.PRICE_UPDATE_ENTITY_CODE, 'Publish'),
    (0, swagger_1.ApiOperation)({
        summary: 'Publicar',
        description: 'Escribe los precios cambiados en las listas en uso. Reemplaza a las versiones con todas sus listas ya cubiertas. Con fecha y hora futuras queda programado y se publica solo.',
    }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, price_list_version_dto_1.PublishPriceListVersionDto, Object]),
    __metadata("design:returntype", void 0)
], PriceListVersionsController.prototype, "publish", null);
__decorate([
    (0, common_1.Delete)(':id/schedule'),
    (0, require_permissions_decorator_1.RequirePermission)(price_updates_constants_1.PRICE_UPDATE_ENTITY_CODE, 'Publish'),
    (0, swagger_1.ApiOperation)({ summary: 'Quitar la programación: vuelve a ser un borrador editable' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], PriceListVersionsController.prototype, "unschedule", null);
__decorate([
    (0, common_1.Get)(':id/export'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...READ),
    (0, swagger_1.ApiOperation)({ summary: 'Descargar una lista en PDF o Excel' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Query)()),
    __param(2, (0, common_1.Req)()),
    __param(3, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, price_list_version_dto_1.ExportPriceListDto, Object, Object]),
    __metadata("design:returntype", Promise)
], PriceListVersionsController.prototype, "export", null);
exports.PriceListVersionsController = PriceListVersionsController = __decorate([
    (0, swagger_1.ApiTags)('Actualización de precio · versiones'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('tenant/price-updates/versions'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, permission_guard_1.PermissionGuard),
    __metadata("design:paramtypes", [price_list_versions_service_1.PriceListVersionsService,
        price_list_export_service_1.PriceListExportService,
        price_list_send_service_1.PriceListSendService])
], PriceListVersionsController);
//# sourceMappingURL=price-list-versions.controller.js.map