import { MigrationInterface, QueryRunner } from 'typeorm';

const CODE = 'access_assistant';
/** Maderería Zona Norte: la primera con el asistente de accesos. En las demás queda apagado. */
const TENANT_ID = 'afff1757-dbcf-4715-a756-6b22bb2c59d5';

/**
 * Asistente de accesos (hijo de Roles y Permisos): sesiones cortas con contraseña y cambios propuestos.
 * No cambia roles ni permisos.
 */
export class AccessAssistant1799650000000 implements MigrationInterface {
  name = 'AccessAssistant1799650000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS access_assistant_sessions (
        id varchar(36) NOT NULL,
        tenant_id varchar(36) NOT NULL,
        user_id varchar(36) NOT NULL,
        token_hash char(64) NULL,
        status varchar(12) NOT NULL DEFAULT 'failed',
        turns int NOT NULL DEFAULT 0,
        created_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
        last_used_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
        expires_at datetime NULL,
        ended_at datetime NULL,
        PRIMARY KEY (id),
        UNIQUE KEY uq_access_session_token (token_hash),
        KEY idx_access_session_user (tenant_id, user_id, status, created_at)
      ) ENGINE=InnoDB
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS access_assistant_changes (
        id varchar(36) NOT NULL,
        session_id varchar(36) NOT NULL,
        tenant_id varchar(36) NOT NULL,
        user_id varchar(36) NOT NULL,
        title varchar(255) NOT NULL,
        plan json NOT NULL,
        signature char(64) NOT NULL,
        status varchar(12) NOT NULL DEFAULT 'pending',
        created_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
        applied_at datetime NULL,
        PRIMARY KEY (id),
        KEY idx_access_change_session (session_id, status),
        KEY idx_access_change_tenant (tenant_id, created_at)
      ) ENGINE=InnoDB
    `);
    await queryRunner.query(
      `INSERT INTO modules (id, name, code, parent_module_id, description, category, sort_order, created_at)
       SELECT UUID(), 'Asistente de accesos', ?, parent.id,
              'Agente de IA para consultar y cambiar roles y permisos. Solo el rol administrador, con contraseña y sesión corta',
              parent.category, 12, NOW()
       FROM modules parent
       WHERE parent.code = 'roles'
         AND NOT EXISTS (SELECT 1 FROM modules WHERE code = ?)`,
      [CODE, CODE],
    );
    await queryRunner.query(
      `INSERT INTO tenant_modules (id, tenant_id, module_id, is_enabled, created_at)
       SELECT UUID(), t.id, m.id, IF(t.id = ?, 1, 0), NOW()
       FROM rbac_tenants t
       JOIN modules m ON m.code = ?
       WHERE NOT EXISTS (SELECT 1 FROM tenant_modules tm WHERE tm.tenant_id = t.id AND tm.module_id = m.id)`,
      [TENANT_ID, CODE],
    );
    await queryRunner.query(
      `UPDATE users SET permissions_version = COALESCE(permissions_version, 0) + 1 WHERE tenant_id = ?`,
      [TENANT_ID],
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE tm FROM tenant_modules tm JOIN modules m ON m.id = tm.module_id WHERE m.code = ?`,
      [CODE],
    );
    await queryRunner.query(`DELETE FROM modules WHERE code = ?`, [CODE]);
    await queryRunner.query('DROP TABLE IF EXISTS access_assistant_changes');
    await queryRunner.query('DROP TABLE IF EXISTS access_assistant_sessions');
  }
}
