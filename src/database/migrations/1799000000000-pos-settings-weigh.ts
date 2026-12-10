import { MigrationInterface, QueryRunner } from 'typeorm';

const VERDULERIA_TENANT_ID = 'a9c67ebf-715f-4cec-9af5-ba233e9f8e05';

/**
 * Configuración › Punto de venta por organización (pos_settings).
 * "Pesar en el punto de venta" pasa del submódulo de Admin (pos_scale) a esta configuración,
 * que controla cada organización. Prendido en La Verdulería; las demás quedan apagadas.
 */
export class PosSettingsWeigh1799000000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS pos_settings (
        id varchar(36) NOT NULL,
        tenant_id varchar(36) NOT NULL,
        weigh_enabled tinyint NOT NULL DEFAULT 0,
        updated_by varchar(36) NULL,
        created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_pos_settings_tenant (tenant_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
    await queryRunner.query(
      `INSERT INTO pos_settings (id, tenant_id, weigh_enabled) VALUES (UUID(), ?, 1)
       ON DUPLICATE KEY UPDATE weigh_enabled = 1`,
      [VERDULERIA_TENANT_ID],
    );
    // El submódulo de Admin ya no se usa: la llave es esta configuración.
    await queryRunner.query(
      `DELETE tm FROM tenant_modules tm JOIN modules m ON m.id = tm.module_id WHERE m.code = 'pos_scale'`,
    );
    await queryRunner.query(`DELETE FROM modules WHERE code = 'pos_scale'`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS pos_settings');
  }
}
