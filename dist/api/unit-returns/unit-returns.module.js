"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UnitReturnsModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const shipping_entity_1 = require("../../entities/logistics/shipping.entity");
const shipping_stop_entity_1 = require("../../entities/logistics/shipping-stop.entity");
const shipping_stop_line_entity_1 = require("../../entities/logistics/shipping-stop-line.entity");
const auth_module_1 = require("../auth/auth.module");
const rbac_module_1 = require("../rbac/rbac.module");
const shippings_module_1 = require("../shippings/shippings.module");
const inventory_module_1 = require("../inventory/inventory.module");
const inventory_stock_ledger_module_1 = require("../inventory/inventory-stock-ledger.module");
const sales_orders_module_1 = require("../sales-orders/sales-orders.module");
const waste_module_1 = require("../waste/waste.module");
const unit_returns_controller_1 = require("./unit-returns.controller");
const unit_returns_service_1 = require("./unit-returns.service");
let UnitReturnsModule = class UnitReturnsModule {
};
exports.UnitReturnsModule = UnitReturnsModule;
exports.UnitReturnsModule = UnitReturnsModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([shipping_entity_1.Shipping, shipping_stop_entity_1.ShippingStop, shipping_stop_line_entity_1.ShippingStopLine]),
            auth_module_1.AuthModule,
            rbac_module_1.RBACModule,
            shippings_module_1.ShippingsModule,
            inventory_module_1.InventoryModule,
            inventory_stock_ledger_module_1.InventoryStockLedgerModule,
            waste_module_1.WasteModule,
            sales_orders_module_1.SalesOrdersModule,
        ],
        controllers: [unit_returns_controller_1.UnitReturnsController],
        providers: [unit_returns_service_1.UnitReturnsService],
    })
], UnitReturnsModule);
//# sourceMappingURL=unit-returns.module.js.map