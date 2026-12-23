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
var ControlDeskSettingsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ControlDeskSettingsService = exports.DEFAULT_CONTROL_DESK_SETTINGS = exports.CONTROL_DESK_SETTING_KEYS = void 0;
exports.normalizeControlDeskSettings = normalizeControlDeskSettings;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
exports.CONTROL_DESK_SETTING_KEYS = [
    'planner_shipments',
    'confirm_assembly_start',
    'storage_positions',
    'realtime',
    'backorder_on_shortage',
    'redelivery_on_return',
];
exports.DEFAULT_CONTROL_DESK_SETTINGS = {
    planner_shipments: false,
    confirm_assembly_start: false,
    storage_positions: false,
    realtime: false,
    backorder_on_shortage: false,
    redelivery_on_return: false,
};
function normalizeControlDeskSettings(raw) {
    let source = {};
    if (typeof raw === 'string') {
        try {
            source = JSON.parse(raw) ?? {};
        }
        catch {
            source = {};
        }
    }
    else if (raw && typeof raw === 'object') {
        source = raw;
    }
    const out = { ...exports.DEFAULT_CONTROL_DESK_SETTINGS };
    for (const key of exports.CONTROL_DESK_SETTING_KEYS) {
        if (key in source)
            out[key] = source[key] === true || source[key] === 1 || source[key] === '1';
    }
    return out;
}
let ControlDeskSettingsService = ControlDeskSettingsService_1 = class ControlDeskSettingsService {
    dataSource;
    logger = new common_1.Logger(ControlDeskSettingsService_1.name);
    constructor(dataSource) {
        this.dataSource = dataSource;
    }
    async get(tenantId) {
        try {
            const rows = await this.dataSource.query(`SELECT fields FROM control_desk_settings WHERE tenant_id = ? LIMIT 1`, [tenantId]);
            return normalizeControlDeskSettings(rows[0]?.fields);
        }
        catch (err) {
            this.logger.warn(`control_desk_settings no disponible: ${err.message}`);
            return { ...exports.DEFAULT_CONTROL_DESK_SETTINGS };
        }
    }
    async update(tenantId, patch) {
        const next = normalizeControlDeskSettings({ ...(await this.get(tenantId)), ...patch });
        await this.dataSource.query(`
      INSERT INTO control_desk_settings (id, tenant_id, fields, created_at, updated_at)
      VALUES (UUID(), ?, ?, NOW(), NOW())
      ON DUPLICATE KEY UPDATE fields = VALUES(fields), updated_at = NOW()
      `, [tenantId, JSON.stringify(next)]);
        return next;
    }
};
exports.ControlDeskSettingsService = ControlDeskSettingsService;
exports.ControlDeskSettingsService = ControlDeskSettingsService = ControlDeskSettingsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource])
], ControlDeskSettingsService);
//# sourceMappingURL=control-desk-settings.service.js.map