import { MigrationInterface, QueryRunner } from 'typeorm';

const MODULE_CODE = 'price_updates';

/**
 * Costos de Compras: el último costo de cada producto, vivo y fuera de las versiones, con historial.
 * La versión guarda su copia (`purchase_cost`): al publicarse ya no se mueve.
 */
export class PriceUpdatePurchaseCosts1799330000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS price_update_purchase_costs (
        id varchar(36) NOT NULL,
        tenant_id varchar(36) NOT NULL,
        product_id varchar(36) NOT NULL,
        cost decimal(16,4) NOT NULL,
        previous_cost decimal(16,4) NULL,
        note varchar(160) NULL,
        updated_by varchar(36) NULL,
        updated_at datetime NOT NULL,
        PRIMARY KEY (id),
        UNIQUE KEY price_update_purchase_cost_unique (tenant_id, product_id),
        CONSTRAINT fk_pu_purchase_cost_product FOREIGN KEY (product_id)
          REFERENCES products (id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS price_update_purchase_cost_logs (
        id varchar(36) NOT NULL,
        tenant_id varchar(36) NOT NULL,
        product_id varchar(36) NOT NULL,
        cost decimal(16,4) NOT NULL,
        note varchar(160) NULL,
        created_by varchar(36) NULL,
        created_at datetime NOT NULL,
        PRIMARY KEY (id),
        KEY price_update_purchase_cost_log_index (tenant_id, product_id, created_at),
        CONSTRAINT fk_pu_purchase_cost_log_product FOREIGN KEY (product_id)
          REFERENCES products (id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    `);
    const [col] = await queryRunner.query(
      `SELECT 1 FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'price_list_version_costs' AND COLUMN_NAME = 'purchase_cost'`,
    );
    if (!col) {
      await queryRunner.query(`
        ALTER TABLE price_list_version_costs
          ADD COLUMN purchase_cost decimal(16,4) NULL,
          ADD COLUMN purchase_cost_at datetime NULL
      `);
    }

    // Permiso propio: Compras captura costos sin poder mover precios.
    await queryRunner.query(`
      INSERT INTO rbac_permissions (id, entity_registry_id, module_id, action, description, is_system_permission, created_at, updated_at)
      SELECT UUID(), er.id, m.id, 'Costs', 'Capturar los costos de compra (sin ver ni mover precios)', 1, NOW(), NOW()
      FROM entity_registry er
      JOIN modules m ON m.code = '${MODULE_CODE}'
      WHERE er.code = '${MODULE_CODE}'
        AND NOT EXISTS (SELECT 1 FROM rbac_permissions p WHERE p.module_id = m.id AND p.action = 'Costs')
    `);
    await queryRunner.query(`
      INSERT INTO rbac_role_permissions (id, role_id, permission_id, created_at)
      SELECT UUID(), rp.role_id, np.id, NOW()
      FROM rbac_role_permissions rp
      JOIN rbac_permissions up ON up.id = rp.permission_id AND up.action = 'Update'
      JOIN modules m ON m.id = up.module_id AND m.code = '${MODULE_CODE}'
      JOIN rbac_permissions np ON np.module_id = m.id AND np.action = 'Costs'
      WHERE NOT EXISTS (
        SELECT 1 FROM rbac_role_permissions x WHERE x.role_id = rp.role_id AND x.permission_id = np.id
      )
    `);
    await queryRunner.query(`
      UPDATE users u
      JOIN tenant_modules tm ON tm.tenant_id = u.tenant_id
      JOIN modules m ON m.id = tm.module_id AND m.code = '${MODULE_CODE}'
      SET u.permissions_version = u.permissions_version + 1
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE rp FROM rbac_role_permissions rp
      JOIN rbac_permissions p ON p.id = rp.permission_id
      JOIN modules m ON m.id = p.module_id
      WHERE m.code = '${MODULE_CODE}' AND p.action = 'Costs'
    `);
    await queryRunner.query(`
      DELETE p FROM rbac_permissions p JOIN modules m ON m.id = p.module_id
      WHERE m.code = '${MODULE_CODE}' AND p.action = 'Costs'
    `);
    await queryRunner.query(`ALTER TABLE price_list_version_costs DROP COLUMN purchase_cost, DROP COLUMN purchase_cost_at`);
    await queryRunner.query(`DROP TABLE IF EXISTS price_update_purchase_cost_logs`);
    await queryRunner.query(`DROP TABLE IF EXISTS price_update_purchase_costs`);
  }
}
