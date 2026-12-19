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
var ErrorLogsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ErrorLogsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const crypto_1 = require("crypto");
const RETENTION_DAYS = 90;
let ErrorLogsService = ErrorLogsService_1 = class ErrorLogsService {
    dataSource;
    logger = new common_1.Logger(ErrorLogsService_1.name);
    constructor(dataSource) {
        this.dataSource = dataSource;
    }
    record(input) {
        const message = (input.message || 'Error sin mensaje').replace(/\s+/g, ' ').trim().slice(0, 1000);
        const stack = input.stack ? String(input.stack).slice(0, 6000) : null;
        this.dataSource
            .query(`INSERT INTO tenant_error_logs
           (id, tenant_id, user_id, method, path, route, status_code, error_name, message, stack)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
            (0, crypto_1.randomUUID)(),
            input.tenantId,
            input.userId || null,
            String(input.method || '').slice(0, 10),
            String(input.path || '').slice(0, 255),
            input.route ? String(input.route).slice(0, 255) : null,
            input.statusCode,
            input.errorName ? String(input.errorName).slice(0, 120) : null,
            message,
            stack,
        ])
            .then(() => {
            if (Math.random() < 0.02) {
                return this.dataSource.query(`DELETE FROM tenant_error_logs WHERE tenant_id = ? AND created_at < NOW() - INTERVAL ? DAY`, [input.tenantId, RETENTION_DAYS]);
            }
            return undefined;
        })
            .catch((error) => this.logger.warn(`No se guardó el error de la organización: ${String(error)}`));
    }
    async list(tenantId, query) {
        const page = Math.max(1, Number(query.page) || 1);
        const limit = Math.min(100, Math.max(1, Number(query.limit) || 25));
        const where = ['e.tenant_id = ?'];
        const params = [tenantId];
        const search = String(query.search ?? '').trim();
        if (search) {
            where.push(`(e.message LIKE ? OR e.path LIKE ? OR e.route LIKE ? OR CONCAT_WS(' ', u.first_name, u.last_name) LIKE ?)`);
            const like = `%${search}%`;
            params.push(like, like, like, like);
        }
        if (query.route) {
            where.push('e.route = ?');
            params.push(query.route);
        }
        if (query.from) {
            where.push('e.created_at >= ?');
            params.push(`${query.from} 00:00:00`);
        }
        if (query.to) {
            where.push('e.created_at <= ?');
            params.push(`${query.to} 23:59:59`);
        }
        const whereSql = where.join(' AND ');
        const [countRow] = await this.dataSource.query(`SELECT COUNT(*) AS total FROM tenant_error_logs e LEFT JOIN users u ON u.id = e.user_id WHERE ${whereSql}`, params);
        const rows = await this.dataSource.query(`SELECT e.id, e.method, e.path, e.route, e.status_code, e.error_name, e.message, e.stack, e.created_at,
              e.user_id, NULLIF(TRIM(CONCAT_WS(' ', u.first_name, u.last_name)), '') AS user_name
         FROM tenant_error_logs e
         LEFT JOIN users u ON u.id = e.user_id
        WHERE ${whereSql}
        ORDER BY e.created_at DESC
        LIMIT ? OFFSET ?`, [...params, limit, (page - 1) * limit]);
        const total = Number(countRow?.total ?? 0);
        const totalPages = total ? Math.ceil(total / limit) : 0;
        return { data: rows, total, page, limit, totalPages, hasNext: page < totalPages, hasPrev: page > 1 };
    }
    async stats(tenantId) {
        const [row] = await this.dataSource.query(`SELECT
         SUM(created_at >= CURDATE()) AS today,
         SUM(created_at >= NOW() - INTERVAL 7 DAY) AS last_7_days,
         COUNT(*) AS total,
         COUNT(DISTINCT CASE WHEN created_at >= NOW() - INTERVAL 7 DAY THEN user_id END) AS users_7_days
       FROM tenant_error_logs WHERE tenant_id = ?`, [tenantId]);
        const top = await this.dataSource.query(`SELECT COALESCE(route, path) AS route, COUNT(*) AS total, MAX(created_at) AS last_at
         FROM tenant_error_logs
        WHERE tenant_id = ? AND created_at >= NOW() - INTERVAL 7 DAY
        GROUP BY COALESCE(route, path)
        ORDER BY total DESC
        LIMIT 5`, [tenantId]);
        return {
            today: Number(row?.today ?? 0),
            last_7_days: Number(row?.last_7_days ?? 0),
            total: Number(row?.total ?? 0),
            users_7_days: Number(row?.users_7_days ?? 0),
            top_routes: top.map((item) => ({ route: item.route, total: Number(item.total), last_at: item.last_at })),
        };
    }
};
exports.ErrorLogsService = ErrorLogsService;
exports.ErrorLogsService = ErrorLogsService = ErrorLogsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource])
], ErrorLogsService);
//# sourceMappingURL=error-logs.service.js.map