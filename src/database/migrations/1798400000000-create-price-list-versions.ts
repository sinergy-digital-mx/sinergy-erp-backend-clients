import { MigrationInterface, QueryRunner } from 'typeorm';

const MODULE_CODE = 'price_updates';
const ENTITY_CODE = 'price_updates';

/**
 * Versiones de listas de precio (Actualización de precio).
 * Una versión agrupa todas las listas: borrador → publicada (vigente) → reemplazada.
 * Guarda la foto de costos (C1, C2, PC), los precios por lista y unidad, y el registro de envíos.
 */
export class CreatePriceListVersions1798400000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS price_list_versions (
        id varchar(36) NOT NULL,
        tenant_id varchar(36) NOT NULL,
        number int NOT NULL,
        name varchar(120) NOT NULL,
        status varchar(16) NOT NULL DEFAULT 'draft',
        valid_from date NULL,
        valid_to date NULL,
        notes text NULL,
        price_list_ids json NULL,
        editable_list_ids json NULL,
        base_version_id varchar(36) NULL,
        created_by varchar(36) NULL,
        published_by varchar(36) NULL,
        published_at timestamp NULL,
        superseded_at timestamp NULL,
        created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY price_list_version_number_unique (tenant_id, number),
        KEY price_list_version_status_index (tenant_id, status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS price_list_version_costs (
        id varchar(36) NOT NULL,
        version_id varchar(36) NOT NULL,
        product_id varchar(36) NOT NULL,
        cost_1 decimal(16,4) NULL,
        cost_2 decimal(16,4) NULL,
        average_cost decimal(16,4) NULL,
        average_is_manual tinyint(1) NOT NULL DEFAULT 0,
        previous_average_cost decimal(16,4) NULL,
        purchase_1_folio varchar(60) NULL,
        purchase_1_at datetime NULL,
        purchase_2_folio varchar(60) NULL,
        purchase_2_at datetime NULL,
        updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY price_list_version_cost_unique (version_id, product_id),
        CONSTRAINT fk_plv_cost_version FOREIGN KEY (version_id)
          REFERENCES price_list_versions (id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS price_list_version_items (
        id varchar(36) NOT NULL,
        version_id varchar(36) NOT NULL,
        product_id varchar(36) NOT NULL,
        price_list_id varchar(36) NOT NULL,
        product_uom_id varchar(36) NOT NULL,
        price decimal(16,4) NOT NULL,
        previous_price decimal(16,4) NULL,
        updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY price_list_version_item_unique (version_id, product_id, price_list_id, product_uom_id),
        KEY price_list_version_item_list_index (version_id, price_list_id),
        CONSTRAINT fk_plv_item_version FOREIGN KEY (version_id)
          REFERENCES price_list_versions (id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS price_list_version_sends (
        id varchar(36) NOT NULL,
        tenant_id varchar(36) NOT NULL,
        version_id varchar(36) NOT NULL,
        price_list_id varchar(36) NOT NULL,
        customer_id varchar(36) NULL,
        channel varchar(16) NOT NULL,
        formats varchar(20) NOT NULL,
        to_email varchar(255) NULL,
        subject varchar(255) NULL,
        status varchar(16) NOT NULL DEFAULT 'sent',
        error_message varchar(500) NULL,
        sent_by varchar(36) NULL,
        sent_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        KEY price_list_version_send_version_index (version_id, sent_at),
        CONSTRAINT fk_plv_send_version FOREIGN KEY (version_id)
          REFERENCES price_list_versions (id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    `);

    await queryRunner.query(`
      UPDATE modules
      SET description = 'Versiones semanales de las listas de precio: costos, márgenes, publicación y envío a clientes.'
      WHERE code = '${MODULE_CODE}';
    `);

    // Permisos nuevos: publicar una versión y enviarla a clientes.
    await queryRunner.query(`
      INSERT INTO rbac_permissions (id, entity_registry_id, module_id, action, description, is_system_permission, created_at, updated_at)
      SELECT UUID(), er.id, m.id, a.action, a.description, 1, NOW(), NOW()
      FROM entity_registry er
      JOIN modules m ON m.code = '${MODULE_CODE}'
      JOIN (
        SELECT 'Publish' AS action, 'Publicar una versión de listas de precio' AS description
        UNION ALL SELECT 'Send', 'Descargar y enviar listas de precio a clientes'
      ) a
      WHERE er.code = '${ENTITY_CODE}'
        AND NOT EXISTS (
          SELECT 1 FROM rbac_permissions p
          WHERE p.module_id = m.id AND p.action = a.action
        );
    `);

    // Los roles que ya podían editar la hoja reciben los permisos nuevos.
    await queryRunner.query(`
      INSERT INTO rbac_role_permissions (id, role_id, permission_id, created_at)
      SELECT UUID(), rp.role_id, np.id, NOW()
      FROM rbac_role_permissions rp
      JOIN rbac_permissions up ON up.id = rp.permission_id AND up.action = 'Update'
      JOIN modules m ON m.id = up.module_id AND m.code = '${MODULE_CODE}'
      JOIN rbac_permissions np ON np.module_id = m.id AND np.action IN ('Publish', 'Send')
      WHERE NOT EXISTS (
        SELECT 1 FROM rbac_role_permissions x
        WHERE x.role_id = rp.role_id AND x.permission_id = np.id
      );
    `);

    await queryRunner.query(`
      UPDATE users u
      JOIN tenant_modules tm ON tm.tenant_id = u.tenant_id
      JOIN modules m ON m.id = tm.module_id AND m.code = '${MODULE_CODE}'
      SET u.permissions_version = u.permissions_version + 1;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE rp FROM rbac_role_permissions rp
      INNER JOIN rbac_permissions p ON p.id = rp.permission_id
      INNER JOIN modules m ON m.id = p.module_id
      WHERE m.code = '${MODULE_CODE}' AND p.action IN ('Publish', 'Send');
    `);
    await queryRunner.query(`
      DELETE p FROM rbac_permissions p
      INNER JOIN modules m ON m.id = p.module_id
      WHERE m.code = '${MODULE_CODE}' AND p.action IN ('Publish', 'Send');
    `);
    await queryRunner.query(`DROP TABLE IF EXISTS price_list_version_sends`);
    await queryRunner.query(`DROP TABLE IF EXISTS price_list_version_items`);
    await queryRunner.query(`DROP TABLE IF EXISTS price_list_version_costs`);
    await queryRunner.query(`DROP TABLE IF EXISTS price_list_versions`);
  }
}
