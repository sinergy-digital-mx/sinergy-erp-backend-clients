import { MigrationInterface, QueryRunner } from 'typeorm';

const CODE = 'error_logs';

/**
 * Errores del sistema por organización.
 * - tenant_error_logs: cada error 500 del servidor con la organización, usuario, ruta y mensaje.
 * - Módulo «Errores del sistema» (Configuración), prendido para todas: cada una ve solo los suyos.
 */
export class TenantErrorLogs1799300000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS tenant_error_logs (
        id VARCHAR(36) NOT NULL PRIMARY KEY,
        tenant_id VARCHAR(36) NOT NULL,
        user_id VARCHAR(36) NULL,
        method VARCHAR(10) NOT NULL,
        path VARCHAR(255) NOT NULL,
        route VARCHAR(255) NULL,
        status_code SMALLINT NOT NULL,
        error_name VARCHAR(120) NULL,
        message VARCHAR(1000) NOT NULL,
        stack TEXT NULL,
        created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        KEY idx_tenant_error_logs_tenant_date (tenant_id, created_at),
        KEY idx_tenant_error_logs_route (tenant_id, route)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    `);
    await queryRunner.query(
      `INSERT INTO modules (id, name, code, parent_module_id, description, category, sort_order, created_at)
       SELECT UUID(), 'Errores del sistema', ?, NULL,
              'Errores del servidor de la organización: qué falló, cuándo y a quién', 'settings', 21, NOW()
       FROM DUAL
       WHERE NOT EXISTS (SELECT 1 FROM modules WHERE code = ?)`,
      [CODE, CODE],
    );
    await queryRunner.query(
      `INSERT INTO tenant_modules (id, tenant_id, module_id, is_enabled, created_at)
       SELECT UUID(), t.id, m.id, 1, NOW()
       FROM rbac_tenants t
       JOIN modules m ON m.code = ?
       WHERE NOT EXISTS (SELECT 1 FROM tenant_modules tm WHERE tm.tenant_id = t.id AND tm.module_id = m.id)`,
      [CODE],
    );
    await queryRunner.query(
      `UPDATE users SET permissions_version = COALESCE(permissions_version, 0) + 1`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE tm FROM tenant_modules tm JOIN modules m ON m.id = tm.module_id WHERE m.code = ?`,
      [CODE],
    );
    await queryRunner.query(`DELETE FROM modules WHERE code = ?`, [CODE]);
    await queryRunner.query(`DROP TABLE IF EXISTS tenant_error_logs`);
  }
}
