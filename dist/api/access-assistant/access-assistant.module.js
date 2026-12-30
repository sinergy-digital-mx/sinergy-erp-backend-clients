"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AccessAssistantModule = void 0;
const common_1 = require("@nestjs/common");
const ai_module_1 = require("../ai/ai.module");
const auth_module_1 = require("../auth/auth.module");
const rbac_module_1 = require("../rbac/rbac.module");
const access_assistant_controller_1 = require("./access-assistant.controller");
const access_agent_service_1 = require("./services/access-agent.service");
const access_change_service_1 = require("./services/access-change.service");
const access_data_service_1 = require("./services/access-data.service");
const access_session_service_1 = require("./services/access-session.service");
let AccessAssistantModule = class AccessAssistantModule {
};
exports.AccessAssistantModule = AccessAssistantModule;
exports.AccessAssistantModule = AccessAssistantModule = __decorate([
    (0, common_1.Module)({
        imports: [ai_module_1.AiModule, auth_module_1.AuthModule, rbac_module_1.RBACModule],
        controllers: [access_assistant_controller_1.AccessAssistantController],
        providers: [
            access_session_service_1.AccessSessionService,
            access_data_service_1.AccessDataService,
            access_change_service_1.AccessChangeService,
            access_agent_service_1.AccessAgentService,
        ],
    })
], AccessAssistantModule);
//# sourceMappingURL=access-assistant.module.js.map