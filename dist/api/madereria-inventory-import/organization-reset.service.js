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
var OrganizationResetService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.OrganizationResetService = void 0;
const common_1 = require("@nestjs/common");
const zlib_1 = require("zlib");
const typeorm_1 = require("typeorm");
const s3_service_1 = require("../../common/services/s3.service");
const permission_service_1 = require("../rbac/services/permission.service");
const import_job_store_1 = require("./import-job.store");
const madereria_inventory_import_constants_1 = require("./madereria-inventory-import.constants");
const organization_reset_plan_1 = require("./organization-reset.plan");
const IDLE = {
    status: 'idle',
    percent: 0,
    message: '',
    deleted: null,
    kept_invoices: 0,
    error: null,
    finished_at: null,
};
const CHUNK = 1000;
const BACKUP_CHUNK = 500;
const REAL_INVOICE = `tenant_id = ? AND NOT ${organization_reset_plan_1.TEST_INVOICE_SQL}`;
let OrganizationResetService = OrganizationResetService_1 = class OrganizationResetService {
    dataSource;
    s3;
    permissions;
    logger = new common_1.Logger(OrganizationResetService_1.name);
    state = { ...IDLE };
    constructor(dataSource, s3, permissions) {
        this.dataSource = dataSource;
        this.s3 = s3;
        this.permissions = permissions;
    }
    isRunning() {
        return this.state.status === 'running';
    }
    getState(organizationId) {
        this.assertOrganization(organizationId);
        return this.state;
    }
    async preview(organizationId, userId) {
        this.assertOrganization(organizationId);
        const allowed = await this.permissions.hasPermission(userId, organizationId, madereria_inventory_import_constants_1.ENTITY_CODE, 'Delete');
        if (!allowed)
            return { can_reset: false, counts: [], real_invoices: 0, locked_reason: null, state: IDLE };
        const counts = await Promise.all((0, organization_reset_plan_1.resetSteps)(true)
            .filter((step) => step.counted)
            .map(async (step) => ({ group: step.group, table: step.table, total: await this.count(step.table, step.where, organizationId) })));
        const realInvoices = await this.count('electronic_invoices', REAL_INVOICE, organizationId);
        return {
            can_reset: true,
            counts,
            real_invoices: realInvoices,
            locked_reason: await this.lockedReason(organizationId),
            state: this.state,
        };
    }
    async start(params) {
        this.assertOrganization(params.organizationId);
        if (params.confirmation.trim().toUpperCase() !== madereria_inventory_import_constants_1.RESET_CONFIRMATION) {
            throw new common_1.BadRequestException(`Escribe ${madereria_inventory_import_constants_1.RESET_CONFIRMATION} para confirmar`);
        }
        const locked = await this.lockedReason(params.organizationId);
        if (locked)
            throw new common_1.BadRequestException(locked);
        if (this.isRunning())
            throw new common_1.BadRequestException('Ya hay un borrado en curso');
        if ((0, import_job_store_1.hasActiveImportJob)(params.organizationId)) {
            throw new common_1.BadRequestException('Hay una importación en curso. Espera a que termine.');
        }
        this.state = { ...IDLE, status: 'running', message: 'Preparando…' };
        setImmediate(() => void this.run(params));
        return this.state;
    }
    async run(params) {
        try {
            const steps = (0, organization_reset_plan_1.resetSteps)(params.includeQuotations);
            const idsByStep = await this.collectIds(steps, params.organizationId);
            this.update(5, 'Guardando el respaldo…');
            const backupKey = await this.backup(steps, idsByStep, params);
            const deleted = await this.deleteAll(steps, idsByStep, params.organizationId);
            const keptInvoices = await this.count('electronic_invoices', REAL_INVOICE, params.organizationId);
            this.logger.warn(`Datos de prueba borrados por ${params.userId}. Respaldo: ${backupKey}. ${JSON.stringify(deleted)}`);
            this.state = {
                status: 'completed',
                percent: 100,
                message: 'Listo',
                deleted,
                kept_invoices: keptInvoices,
                error: null,
                finished_at: new Date().toISOString(),
            };
        }
        catch (error) {
            this.logger.error('No se pudieron borrar los datos de prueba', error instanceof Error ? error.stack : String(error));
            this.state = {
                ...IDLE,
                status: 'failed',
                message: 'No se borró nada',
                error: 'No se pudo completar el borrado, así que no se borró nada. Intenta de nuevo.',
                finished_at: new Date().toISOString(),
            };
        }
    }
    async collectIds(steps, organizationId) {
        const all = [];
        for (const step of steps) {
            const rows = await this.dataSource.query(`SELECT id FROM ${step.table} WHERE ${step.where}`, this.params(step.where, organizationId));
            all.push(rows.map((row) => row.id));
        }
        return all;
    }
    async backup(steps, idsByStep, params) {
        const gzip = (0, zlib_1.createGzip)();
        const parts = [];
        gzip.on('data', (part) => parts.push(part));
        const done = new Promise((resolve, reject) => gzip.once('end', resolve).once('error', reject));
        const write = (value) => gzip.write(`${JSON.stringify(value)}\n`);
        write({ organization_id: params.organizationId, user_id: params.userId, created_at: new Date().toISOString() });
        for (const [index, step] of steps.entries()) {
            if (step.skipBackup)
                continue;
            for (const ids of chunks(idsByStep[index], BACKUP_CHUNK)) {
                const rows = await this.dataSource.query(`SELECT * FROM ${step.table} WHERE id IN (?)`, [ids]);
                for (const row of rows)
                    write({ table: step.table, row });
            }
            this.update(5 + Math.round((index / steps.length) * 45), 'Guardando el respaldo…');
        }
        gzip.end();
        await done;
        return this.s3.uploadFile(params.organizationId, 'respaldos', 'datos-de-prueba', Buffer.concat(parts), 'respaldo.gz', 'application/gzip');
    }
    async deleteAll(steps, idsByStep, organizationId) {
        const deleted = {};
        await this.dataSource.transaction('READ COMMITTED', async (manager) => {
            for (const sql of organization_reset_plan_1.RESET_DETACH_SQL)
                await manager.query(sql, [organizationId]);
            for (const [index, step] of steps.entries()) {
                for (const ids of chunks(idsByStep[index], CHUNK)) {
                    await manager.query(`DELETE FROM ${step.table} WHERE id IN (?)`, [ids]);
                }
                if (step.counted && step.table !== 'pos_daily_shifts')
                    deleted[step.group] = idsByStep[index].length;
                this.update(50 + Math.round((index / steps.length) * 49), 'Borrando…');
            }
        });
        return deleted;
    }
    async lockedReason(organizationId) {
        const active = await this.count('electronic_invoices', `${REAL_INVOICE} AND stamp_status <> 'cancelled'`, organizationId);
        return active > 0 ? 'Ya hay facturas reales vigentes, así que los datos ya no se pueden borrar desde aquí.' : null;
    }
    async count(table, where, organizationId) {
        const [row] = await this.dataSource.query(`SELECT COUNT(*) AS total FROM ${table} WHERE ${where}`, this.params(where, organizationId));
        return Number(row?.total ?? 0);
    }
    params(where, organizationId) {
        return Array.from({ length: where.split('?').length - 1 }, () => organizationId);
    }
    update(percent, message) {
        this.state = { ...this.state, percent, message };
    }
    assertOrganization(organizationId) {
        if (organizationId !== madereria_inventory_import_constants_1.MADERERIA_ORGANIZATION_ID) {
            throw new common_1.ForbiddenException('Esta opción no está disponible para tu empresa');
        }
    }
};
exports.OrganizationResetService = OrganizationResetService;
exports.OrganizationResetService = OrganizationResetService = OrganizationResetService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        s3_service_1.S3Service,
        permission_service_1.PermissionService])
], OrganizationResetService);
function chunks(items, size) {
    const out = [];
    for (let i = 0; i < items.length; i += size)
        out.push(items.slice(i, i + size));
    return out;
}
//# sourceMappingURL=organization-reset.service.js.map