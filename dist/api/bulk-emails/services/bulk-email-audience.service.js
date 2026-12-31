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
exports.BulkEmailAudienceService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const audience_util_1 = require("../utils/audience.util");
let BulkEmailAudienceService = class BulkEmailAudienceService {
    db;
    constructor(db) {
        this.db = db;
    }
    async options(tenantId) {
        const [customers, leads] = await Promise.all([this.groups(tenantId, 'customers', 'customer_groups'), this.groups(tenantId, 'leads', 'lead_groups')]);
        return { customers, leads };
    }
    async resolve(tenantId, audience) {
        const [customers, leads, suppressed] = await Promise.all([
            this.people(tenantId, 'customer', audience.customers, audience.customer_groups),
            this.people(tenantId, 'lead', audience.leads, audience.lead_groups),
            this.db.query('SELECT email FROM email_suppressions WHERE tenant_id = ?', [tenantId]),
        ]);
        const extra = audience.extra.map((item) => ({ source: 'extra', source_id: null, email: item.email, name: item.name ?? '' }));
        return (0, audience_util_1.buildAudience)([...customers, ...extra, ...leads], new Set(suppressed.map((row) => row.email.toLowerCase())));
    }
    async people(tenantId, source, scope, groups) {
        if (scope === 'none' || (scope === 'groups' && !groups.length))
            return [];
        const byGroup = scope === 'groups' ? 'AND p.group_id IN (?)' : '';
        const [table, origin] = source === 'customer' ? ['customers', 'NULL'] : ['leads', 'p.source'];
        const rows = await this.db.query(`SELECT p.id, p.email, p.name, p.lastname, p.company_name AS company, ${origin} AS origin
         FROM ${table} p WHERE p.tenant_id = ? ${byGroup} ORDER BY p.id`, scope === 'groups' ? [tenantId, groups] : [tenantId]);
        return rows.map(({ id, ...row }) => ({ source, source_id: String(id), ...row }));
    }
    async groups(tenantId, table, groupTable) {
        const [groups, [all]] = await Promise.all([
            this.db.query(`SELECT g.id, g.name, COUNT(p.id) AS total, COALESCE(SUM(p.email LIKE '%@%'), 0) AS with_email
         FROM ${groupTable} g LEFT JOIN ${table} p ON p.group_id = g.id AND p.tenant_id = g.tenant_id
         WHERE g.tenant_id = ? GROUP BY g.id, g.name ORDER BY g.name`, [tenantId]),
            this.db.query(`SELECT COUNT(*) AS total, COALESCE(SUM(email LIKE '%@%'), 0) AS with_email FROM ${table} WHERE tenant_id = ?`, [tenantId]),
        ]);
        return {
            total: Number(all.total),
            with_email: Number(all.with_email),
            groups: groups.map((group) => ({ id: group.id, name: group.name, total: Number(group.total), with_email: Number(group.with_email) })),
        };
    }
};
exports.BulkEmailAudienceService = BulkEmailAudienceService;
exports.BulkEmailAudienceService = BulkEmailAudienceService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource])
], BulkEmailAudienceService);
//# sourceMappingURL=bulk-email-audience.service.js.map