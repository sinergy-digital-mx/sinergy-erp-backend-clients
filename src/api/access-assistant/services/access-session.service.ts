import {
  BadRequestException,
  ForbiddenException,
  GoneException,
  Injectable,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes, randomUUID } from 'crypto';
import { DataSource } from 'typeorm';
import type { AgentCaller } from '../../ai/agent.types';
import {
  AuditAction,
  AuditLog,
  AuditResult,
} from '../../../entities/rbac/audit-log.entity';
import { isSubmoduleEnabled } from '../../rbac/utils/tenant-submodule.util';
import {
  ACCESS_ASSISTANT_SUBMODULE,
  FAILED_WINDOW_MINUTES,
  IDLE_MINUTES,
  MAX_FAILED_ATTEMPTS,
  MAX_MINUTES,
  MAX_TURNS,
  SESSION_ENDED,
} from '../access-assistant.constants';

export interface AccessSessionState {
  /** Segundos que faltan para que se cierre sola si no se usa. */
  seconds_left: number;
}

const hash = (token: string): string =>
  createHash('sha256').update(token).digest('hex');

/**
 * Sesión corta del asistente de accesos. La organización y el usuario salen siempre del JWT, nunca de lo que manda la
 * pantalla; el rol administrador se revisa en la base en cada llamada, así que quitárselo a alguien lo deja fuera al momento.
 * Las horas se comparan en la base para no depender de la zona horaria del servidor.
 */
@Injectable()
export class AccessSessionService {
  constructor(private readonly dataSource: DataSource) {}

  async open(
    caller: AgentCaller,
    password: string,
  ): Promise<AccessSessionState & { session_token: string }> {
    await this.assertAllowed(caller);
    const id = randomUUID();
    // El intento se anota antes de comparar: varios a la vez también cuentan.
    await this.dataSource.query(
      `INSERT INTO access_assistant_sessions (id, tenant_id, user_id, status) VALUES (?, ?, ?, 'failed')`,
      [id, caller.tenantId, caller.userId],
    );
    const [{ attempts }] = await this.dataSource.query(
      `SELECT COUNT(*) attempts FROM access_assistant_sessions
       WHERE tenant_id = ? AND user_id = ? AND status = 'failed' AND created_at > NOW() - INTERVAL ? MINUTE`,
      [caller.tenantId, caller.userId, FAILED_WINDOW_MINUTES],
    );
    if (Number(attempts) > MAX_FAILED_ATTEMPTS) {
      throw new BadRequestException(
        `Demasiados intentos. Espera ${FAILED_WINDOW_MINUTES} minutos y vuelve a probar.`,
      );
    }
    const [user] = await this.dataSource.query(
      `SELECT password FROM users WHERE id = ? AND tenant_id = ?`,
      [caller.userId, caller.tenantId],
    );
    if (!user?.password || !(await bcrypt.compare(password, user.password))) {
      await this.audit(
        caller,
        AuditResult.FAILURE,
        'Contraseña incorrecta al abrir el asistente de accesos',
      );
      throw new BadRequestException('La contraseña no es correcta.');
    }

    const token = randomBytes(32).toString('hex');
    // Una sola sesión abierta por persona.
    await this.dataSource.query(
      `UPDATE access_assistant_sessions SET status = 'closed', ended_at = NOW()
       WHERE tenant_id = ? AND user_id = ? AND status = 'open'`,
      [caller.tenantId, caller.userId],
    );
    await this.dataSource.query(
      `UPDATE access_assistant_sessions
       SET status = 'open', token_hash = ?, last_used_at = NOW(), expires_at = NOW() + INTERVAL ? MINUTE
       WHERE id = ?`,
      [hash(token), MAX_MINUTES, id],
    );
    await this.audit(
      caller,
      AuditResult.SUCCESS,
      'Abrió el asistente de accesos',
    );
    return { session_token: token, seconds_left: IDLE_MINUTES * 60 };
  }

  /** Revisa la sesión y la marca como usada. Regresa su id. */
  async use(
    caller: AgentCaller,
    token: string,
    countsAsTurn = false,
  ): Promise<string> {
    await this.assertAllowed(caller);
    const [session] = await this.dataSource.query(
      `SELECT id, status, turns,
              expires_at <= NOW() AS over_limit,
              last_used_at <= NOW() - INTERVAL ? MINUTE AS idle
       FROM access_assistant_sessions
       WHERE token_hash = ? AND tenant_id = ? AND user_id = ?`,
      [IDLE_MINUTES, hash(token), caller.tenantId, caller.userId],
    );
    if (!session || session.status !== 'open')
      throw ended(
        'La sesión del asistente ya se cerró. Ábrela otra vez para seguir.',
      );
    const reason = Number(session.over_limit)
      ? `La sesión se cerró: dura máximo ${MAX_MINUTES} minutos. Ábrela otra vez para seguir.`
      : Number(session.idle)
        ? `La sesión se cerró por ${IDLE_MINUTES} minutos sin uso. Ábrela otra vez para seguir.`
        : countsAsTurn && Number(session.turns) >= MAX_TURNS
          ? 'La sesión se cerró: llegó al máximo de mensajes. Ábrela otra vez para seguir.'
          : null;
    if (reason) {
      await this.dataSource.query(
        `UPDATE access_assistant_sessions SET status = 'expired', ended_at = NOW() WHERE id = ? AND status = 'open'`,
        [session.id],
      );
      throw ended(reason);
    }
    await this.dataSource.query(
      `UPDATE access_assistant_sessions SET last_used_at = NOW(), turns = turns + ? WHERE id = ?`,
      [countsAsTurn ? 1 : 0, session.id],
    );
    return session.id;
  }

  async state(sessionId: string): Promise<AccessSessionState> {
    const [row] = await this.dataSource.query(
      `SELECT GREATEST(0, LEAST(TIMESTAMPDIFF(SECOND, NOW(), expires_at),
                                TIMESTAMPDIFF(SECOND, NOW(), last_used_at + INTERVAL ? MINUTE))) AS seconds_left
       FROM access_assistant_sessions WHERE id = ? AND status = 'open'`,
      [IDLE_MINUTES, sessionId],
    );
    return { seconds_left: Number(row?.seconds_left ?? 0) };
  }

  async close(caller: AgentCaller, token: string): Promise<void> {
    await this.dataSource.query(
      `UPDATE access_assistant_sessions SET status = 'closed', ended_at = NOW()
       WHERE token_hash = ? AND tenant_id = ? AND user_id = ? AND status = 'open'`,
      [hash(token), caller.tenantId, caller.userId],
    );
  }

  /** Solo el rol administrador (Dirección), activo y de esta organización, con el asistente prendido. */
  private async assertAllowed(caller: AgentCaller): Promise<void> {
    const denied = new ForbiddenException(
      'Solo Dirección puede usar el asistente de accesos.',
    );
    if (!caller.tenantId || !caller.userId) throw denied;
    const [admin] = await this.dataSource.query(
      `SELECT 1
       FROM users u
       JOIN user_status s ON s.id = u.status_id AND s.code = 'active'
       JOIN rbac_user_roles ur ON ur.user_id = u.id AND ur.tenant_id = u.tenant_id
       JOIN rbac_roles r ON r.id = ur.role_id AND r.tenant_id = u.tenant_id AND r.is_admin = 1
       WHERE u.id = ? AND u.tenant_id = ?
       LIMIT 1`,
      [caller.userId, caller.tenantId],
    );
    if (!admin) throw denied;
    const enabled = await isSubmoduleEnabled(
      (sql, params) => this.dataSource.query(sql, params),
      caller.tenantId,
      ACCESS_ASSISTANT_SUBMODULE,
    );
    if (!enabled)
      throw new ForbiddenException(
        'El asistente de accesos no está activo para tu empresa.',
      );
  }

  private async audit(
    caller: AgentCaller,
    result: AuditResult,
    details: string,
  ): Promise<void> {
    await this.dataSource.getRepository(AuditLog).insert({
      action:
        result === AuditResult.SUCCESS
          ? AuditAction.ACCESS_GRANTED
          : AuditAction.ACCESS_DENIED,
      result,
      actorId: caller.userId,
      userId: caller.userId,
      tenantId: caller.tenantId,
      resourceType: 'access_assistant',
      details,
    });
  }
}

/** 410 y no 401: la sesión del ERP sigue bien, solo se cerró la del asistente. */
const ended = (message: string): GoneException =>
  new GoneException({ statusCode: 410, code: SESSION_ENDED, message });
