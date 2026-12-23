"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ShippingsModule = void 0;
const common_1 = require("@nestjs/common");
const users_module_1 = require("../users/users.module");
const shipping_drivers_service_1 = require("./services/shipping-drivers.service");
const typeorm_1 = require("@nestjs/typeorm");
const shipping_entity_1 = require("../../entities/logistics/shipping.entity");
const shipping_stop_entity_1 = require("../../entities/logistics/shipping-stop.entity");
const shipping_stop_line_entity_1 = require("../../entities/logistics/shipping-stop-line.entity");
const s3_service_1 = require("../../common/services/s3.service");
const shipping_delivery_service_1 = require("./services/shipping-delivery.service");
const shipping_driver_notice_entity_1 = require("../../entities/logistics/shipping-driver-notice.entity");
const driver_notices_service_1 = require("./services/driver-notices.service");
const shipping_stop_move_service_1 = require("./services/shipping-stop-move.service");
const truck_entity_1 = require("../../entities/logistics/truck.entity");
const warehouse_entity_1 = require("../../entities/warehouse/warehouse.entity");
const billing_branch_entity_1 = require("../../entities/billing/billing-branch.entity");
const user_entity_1 = require("../../entities/users/user.entity");
const sales_order_entity_1 = require("../../entities/sales-orders/sales-order.entity");
const sales_order_detail_entity_1 = require("../../entities/sales-orders/sales-order-detail.entity");
const electronic_invoicing_module_1 = require("../electronic-invoicing/electronic-invoicing.module");
const carta_porte_service_1 = require("./services/carta-porte.service");
const carta_porte_pdf_service_1 = require("./services/carta-porte-pdf.service");
const customer_address_entity_1 = require("../../entities/customers/customer-address.entity");
const auth_module_1 = require("../auth/auth.module");
const rbac_module_1 = require("../rbac/rbac.module");
const shippings_controller_1 = require("./shippings.controller");
const shippings_service_1 = require("./shippings.service");
const inventory_module_1 = require("../inventory/inventory.module");
let ShippingsModule = class ShippingsModule {
};
exports.ShippingsModule = ShippingsModule;
exports.ShippingsModule = ShippingsModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([
                shipping_entity_1.Shipping,
                shipping_stop_entity_1.ShippingStop,
                shipping_stop_line_entity_1.ShippingStopLine,
                shipping_driver_notice_entity_1.ShippingDriverNotice,
                truck_entity_1.Truck,
                warehouse_entity_1.Warehouse,
                billing_branch_entity_1.BillingBranch,
                user_entity_1.User,
                sales_order_entity_1.SalesOrder,
                sales_order_detail_entity_1.SalesOrderDetail,
                customer_address_entity_1.CustomerAddress,
            ]),
            auth_module_1.AuthModule,
            rbac_module_1.RBACModule,
            electronic_invoicing_module_1.ElectronicInvoicingModule,
            inventory_module_1.InventoryModule,
            users_module_1.UsersModule,
        ],
        controllers: [shippings_controller_1.ShippingsController],
        providers: [
            shippings_service_1.ShippingsService,
            carta_porte_service_1.CartaPorteService,
            carta_porte_pdf_service_1.CartaPortePdfService,
            shipping_delivery_service_1.ShippingDeliveryService,
            s3_service_1.S3Service,
            shipping_drivers_service_1.ShippingDriversService,
            driver_notices_service_1.DriverNoticesService,
            shipping_stop_move_service_1.ShippingStopMoveService,
        ],
        exports: [shippings_service_1.ShippingsService, shipping_delivery_service_1.ShippingDeliveryService, driver_notices_service_1.DriverNoticesService],
    })
], ShippingsModule);
//# sourceMappingURL=shippings.module.js.map