"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PriceUpdatesModule = void 0;
const common_1 = require("@nestjs/common");
const s3_service_1 = require("../../common/services/s3.service");
const ai_module_1 = require("../ai/ai.module");
const auth_module_1 = require("../auth/auth.module");
const mailer_configuration_module_1 = require("../mailer-configuration/mailer-configuration.module");
const products_module_1 = require("../products/products.module");
const rbac_module_1 = require("../rbac/rbac.module");
const price_agent_controller_1 = require("./controllers/price-agent.controller");
const price_list_files_controller_1 = require("./controllers/price-list-files.controller");
const price_list_versions_controller_1 = require("./controllers/price-list-versions.controller");
const purchase_costs_controller_1 = require("./controllers/purchase-costs.controller");
const price_agent_data_service_1 = require("./services/price-agent-data.service");
const price_agent_service_1 = require("./services/price-agent.service");
const price_list_export_service_1 = require("./services/price-list-export.service");
const price_list_format_service_1 = require("./services/price-list-format.service");
const price_list_schedule_service_1 = require("./services/price-list-schedule.service");
const price_list_send_service_1 = require("./services/price-list-send.service");
const price_list_versions_service_1 = require("./services/price-list-versions.service");
const price_rule_service_1 = require("./services/price-rule.service");
const price_update_data_service_1 = require("./services/price-update-data.service");
const purchase_cost_service_1 = require("./services/purchase-cost.service");
let PriceUpdatesModule = class PriceUpdatesModule {
};
exports.PriceUpdatesModule = PriceUpdatesModule;
exports.PriceUpdatesModule = PriceUpdatesModule = __decorate([
    (0, common_1.Module)({
        imports: [ai_module_1.AiModule, auth_module_1.AuthModule, rbac_module_1.RBACModule, mailer_configuration_module_1.MailerConfigurationModule, products_module_1.ProductsModule],
        controllers: [price_agent_controller_1.PriceAgentController, price_list_versions_controller_1.PriceListVersionsController, price_list_files_controller_1.PriceListFilesController, purchase_costs_controller_1.PurchaseCostsController],
        providers: [
            price_update_data_service_1.PriceUpdateDataService,
            price_rule_service_1.PriceRuleService,
            price_list_versions_service_1.PriceListVersionsService,
            purchase_cost_service_1.PurchaseCostService,
            price_list_export_service_1.PriceListExportService,
            price_list_format_service_1.PriceListFormatService,
            price_list_send_service_1.PriceListSendService,
            price_list_schedule_service_1.PriceListScheduleService,
            price_agent_data_service_1.PriceAgentDataService,
            price_agent_service_1.PriceAgentService,
            s3_service_1.S3Service,
        ],
    })
], PriceUpdatesModule);
//# sourceMappingURL=price-updates.module.js.map