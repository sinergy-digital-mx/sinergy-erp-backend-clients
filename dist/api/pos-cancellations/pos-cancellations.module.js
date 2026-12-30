"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PosCancellationsModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const pos_cancellation_request_entity_1 = require("../../entities/pos/pos-cancellation-request.entity");
const pos_settings_module_1 = require("../pos-configuration/pos-settings.module");
const pos_cancellations_service_1 = require("./pos-cancellations.service");
let PosCancellationsModule = class PosCancellationsModule {
};
exports.PosCancellationsModule = PosCancellationsModule;
exports.PosCancellationsModule = PosCancellationsModule = __decorate([
    (0, common_1.Module)({
        imports: [typeorm_1.TypeOrmModule.forFeature([pos_cancellation_request_entity_1.PosCancellationRequest]), pos_settings_module_1.PosSettingsModule],
        providers: [pos_cancellations_service_1.PosCancellationsService],
        exports: [pos_cancellations_service_1.PosCancellationsService],
    })
], PosCancellationsModule);
//# sourceMappingURL=pos-cancellations.module.js.map