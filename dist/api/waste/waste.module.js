"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WasteModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const waste_record_entity_1 = require("../../entities/waste/waste-record.entity");
const inventory_batch_entity_1 = require("../../entities/purchase-orders/inventory-batch.entity");
const rbac_1 = require("../../entities/rbac");
const auth_module_1 = require("../auth/auth.module");
const inventory_stock_ledger_module_1 = require("../inventory/inventory-stock-ledger.module");
const waste_controller_1 = require("./waste.controller");
const waste_service_1 = require("./waste.service");
let WasteModule = class WasteModule {
};
exports.WasteModule = WasteModule;
exports.WasteModule = WasteModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([waste_record_entity_1.WasteRecord, inventory_batch_entity_1.InventoryBatch, rbac_1.Module, rbac_1.TenantModule]),
            auth_module_1.AuthModule,
            inventory_stock_ledger_module_1.InventoryStockLedgerModule,
        ],
        controllers: [waste_controller_1.WasteController],
        providers: [waste_service_1.WasteService],
        exports: [waste_service_1.WasteService],
    })
], WasteModule);
//# sourceMappingURL=waste.module.js.map