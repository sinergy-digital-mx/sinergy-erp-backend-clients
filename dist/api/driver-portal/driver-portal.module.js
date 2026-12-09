"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DriverPortalModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const shipping_entity_1 = require("../../entities/logistics/shipping.entity");
const shipping_stop_entity_1 = require("../../entities/logistics/shipping-stop.entity");
const shipping_stop_line_entity_1 = require("../../entities/logistics/shipping-stop-line.entity");
const sales_order_detail_entity_1 = require("../../entities/sales-orders/sales-order-detail.entity");
const s3_service_1 = require("../../common/services/s3.service");
const auth_module_1 = require("../auth/auth.module");
const rbac_module_1 = require("../rbac/rbac.module");
const shippings_module_1 = require("../shippings/shippings.module");
const driver_portal_controller_1 = require("./driver-portal.controller");
const driver_portal_service_1 = require("./driver-portal.service");
let DriverPortalModule = class DriverPortalModule {
};
exports.DriverPortalModule = DriverPortalModule;
exports.DriverPortalModule = DriverPortalModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([shipping_entity_1.Shipping, shipping_stop_entity_1.ShippingStop, shipping_stop_line_entity_1.ShippingStopLine, sales_order_detail_entity_1.SalesOrderDetail]),
            auth_module_1.AuthModule,
            rbac_module_1.RBACModule,
            shippings_module_1.ShippingsModule,
        ],
        controllers: [driver_portal_controller_1.DriverPortalController],
        providers: [driver_portal_service_1.DriverPortalService, s3_service_1.S3Service],
    })
], DriverPortalModule);
//# sourceMappingURL=driver-portal.module.js.map