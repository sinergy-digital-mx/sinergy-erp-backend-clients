"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PublicLeadsModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const lead_entity_1 = require("../../entities/leads/lead.entity");
const lead_status_entity_1 = require("../../entities/leads/lead-status.entity");
const lead_activity_entity_1 = require("../../entities/leads/lead-activity.entity");
const public_leads_controller_1 = require("./public-leads.controller");
const public_leads_service_1 = require("./public-leads.service");
let PublicLeadsModule = class PublicLeadsModule {
};
exports.PublicLeadsModule = PublicLeadsModule;
exports.PublicLeadsModule = PublicLeadsModule = __decorate([
    (0, common_1.Module)({
        imports: [typeorm_1.TypeOrmModule.forFeature([lead_entity_1.Lead, lead_status_entity_1.LeadStatus, lead_activity_entity_1.LeadActivity])],
        controllers: [public_leads_controller_1.PublicLeadsController],
        providers: [public_leads_service_1.PublicLeadsService],
    })
], PublicLeadsModule);
//# sourceMappingURL=public-leads.module.js.map