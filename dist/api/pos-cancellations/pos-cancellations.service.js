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
exports.PosCancellationsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const pos_cancellation_request_entity_1 = require("../../entities/pos/pos-cancellation-request.entity");
const pos_settings_service_1 = require("../pos-configuration/services/pos-settings.service");
const jwt_permission_util_1 = require("../rbac/utils/jwt-permission.util");
const NAME_SQL = (alias) => `NULLIF(TRIM(CONCAT_WS(' ', ${alias}.first_name, ${alias}.last_name)), '')`;
let PosCancellationsService = class PosCancellationsService {
    repo;
    settings;
    dataSource;
    constructor(repo, settings, dataSource) {
        this.repo = repo;
        this.settings = settings;
        this.dataSource = dataSource;
    }
    canAuthorize(user) {
        return (0, jwt_permission_util_1.userHasJwtPermission)(user, 'sales_orders', 'delete');
    }
    async assertCanCancel(user) {
        if (this.canAuthorize(user) || !(await this.isRequired(user.tenant_id)))
            return;
        throw new common_1.ForbiddenException('Solo un gerente puede cancelar. Solicita la cancelación y se revisa en Caja.');
    }
    async policy(user, target) {
        const required = await this.isRequired(user.tenant_id);
        const canCancel = !required || this.canAuthorize(user);
        const hasTarget = !!(target.sales_order_id || target.quotation_id);
        const [pending] = required && hasTarget ? await this.list(user.tenant_id, { target }) : [];
        return { approval_required: required, can_cancel: canCancel, pending: pending ?? null };
    }
    async request(user, target, reason) {
        if (!(await this.isRequired(user.tenant_id))) {
            throw new common_1.BadRequestException('Las cancelaciones no necesitan autorización en esta empresa');
        }
        const key = this.targetKey(target);
        const snapshot = await this.snapshot(user.tenant_id, target);
        if (snapshot.general_status === 'Cancelada')
            throw new common_1.BadRequestException('Ya está cancelada');
        const existing = await this.repo.findOne({ where: { tenant_id: user.tenant_id, status: 'pending', ...key } });
        if (!existing) {
            await this.repo.save(this.repo.create({
                ...key,
                tenant_id: user.tenant_id,
                folio: snapshot.folio,
                amount: snapshot.amount,
                billing_branch_id: snapshot.billing_branch_id,
                reason: reason?.trim() || null,
                status: 'pending',
                requested_by: user.id,
            }));
        }
        const [row] = await this.list(user.tenant_id, { target });
        return row;
    }
    async findPending(tenantId, id) {
        const row = await this.repo.findOne({ where: { id, tenant_id: tenantId } });
        if (!row)
            throw new common_1.NotFoundException('Solicitud de cancelación no encontrada');
        if (row.status !== 'pending')
            throw new common_1.BadRequestException('Esa solicitud ya se atendió');
        return row;
    }
    async reject(user, id, note) {
        await this.assertCanCancel(user);
        const row = await this.findPending(user.tenant_id, id);
        await this.repo.update({ id: row.id, status: 'pending' }, { status: 'rejected', resolved_by: user.id, resolved_at: new Date(), resolution_note: note?.trim() || null });
        return { id: row.id, folio: row.folio, status: 'rejected' };
    }
    async recordCancelled(user, target) {
        if (!(await this.isRequired(user.tenant_id)))
            return;
        const key = this.targetKey(target);
        const snapshot = await this.snapshot(user.tenant_id, target);
        const pending = await this.repo.findOne({ where: { tenant_id: user.tenant_id, status: 'pending', ...key } });
        await this.repo.save({
            ...(pending ?? this.repo.create({ ...key, tenant_id: user.tenant_id, requested_by: user.id })),
            folio: snapshot.folio,
            amount: snapshot.amount,
            billing_branch_id: snapshot.billing_branch_id,
            status: 'approved',
            resolved_by: user.id,
            resolved_at: new Date(),
            pos_daily_shift_id: await this.openShiftId(user.tenant_id, snapshot.billing_branch_id),
        });
    }
    async list(tenantId, filter) {
        const where = [`r.tenant_id = ?`, `r.status = 'pending'`];
        const params = [tenantId];
        if (filter.branchId) {
            where.push('r.billing_branch_id = ?');
            params.push(filter.branchId);
        }
        if (filter.target) {
            const [[column, value]] = Object.entries(this.targetKey(filter.target));
            where.push(`r.${column} = ?`);
            params.push(value);
        }
        const rows = await this.dataSource.query(`SELECT r.id, r.sales_order_id, r.quotation_id, r.folio, r.amount, r.reason, r.created_at,
              ${NAME_SQL('u')} AS requested_by_name,
              COALESCE(NULLIF(so.walk_in_name, ''), NULLIF(q.walk_in_name, ''), NULLIF(TRIM(CONCAT_WS(' ', c.name, c.lastname)), ''), c.company_name) AS customer_name,
              EXISTS (SELECT 1 FROM pos_sale_collections pc WHERE pc.sales_order_id = r.sales_order_id) AS collected
         FROM pos_cancellation_requests r
         LEFT JOIN users u ON u.id = r.requested_by
         LEFT JOIN inv_s_sales_orders so ON so.id = r.sales_order_id
         LEFT JOIN inv_s_quotations q ON q.id = r.quotation_id
         LEFT JOIN customers c ON c.id = COALESCE(so.customer_id, q.customer_id)
        WHERE ${where.join(' AND ')}
        ORDER BY r.created_at ASC`, params);
        return rows.map((row) => ({
            ...row,
            kind: row.sales_order_id ? 'sale' : 'advance',
            amount: Number(row.amount),
            collected: !!Number(row.collected),
        }));
    }
    async isRequired(tenantId) {
        return (await this.settings.get(tenantId)).cancel_needs_approval;
    }
    targetKey(target) {
        if (target.sales_order_id)
            return { sales_order_id: target.sales_order_id };
        if (target.quotation_id)
            return { quotation_id: target.quotation_id };
        throw new common_1.BadRequestException('Falta indicar la venta o el anticipo');
    }
    async snapshot(tenantId, target) {
        const table = target.sales_order_id ? 'inv_s_sales_orders' : 'inv_s_quotations';
        const [row] = await this.dataSource.query(`SELECT d.folio, d.total, d.general_status, COALESCE(d.billing_branch_id, w.billing_branch_id) AS billing_branch_id
         FROM ${table} d LEFT JOIN warehouses w ON w.id = d.warehouse_id
        WHERE d.id = ? AND d.tenant_id = ?`, [target.sales_order_id || target.quotation_id, tenantId]);
        if (!row)
            throw new common_1.NotFoundException('No se encontró la venta');
        return { ...row, amount: Number(row.total ?? 0) };
    }
    async openShiftId(tenantId, branchId) {
        if (!branchId)
            return null;
        const [row] = await this.dataSource.query(`SELECT id FROM pos_daily_shifts WHERE tenant_id = ? AND billing_branch_id = ? AND status = 'open'
        ORDER BY created_at DESC LIMIT 1`, [tenantId, branchId]);
        return row?.id ?? null;
    }
};
exports.PosCancellationsService = PosCancellationsService;
exports.PosCancellationsService = PosCancellationsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(pos_cancellation_request_entity_1.PosCancellationRequest)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        pos_settings_service_1.PosSettingsService,
        typeorm_2.DataSource])
], PosCancellationsService);
//# sourceMappingURL=pos-cancellations.service.js.map