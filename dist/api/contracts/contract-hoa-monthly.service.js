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
exports.ContractHoaMonthlyService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const contract_entity_1 = require("../../entities/contracts/contract.entity");
const contract_hoa_monthly_util_1 = require("./utils/contract-hoa-monthly.util");
const HOA_CONTRACT_STATUSES = `('activo', 'completado', 'suspendido')`;
let ContractHoaMonthlyService = class ContractHoaMonthlyService {
    contractRepo;
    constructor(contractRepo) {
        this.contractRepo = contractRepo;
    }
    async getHoaMonthly(tenantId, query) {
        const [quotas, receipts] = await Promise.all([
            this.loadQuotas(tenantId, query),
            this.loadReceipts(tenantId, query),
        ]);
        return (0, contract_hoa_monthly_util_1.buildHoaMonthlyAnalysis)({
            year: query.year,
            month: query.month,
            quotas,
            receipts,
        });
    }
    monthRange(query) {
        const start = `${query.year}-${String(query.month).padStart(2, '0')}-01`;
        const lastDay = new Date(Date.UTC(query.year, query.month, 0)).getUTCDate();
        const end = `${query.year}-${String(query.month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
        return { start, end };
    }
    groupFilter(query, params) {
        if (!query.group_id)
            return '';
        params.push(query.group_id, query.group_id);
        return 'AND (cu.group_id = ? OR pr.group_id = ?)';
    }
    async loadQuotas(tenantId, query) {
        const { start, end } = this.monthRange(query);
        const params = [tenantId, tenantId, start, end, start];
        const groupClause = this.groupFilter(query, params);
        return this.contractRepo.manager.query(`
      SELECT
        c.id AS contract_id,
        c.contract_number,
        h.currency,
        TRIM(CONCAT(COALESCE(cu.name, ''), ' ', COALESCE(cu.lastname, ''))) AS customer_name,
        pr.name AS property_name,
        DATE_FORMAT(h.due_date, '%Y-%m-%d') AS due_date,
        h.amount,
        h.amount_paid,
        h.status
      FROM contract_hoa_payments h
      INNER JOIN contracts c ON c.id = h.contract_id
      LEFT JOIN customers cu ON cu.id = c.customer_id
      LEFT JOIN properties pr ON pr.id = c.property_id
      WHERE h.tenant_id = ?
        AND c.tenant_id = ?
        AND c.status IN ${HOA_CONTRACT_STATUSES}
        AND h.status <> 'cancelado'
        AND (
          (h.due_date >= ? AND h.due_date <= ?)
          OR (h.due_date < ? AND h.status IN ('pendiente', 'parcial'))
        )
        ${groupClause}
      `, params);
    }
    async loadReceipts(tenantId, query) {
        const { start, end } = this.monthRange(query);
        const params = [tenantId, tenantId, start, end];
        const groupClause = this.groupFilter(query, params);
        return this.contractRepo.manager.query(`
      SELECT
        h.currency,
        DATE_FORMAT(h.due_date, '%Y-%m-%d') AS due_date,
        h.amount_paid
      FROM contract_hoa_payments h
      INNER JOIN contracts c ON c.id = h.contract_id
      LEFT JOIN customers cu ON cu.id = c.customer_id
      LEFT JOIN properties pr ON pr.id = c.property_id
      WHERE h.tenant_id = ?
        AND c.tenant_id = ?
        AND c.status IN ${HOA_CONTRACT_STATUSES}
        AND h.status <> 'cancelado'
        AND h.amount_paid > 0
        AND h.paid_date >= ?
        AND h.paid_date <= ?
        ${groupClause}
      `, params);
    }
};
exports.ContractHoaMonthlyService = ContractHoaMonthlyService;
exports.ContractHoaMonthlyService = ContractHoaMonthlyService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(contract_entity_1.Contract)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], ContractHoaMonthlyService);
//# sourceMappingURL=contract-hoa-monthly.service.js.map