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
exports.SalesOrderCreationSettingsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const sales_order_creation_settings_entity_1 = require("../../../entities/sales-orders/sales-order-creation-settings.entity");
const logistics_routes_service_1 = require("../../logistics-routes/logistics-routes.service");
const sales_order_creation_settings_util_1 = require("../utils/sales-order-creation-settings.util");
const sales_order_rules_util_1 = require("../utils/sales-order-rules.util");
const MISSING_TABLE_MESSAGE = 'Falta aplicar la actualización de base de datos de la configuración de órdenes de venta.';
let SalesOrderCreationSettingsService = class SalesOrderCreationSettingsService {
    repo;
    logisticsRoutes;
    constructor(repo, logisticsRoutes) {
        this.repo = repo;
        this.logisticsRoutes = logisticsRoutes;
    }
    async get(tenantId) {
        const { fields, rules } = await this.readSettings(tenantId);
        const routesEnabled = await this.logisticsRoutes.isEnabled(tenantId);
        const routes = routesEnabled
            ? (await this.logisticsRoutes.list(tenantId, true)).map((route) => ({
                id: route.id,
                name: route.name,
                code: route.code,
            }))
            : [];
        const manualCaja = await this.getManualCaja(tenantId);
        const allowOutOfStock = await this.isOutOfStockAllowed(tenantId);
        return { fields, routes_enabled: routesEnabled, routes, manual_caja: manualCaja, allow_out_of_stock: allowOutOfStock, rules };
    }
    async isOutOfStockAllowed(tenantId) {
        try {
            const rows = await this.repo.manager.query(`SELECT allow_out_of_stock AS flag FROM sales_order_creation_settings WHERE tenant_id = ? LIMIT 1`, [tenantId]);
            return Number(rows[0]?.flag ?? 0) === 1;
        }
        catch {
            return false;
        }
    }
    async updateStockPolicy(tenantId, userId, allow) {
        try {
            const existing = await this.repo.findOne({ where: { tenant_id: tenantId } });
            if (existing) {
                existing.allow_out_of_stock = allow;
                existing.updated_by = userId;
                await this.repo.save(existing);
            }
            else {
                await this.repo.save(this.repo.create({
                    tenant_id: tenantId,
                    fields: (0, sales_order_creation_settings_util_1.normalizeSalesOrderCreationFields)(undefined),
                    allow_out_of_stock: allow,
                    updated_by: userId,
                }));
            }
            return { allow_out_of_stock: allow };
        }
        catch (error) {
            if (this.isMissingTable(error)) {
                throw new common_1.BadRequestException(MISSING_TABLE_MESSAGE);
            }
            throw error;
        }
    }
    async getManualCaja(tenantId) {
        const rows = await this.repo.manager.query(`SELECT id, razon_social, manual_orders_to_caja AS flag,
              so_default_selection_assembly AS assembly, so_default_for_shipping AS shipping
         FROM fiscal_configurations
        WHERE tenant_id = ? ORDER BY is_default DESC, razon_social`, [tenantId]);
        const tri = (value) => (value === null || value === undefined ? null : Number(value) === 1);
        return rows.map((row) => ({
            id: row.id,
            razon_social: row.razon_social,
            manual_orders_to_caja: Number(row.flag) === 1,
            default_selection_assembly: tri(row.assembly),
            default_for_shipping: tri(row.shipping),
        }));
    }
    async updateManualCaja(tenantId, items) {
        const tri = (value) => (value === null ? null : value ? 1 : 0);
        for (const item of items) {
            const sets = ['manual_orders_to_caja = ?'];
            const params = [item.manual_orders_to_caja ? 1 : 0];
            if (item.default_selection_assembly !== undefined) {
                sets.push('so_default_selection_assembly = ?');
                params.push(tri(item.default_selection_assembly));
            }
            if (item.default_for_shipping !== undefined) {
                sets.push('so_default_for_shipping = ?');
                params.push(tri(item.default_for_shipping));
            }
            await this.repo.manager.query(`UPDATE fiscal_configurations SET ${sets.join(', ')} WHERE id = ? AND tenant_id = ?`, [...params, item.fiscal_configuration_id, tenantId]);
        }
        return this.getManualCaja(tenantId);
    }
    async update(tenantId, userId, rawFields) {
        const fields = (0, sales_order_creation_settings_util_1.normalizeSalesOrderCreationFields)(rawFields);
        try {
            const existing = await this.repo.findOne({ where: { tenant_id: tenantId } });
            if (existing) {
                existing.fields = { ...fields, rules: (0, sales_order_rules_util_1.readSalesOrderRules)(existing.fields) };
                existing.updated_by = userId;
                await this.repo.save(existing);
            }
            else {
                await this.repo.save(this.repo.create({
                    tenant_id: tenantId,
                    fields,
                    updated_by: userId,
                }));
            }
            return { fields };
        }
        catch (error) {
            if (this.isMissingTable(error)) {
                throw new common_1.BadRequestException(MISSING_TABLE_MESSAGE);
            }
            throw error;
        }
    }
    async getRules(tenantId) {
        return (await this.readSettings(tenantId)).rules;
    }
    async updateRules(tenantId, userId, patch) {
        try {
            const existing = await this.repo.findOne({ where: { tenant_id: tenantId } });
            const incoming = patch && typeof patch === 'object' ? patch : {};
            const rules = (0, sales_order_rules_util_1.normalizeSalesOrderRules)({ ...(0, sales_order_rules_util_1.readSalesOrderRules)(existing?.fields), ...incoming });
            if (existing) {
                existing.fields = { ...existing.fields, rules };
                existing.updated_by = userId;
                await this.repo.save(existing);
            }
            else {
                await this.repo.save(this.repo.create({
                    tenant_id: tenantId,
                    fields: { ...(0, sales_order_creation_settings_util_1.normalizeSalesOrderCreationFields)(undefined), rules },
                    updated_by: userId,
                }));
            }
            return { rules };
        }
        catch (error) {
            if (this.isMissingTable(error))
                throw new common_1.BadRequestException(MISSING_TABLE_MESSAGE);
            throw error;
        }
    }
    async readSettings(tenantId) {
        try {
            const row = await this.repo.findOne({ where: { tenant_id: tenantId } });
            return { fields: (0, sales_order_creation_settings_util_1.normalizeSalesOrderCreationFields)(row?.fields), rules: (0, sales_order_rules_util_1.readSalesOrderRules)(row?.fields) };
        }
        catch (error) {
            if (this.isMissingTable(error)) {
                return { fields: (0, sales_order_creation_settings_util_1.normalizeSalesOrderCreationFields)(undefined), rules: (0, sales_order_rules_util_1.readSalesOrderRules)(undefined) };
            }
            throw error;
        }
    }
    isMissingTable(error) {
        if (!(error instanceof typeorm_2.QueryFailedError))
            return false;
        const driver = error.driverError;
        return driver?.code === 'ER_NO_SUCH_TABLE' || String(driver?.message || error.message).includes("doesn't exist");
    }
};
exports.SalesOrderCreationSettingsService = SalesOrderCreationSettingsService;
exports.SalesOrderCreationSettingsService = SalesOrderCreationSettingsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(sales_order_creation_settings_entity_1.SalesOrderCreationSettings)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        logistics_routes_service_1.LogisticsRoutesService])
], SalesOrderCreationSettingsService);
//# sourceMappingURL=sales-order-creation-settings.service.js.map