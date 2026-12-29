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
Object.defineProperty(exports, "__esModule", { value: true });
exports.FolioSettingsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const company_folio_util_1 = require("./utils/company-folio.util");
let FolioSettingsService = class FolioSettingsService {
    dataSource;
    constructor(dataSource) {
        this.dataSource = dataSource;
    }
    async get(tenantId) {
        const [per_company, companies] = await Promise.all([
            (0, company_folio_util_1.foliosPerCompany)(this.dataSource, tenantId),
            (0, company_folio_util_1.folioCompanies)(this.dataSource, tenantId),
        ]);
        return {
            per_company,
            companies: companies.map(({ id, razon_social, code }) => ({ id, name: razon_social, code, example: `OSV-${code}-000001` })),
        };
    }
    async update(tenantId, userId, perCompany) {
        await this.dataSource.query(`INSERT INTO folio_settings (tenant_id, per_company, updated_by) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE per_company = VALUES(per_company), updated_by = VALUES(updated_by)`, [tenantId, perCompany ? 1 : 0, userId]);
        return this.get(tenantId);
    }
};
exports.FolioSettingsService = FolioSettingsService;
exports.FolioSettingsService = FolioSettingsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource])
], FolioSettingsService);
//# sourceMappingURL=folio-settings.service.js.map