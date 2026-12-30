"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AccessSessionService = void 0;
const common_1 = require("@nestjs/common");
const bcrypt = __importStar(require("bcrypt"));
const crypto_1 = require("crypto");
const typeorm_1 = require("typeorm");
const audit_log_entity_1 = require("../../../entities/rbac/audit-log.entity");
const tenant_submodule_util_1 = require("../../rbac/utils/tenant-submodule.util");
const access_assistant_constants_1 = require("../access-assistant.constants");
const hash = (token) => (0, crypto_1.createHash)('sha256').update(token).digest('hex');
let AccessSessionService = class AccessSessionService {
    dataSource;
    constructor(dataSource) {
        this.dataSource = dataSource;
    }
    async open(caller, password) {
        await this.assertAllowed(caller);
        const id = (0, crypto_1.randomUUID)();
        await this.dataSource.query(`INSERT INTO access_assistant_sessions (id, tenant_id, user_id, status) VALUES (?, ?, ?, 'failed')`, [id, caller.tenantId, caller.userId]);
        const [{ attempts }] = await this.dataSource.query(`SELECT COUNT(*) attempts FROM access_assistant_sessions
       WHERE tenant_id = ? AND user_id = ? AND status = 'failed' AND created_at > NOW() - INTERVAL ? MINUTE`, [caller.tenantId, caller.userId, access_assistant_constants_1.FAILED_WINDOW_MINUTES]);
        if (Number(attempts) > access_assistant_constants_1.MAX_FAILED_ATTEMPTS) {
            throw new common_1.BadRequestException(`Demasiados intentos. Espera ${access_assistant_constants_1.FAILED_WINDOW_MINUTES} minutos y vuelve a probar.`);
        }
        const [user] = await this.dataSource.query(`SELECT password FROM users WHERE id = ? AND tenant_id = ?`, [caller.userId, caller.tenantId]);
        if (!user?.password || !(await bcrypt.compare(password, user.password))) {
            await this.audit(caller, audit_log_entity_1.AuditResult.FAILURE, 'Contraseña incorrecta al abrir el asistente de accesos');
            throw new common_1.BadRequestException('La contraseña no es correcta.');
        }
        const token = (0, crypto_1.randomBytes)(32).toString('hex');
        await this.dataSource.query(`UPDATE access_assistant_sessions SET status = 'closed', ended_at = NOW()
       WHERE tenant_id = ? AND user_id = ? AND status = 'open'`, [caller.tenantId, caller.userId]);
        await this.dataSource.query(`UPDATE access_assistant_sessions
       SET status = 'open', token_hash = ?, last_used_at = NOW(), expires_at = NOW() + INTERVAL ? MINUTE
       WHERE id = ?`, [hash(token), access_assistant_constants_1.MAX_MINUTES, id]);
        await this.audit(caller, audit_log_entity_1.AuditResult.SUCCESS, 'Abrió el asistente de accesos');
        return { session_token: token, seconds_left: access_assistant_constants_1.IDLE_MINUTES * 60 };
    }
    async use(caller, token, countsAsTurn = false) {
        await this.assertAllowed(caller);
        const [session] = await this.dataSource.query(`SELECT id, status, turns,
              expires_at <= NOW() AS over_limit,
              last_used_at <= NOW() - INTERVAL ? MINUTE AS idle
       FROM access_assistant_sessions
       WHERE token_hash = ? AND tenant_id = ? AND user_id = ?`, [access_assistant_constants_1.IDLE_MINUTES, hash(token), caller.tenantId, caller.userId]);
        if (!session || session.status !== 'open')
            throw ended('La sesión del asistente ya se cerró. Ábrela otra vez para seguir.');
        const reason = Number(session.over_limit)
            ? `La sesión se cerró: dura máximo ${access_assistant_constants_1.MAX_MINUTES} minutos. Ábrela otra vez para seguir.`
            : Number(session.idle)
                ? `La sesión se cerró por ${access_assistant_constants_1.IDLE_MINUTES} minutos sin uso. Ábrela otra vez para seguir.`
                : countsAsTurn && Number(session.turns) >= access_assistant_constants_1.MAX_TURNS
                    ? 'La sesión se cerró: llegó al máximo de mensajes. Ábrela otra vez para seguir.'
                    : null;
        if (reason) {
            await this.dataSource.query(`UPDATE access_assistant_sessions SET status = 'expired', ended_at = NOW() WHERE id = ? AND status = 'open'`, [session.id]);
            throw ended(reason);
        }
        await this.dataSource.query(`UPDATE access_assistant_sessions SET last_used_at = NOW(), turns = turns + ? WHERE id = ?`, [countsAsTurn ? 1 : 0, session.id]);
        return session.id;
    }
    async state(sessionId) {
        const [row] = await this.dataSource.query(`SELECT GREATEST(0, LEAST(TIMESTAMPDIFF(SECOND, NOW(), expires_at),
                                TIMESTAMPDIFF(SECOND, NOW(), last_used_at + INTERVAL ? MINUTE))) AS seconds_left
       FROM access_assistant_sessions WHERE id = ? AND status = 'open'`, [access_assistant_constants_1.IDLE_MINUTES, sessionId]);
        return { seconds_left: Number(row?.seconds_left ?? 0) };
    }
    async close(caller, token) {
        await this.dataSource.query(`UPDATE access_assistant_sessions SET status = 'closed', ended_at = NOW()
       WHERE token_hash = ? AND tenant_id = ? AND user_id = ? AND status = 'open'`, [hash(token), caller.tenantId, caller.userId]);
    }
    async assertAllowed(caller) {
        const denied = new common_1.ForbiddenException('Solo Dirección puede usar el asistente de accesos.');
        if (!caller.tenantId || !caller.userId)
            throw denied;
        const [admin] = await this.dataSource.query(`SELECT 1
       FROM users u
       JOIN user_status s ON s.id = u.status_id AND s.code = 'active'
       JOIN rbac_user_roles ur ON ur.user_id = u.id AND ur.tenant_id = u.tenant_id
       JOIN rbac_roles r ON r.id = ur.role_id AND r.tenant_id = u.tenant_id AND r.is_admin = 1
       WHERE u.id = ? AND u.tenant_id = ?
       LIMIT 1`, [caller.userId, caller.tenantId]);
        if (!admin)
            throw denied;
        const enabled = await (0, tenant_submodule_util_1.isSubmoduleEnabled)((sql, params) => this.dataSource.query(sql, params), caller.tenantId, access_assistant_constants_1.ACCESS_ASSISTANT_SUBMODULE);
        if (!enabled)
            throw new common_1.ForbiddenException('El asistente de accesos no está activo para tu empresa.');
    }
    async audit(caller, result, details) {
        await this.dataSource.getRepository(audit_log_entity_1.AuditLog).insert({
            action: result === audit_log_entity_1.AuditResult.SUCCESS
                ? audit_log_entity_1.AuditAction.ACCESS_GRANTED
                : audit_log_entity_1.AuditAction.ACCESS_DENIED,
            result,
            actorId: caller.userId,
            userId: caller.userId,
            tenantId: caller.tenantId,
            resourceType: 'access_assistant',
            details,
        });
    }
};
exports.AccessSessionService = AccessSessionService;
exports.AccessSessionService = AccessSessionService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource])
], AccessSessionService);
const ended = (message) => new common_1.GoneException({ statusCode: 410, code: access_assistant_constants_1.SESSION_ENDED, message });
//# sourceMappingURL=access-session.service.js.map