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
exports.ShippingsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../auth/jwt-auth.guard");
const permission_guard_1 = require("../rbac/guards/permission.guard");
const require_permissions_decorator_1 = require("../rbac/decorators/require-permissions.decorator");
const shippings_service_1 = require("./shippings.service");
const jwt_permission_util_1 = require("../rbac/utils/jwt-permission.util");
function seesAllBranches(user) {
    return user?.hasAdminRole === true || (0, jwt_permission_util_1.userHasJwtPermission)(user, 'Shipping', 'ViewAllBranches');
}
const carta_porte_service_1 = require("./services/carta-porte.service");
const carta_porte_pdf_service_1 = require("./services/carta-porte-pdf.service");
const shipping_drivers_service_1 = require("./services/shipping-drivers.service");
const shipping_stop_move_service_1 = require("./services/shipping-stop-move.service");
const create_driver_dto_1 = require("./dto/create-driver.dto");
const shipping_dto_1 = require("./dto/shipping.dto");
let ShippingsController = class ShippingsController {
    service;
    cartaPorte;
    cartaPortePdf;
    drivers;
    stopMove;
    constructor(service, cartaPorte, cartaPortePdf, drivers, stopMove) {
        this.service = service;
        this.cartaPorte = cartaPorte;
        this.cartaPortePdf = cartaPortePdf;
        this.drivers = drivers;
        this.stopMove = stopMove;
    }
    preview(dto, req) {
        return this.service.preview(dto, req.user.tenant_id);
    }
    resolveOrders(dto, req) {
        return this.service.resolveOrders(dto, req.user.tenant_id);
    }
    create(dto, req) {
        return this.service.create(dto, req.user.tenant_id, req.user.id);
    }
    findAll(query, req) {
        return this.service.findAll(req.user.tenant_id, query, req.user.id, seesAllBranches(req.user));
    }
    findAvailableOrders(query, req) {
        return this.service.findAvailableOrders(req.user.tenant_id, query);
    }
    listDrivers(query, req) {
        return this.service.listDrivers(req.user.tenant_id, req.user.id, query.billing_branch_id, seesAllBranches(req.user));
    }
    createDriver(dto, req) {
        return this.drivers.createDriver(req.user.tenant_id, req.user.id, dto, seesAllBranches(req.user));
    }
    findOne(id, req) {
        return this.service.findOne(id, req.user.tenant_id);
    }
    stampCartaPorte(id, dto, req) {
        return this.cartaPorte.stamp(id, req.user.tenant_id, dto.peso_bruto_kg, dto.environment, dto.distances_km);
    }
    cartaPorteRoute(id, req) {
        return this.cartaPorte.route(id, req.user.tenant_id);
    }
    async downloadCartaPortePdf(id, req, res) {
        const { buffer, filename } = await this.cartaPortePdf.generate(id, req.user.tenant_id);
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.setHeader('Content-Length', buffer.length);
        res.send(buffer);
    }
    setStopAddress(id, salesOrderId, dto, req) {
        return this.service.setStopAddress(id, salesOrderId, dto.customer_address_id, req.user.tenant_id);
    }
    moveStop(id, salesOrderId, dto, req) {
        return this.stopMove.move(id, salesOrderId, dto, req.user.tenant_id, req.user.id);
    }
    addStops(id, dto, req) {
        return this.service.addStops(id, dto, req.user.tenant_id);
    }
    addTransfers(id, dto, req) {
        return this.service.addTransfers(id, dto, req.user.tenant_id);
    }
    recalculate(id, req) {
        return this.service.recalculateDistance(id, req.user.tenant_id);
    }
    updateCrew(id, dto, req) {
        return this.service.updateCrew(id, dto, req.user.tenant_id, req.user.id);
    }
    updateStatus(id, dto, req) {
        return this.service.updateStatus(id, dto, req.user.tenant_id, req.user.id);
    }
};
exports.ShippingsController = ShippingsController;
__decorate([
    (0, common_1.Post)('preview'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Shipping', action: 'Read' }),
    (0, swagger_1.ApiOperation)({ summary: 'Preview de ruta (km + GPS faltante, sin guardar)' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [shipping_dto_1.PreviewShippingDto, Object]),
    __metadata("design:returntype", void 0)
], ShippingsController.prototype, "preview", null);
__decorate([
    (0, common_1.Post)('resolve-orders'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Shipping', action: 'Read' }),
    (0, swagger_1.ApiOperation)({ summary: 'Resolver GPS de órdenes de venta' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [shipping_dto_1.ResolveOrdersDto, Object]),
    __metadata("design:returntype", void 0)
], ShippingsController.prototype, "resolveOrders", null);
__decorate([
    (0, common_1.Post)(),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Shipping', action: 'Create' }),
    (0, swagger_1.ApiOperation)({ summary: 'Crear envío con paradas' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [shipping_dto_1.CreateShippingDto, Object]),
    __metadata("design:returntype", void 0)
], ShippingsController.prototype, "create", null);
__decorate([
    (0, common_1.Get)(),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Shipping', action: 'Read' }),
    (0, swagger_1.ApiOperation)({ summary: 'Listar envíos' }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [shipping_dto_1.QueryShippingDto, Object]),
    __metadata("design:returntype", void 0)
], ShippingsController.prototype, "findAll", null);
__decorate([
    (0, common_1.Get)('available-orders'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Shipping', action: 'Read' }),
    (0, swagger_1.ApiOperation)({
        summary: 'Órdenes Surtida / Lista para entrega de la sucursal (elegibles para envío)',
    }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [shipping_dto_1.QueryAvailableShippingOrdersDto, Object]),
    __metadata("design:returntype", void 0)
], ShippingsController.prototype, "findAvailableOrders", null);
__decorate([
    (0, common_1.Get)('drivers'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Shipping', action: 'Read' }),
    (0, swagger_1.ApiOperation)({
        summary: 'Choferes activos para crear o editar un envío',
        description: 'No pide permiso de usuarios. Devuelve solo usuarios marcados como chofer y que no están inactivos ni eliminados.',
    }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [shipping_dto_1.QueryDriversDto, Object]),
    __metadata("design:returntype", void 0)
], ShippingsController.prototype, "listDrivers", null);
__decorate([
    (0, common_1.Post)('drivers'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Shipping', action: 'Read' }),
    (0, swagger_1.ApiOperation)({
        summary: 'Agregar chofer desde Logística',
        description: 'Crea un usuario que solo es chofer (rol "Chofer": Portal del chofer). No puede ser administrador ni tener otro perfil.',
    }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_driver_dto_1.CreateDriverDto, Object]),
    __metadata("design:returntype", void 0)
], ShippingsController.prototype, "createDriver", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Shipping', action: 'Read' }),
    (0, swagger_1.ApiOperation)({ summary: 'Detalle de envío' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], ShippingsController.prototype, "findOne", null);
__decorate([
    (0, common_1.Post)(':id/carta-porte'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Shipping', action: 'Update' }),
    (0, swagger_1.ApiOperation)({
        summary: 'Timbrar carta porte del viaje',
        description: 'CFDI de traslado con complemento Carta Porte 3.1. environment demo timbra en Finkok Demo para ver el PDF. Una carta porte de producción no se vuelve a timbrar.',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, shipping_dto_1.StampCartaPorteDto, Object]),
    __metadata("design:returntype", void 0)
], ShippingsController.prototype, "stampCartaPorte", null);
__decorate([
    (0, common_1.Get)(':id/carta-porte/route'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Shipping', action: 'Read' }),
    (0, swagger_1.ApiOperation)({
        summary: 'Ruta de la carta porte',
        description: 'Origen y destinos en el orden del CFDI, con GPS, para calcular los km por carretera de cada tramo.',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], ShippingsController.prototype, "cartaPorteRoute", null);
__decorate([
    (0, common_1.Get)(':id/carta-porte/pdf'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Shipping', action: 'Read' }),
    (0, swagger_1.ApiOperation)({ summary: 'PDF de la carta porte timbrada' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], ShippingsController.prototype, "downloadCartaPortePdf", null);
__decorate([
    (0, common_1.Patch)(':id/stops/:salesOrderId/address'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Shipping', action: 'Update' }),
    (0, swagger_1.ApiOperation)({
        summary: 'Elegir la dirección de entrega de una parada',
        description: 'Solo en envíos Creado. La parada queda con esa dirección del cliente y se recalcula la ruta.',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('salesOrderId')),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, shipping_dto_1.SetShippingStopAddressDto, Object]),
    __metadata("design:returntype", void 0)
], ShippingsController.prototype, "setStopAddress", null);
__decorate([
    (0, common_1.Post)(':id/stops/:salesOrderId/move'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Shipping', action: 'Update' }),
    (0, swagger_1.ApiOperation)({
        summary: 'Pasar una orden a otro viaje o quitarla (Creado o En Ruta)',
        description: 'Solo si el chofer no la ha iniciado ni reportado. Avisa a los choferes.',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('salesOrderId')),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, shipping_dto_1.MoveShippingStopDto, Object]),
    __metadata("design:returntype", void 0)
], ShippingsController.prototype, "moveStop", null);
__decorate([
    (0, common_1.Post)(':id/stops'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Shipping', action: 'Create' }),
    (0, swagger_1.ApiOperation)({ summary: 'Agregar paradas (solo estado Creado)' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, shipping_dto_1.AddShippingStopsDto, Object]),
    __metadata("design:returntype", void 0)
], ShippingsController.prototype, "addStops", null);
__decorate([
    (0, common_1.Post)(':id/transfers'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Shipping', action: 'Create' }),
    (0, swagger_1.ApiOperation)({
        summary: 'Agregar transferencias de inventario a un envío creado',
        description: 'El envío puede llevar varias transferencias de la misma sucursal de origen. Pasan a in_transit.',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, shipping_dto_1.AddShippingTransfersDto, Object]),
    __metadata("design:returntype", void 0)
], ShippingsController.prototype, "addTransfers", null);
__decorate([
    (0, common_1.Post)(':id/recalculate-distance'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Shipping', action: 'Update' }),
    (0, swagger_1.ApiOperation)({ summary: 'Recalcular distancia tras cargar GPS' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], ShippingsController.prototype, "recalculate", null);
__decorate([
    (0, common_1.Patch)(':id/crew'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Shipping', action: 'Update' }),
    (0, swagger_1.ApiOperation)({
        summary: 'Cambiar chofer y camión de un viaje creado o en ruta',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, shipping_dto_1.UpdateShippingCrewDto, Object]),
    __metadata("design:returntype", void 0)
], ShippingsController.prototype, "updateCrew", null);
__decorate([
    (0, common_1.Patch)(':id/status'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Shipping', action: 'Update' }),
    (0, swagger_1.ApiOperation)({ summary: 'Cambiar estado del envío' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, shipping_dto_1.UpdateShippingStatusDto, Object]),
    __metadata("design:returntype", void 0)
], ShippingsController.prototype, "updateStatus", null);
exports.ShippingsController = ShippingsController = __decorate([
    (0, swagger_1.ApiTags)('Shippings'),
    (0, common_1.Controller)('tenant/shippings'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, permission_guard_1.PermissionGuard),
    (0, swagger_1.ApiBearerAuth)(),
    __metadata("design:paramtypes", [shippings_service_1.ShippingsService,
        carta_porte_service_1.CartaPorteService,
        carta_porte_pdf_service_1.CartaPortePdfService,
        shipping_drivers_service_1.ShippingDriversService,
        shipping_stop_move_service_1.ShippingStopMoveService])
], ShippingsController);
//# sourceMappingURL=shippings.controller.js.map