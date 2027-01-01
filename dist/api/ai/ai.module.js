"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AiModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const third_party_config_entity_1 = require("../../entities/integrations/third-party-config.entity");
const rbac_module_1 = require("../rbac/rbac.module");
const whatsapp_module_1 = require("../whatsapp/whatsapp.module");
const ai_controller_1 = require("./ai.controller");
const ai_secret_cipher_service_1 = require("./services/ai-secret-cipher.service");
const ai_settings_service_1 = require("./services/ai-settings.service");
const agent_loop_service_1 = require("./services/agent-loop.service");
const ai_client_service_1 = require("./services/ai-client.service");
const driver_license_reader_service_1 = require("./services/driver-license-reader.service");
const bank_cover_reader_service_1 = require("./services/bank-cover-reader.service");
const sales_order_assistant_service_1 = require("./services/sales-order-assistant.service");
const purchase_order_assistant_service_1 = require("./services/purchase-order-assistant.service");
const central_assistant_service_1 = require("./services/central-assistant.service");
const assistant_tools_service_1 = require("./services/assistant-tools.service");
const assistant_metrics_service_1 = require("./services/assistant-metrics.service");
const s3_service_1 = require("../../common/services/s3.service");
let AiModule = class AiModule {
};
exports.AiModule = AiModule;
exports.AiModule = AiModule = __decorate([
    (0, common_1.Module)({
        imports: [typeorm_1.TypeOrmModule.forFeature([third_party_config_entity_1.ThirdPartyConfig]), rbac_module_1.RBACModule, whatsapp_module_1.WhatsappModule],
        controllers: [ai_controller_1.AiController],
        providers: [ai_secret_cipher_service_1.AiSecretCipherService, ai_settings_service_1.AiSettingsService, ai_client_service_1.AiClientService, agent_loop_service_1.AgentLoopService, driver_license_reader_service_1.DriverLicenseReaderService, bank_cover_reader_service_1.BankCoverReaderService, sales_order_assistant_service_1.SalesOrderAssistantService, purchase_order_assistant_service_1.PurchaseOrderAssistantService, central_assistant_service_1.CentralAssistantService, assistant_tools_service_1.AssistantToolsService, assistant_metrics_service_1.AssistantMetricsService, s3_service_1.S3Service],
        exports: [ai_client_service_1.AiClientService, ai_settings_service_1.AiSettingsService, agent_loop_service_1.AgentLoopService],
    })
], AiModule);
//# sourceMappingURL=ai.module.js.map