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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PosSettingsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const pos_settings_entity_1 = require("../../../entities/pos/pos-settings.entity");
const DEFAULTS = { weigh_enabled: false, cancel_needs_approval: false };
let PosSettingsService = class PosSettingsService {
    repo;
    constructor(repo) {
        this.repo = repo;
    }
    async get(tenantId) {
        try {
            const row = await this.repo.findOne({ where: { tenant_id: tenantId } });
            return row ? this.view(row) : { ...DEFAULTS };
        }
        catch (error) {
            if (this.isMissingTable(error))
                return { ...DEFAULTS };
            throw error;
        }
    }
    async update(tenantId, userId, patch) {
        try {
            const existing = await this.repo.findOne({ where: { tenant_id: tenantId } });
            const row = existing ?? this.repo.create({ tenant_id: tenantId, ...DEFAULTS });
            if (patch.weigh_enabled !== undefined)
                row.weigh_enabled = !!patch.weigh_enabled;
            if (patch.cancel_needs_approval !== undefined)
                row.cancel_needs_approval = !!patch.cancel_needs_approval;
            row.updated_by = userId;
            await this.repo.save(row);
            return this.view(row);
        }
        catch (error) {
            if (this.isMissingTable(error)) {
                throw new common_1.BadRequestException('Falta aplicar la actualización de base de datos del punto de venta.');
            }
            throw error;
        }
    }
    view(row) {
        return { weigh_enabled: !!row.weigh_enabled, cancel_needs_approval: !!row.cancel_needs_approval };
    }
    isMissingTable(error) {
        if (!(error instanceof typeorm_2.QueryFailedError))
            return false;
        const driver = error.driverError;
        return driver?.code === 'ER_NO_SUCH_TABLE' || /doesn.t exist/.test(String(driver?.message || error.message));
    }
};
exports.PosSettingsService = PosSettingsService;
exports.PosSettingsService = PosSettingsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(pos_settings_entity_1.PosSettings)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], PosSettingsService);
//# sourceMappingURL=pos-settings.service.js.map