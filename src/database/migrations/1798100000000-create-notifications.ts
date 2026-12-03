import { MigrationInterface, QueryRunner } from 'typeorm';

const MODULE_CODE = 'notifications';
const ENTITY_CODE = 'notifications';

/**
 * Módulo Notificaciones (recordatorios de pago vencido por WhatsApp/correo).
 * - notification_rules: reglas por organización (canales, horarios, configuración).
 * - notification_deliveries: bitácora de envíos; índice único por regla · cliente ·
 *   contrato · canal · horario para que los envíos programados sean idempotentes.
 * El módulo se registra pero no se habilita ni se asigna a roles: cada organización
 * lo activa desde el panel de módulos (no toca datos de otras organizaciones).
 */
export class CreateNotifications1798100000000 implements MigrationInterface {
  name = 'CreateNotifications1798100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS notification_rules (
        id varchar(36) NOT NULL,
        tenant_id varchar(36) NOT NULL,
        type varchar(40) NOT NULL,
        name varchar(150) NOT NULL,
        description text NULL,
        channels json NOT NULL,
        enabled tinyint(1) NOT NULL DEFAULT 0,
        times_per_day tinyint NOT NULL DEFAULT 1,
        send_times json NOT NULL,
        timezone varchar(64) NOT NULL DEFAULT 'America/Tijuana',
        config json NULL,
        message_template text NULL,
        last_run_at timestamp NULL,
        last_slot_key varchar(20) NULL,
        created_by varchar(36) NULL,
        created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        KEY idx_notification_rules_tenant (tenant_id),
        KEY idx_notification_rules_enabled (enabled, type),
        CONSTRAINT fk_notification_rules_tenant
          FOREIGN KEY (tenant_id) REFERENCES rbac_tenants(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS notification_deliveries (
        id varchar(36) NOT NULL,
        tenant_id varchar(36) NOT NULL,
        rule_id varchar(36) NULL,
        customer_id int NULL,
        contract_id varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL,
        channel varchar(16) NOT NULL,
        status varchar(16) NOT NULL DEFAULT 'queued',
        \`trigger\` varchar(16) NOT NULL DEFAULT 'scheduled',
        slot_key varchar(40) NOT NULL,
        recipient varchar(190) NULL,
        error_message varchar(500) NULL,
        whatsapp_message_id varchar(36) NULL,
        payload json NULL,
        created_by varchar(36) NULL,
        created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_notification_deliveries_slot (rule_id, customer_id, contract_id, channel, slot_key),
        KEY idx_notification_deliveries_tenant_created (tenant_id, created_at),
        KEY idx_notification_deliveries_tenant_status (tenant_id, status),
        KEY idx_notification_deliveries_contract (tenant_id, contract_id),
        KEY idx_notification_deliveries_customer (customer_id),
        CONSTRAINT fk_notification_deliveries_tenant
          FOREIGN KEY (tenant_id) REFERENCES rbac_tenants(id) ON DELETE CASCADE,
        CONSTRAINT fk_notification_deliveries_rule
          FOREIGN KEY (rule_id) REFERENCES notification_rules(id) ON DELETE SET NULL,
        CONSTRAINT fk_notification_deliveries_customer
          FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,
        CONSTRAINT fk_notification_deliveries_contract
          FOREIGN KEY (contract_id) REFERENCES contracts(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    `);

    await queryRunner.query(`
      INSERT INTO modules (id, name, code, description, category, sort_order, created_at)
      SELECT UUID(), 'Notificaciones', '${MODULE_CODE}',
        'Recordatorios automáticos o manuales a clientes (pagos vencidos) por WhatsApp y correo',
        'communication', 45, NOW()
      WHERE NOT EXISTS (SELECT 1 FROM modules WHERE code = '${MODULE_CODE}')
    `);

    await queryRunner.query(`
      INSERT INTO entity_registry (code, name)
      SELECT '${ENTITY_CODE}', 'Notificaciones'
      WHERE NOT EXISTS (SELECT 1 FROM entity_registry WHERE code = '${ENTITY_CODE}')
    `);

    await queryRunner.query(`
      INSERT INTO rbac_permissions (id, entity_registry_id, module_id, action, description, is_system_permission, created_at, updated_at)
      SELECT UUID(), er.id, m.id, a.action, a.description, 1, NOW(), NOW()
      FROM entity_registry er
      JOIN modules m ON m.code = '${MODULE_CODE}'
      JOIN (
        SELECT 'ViewMenu' AS action, 'Ver Notificaciones en Configuración' AS description
        UNION ALL SELECT 'Read', 'Consultar reglas, vista previa e historial de envíos'
        UNION ALL SELECT 'Create', 'Crear reglas de notificación'
        UNION ALL SELECT 'Update', 'Editar, activar y desactivar reglas de notificación'
        UNION ALL SELECT 'Delete', 'Eliminar reglas de notificación'
        UNION ALL SELECT 'Send', 'Enviar recordatorios manualmente (a todos o desde el contrato)'
      ) a
      WHERE er.code = '${ENTITY_CODE}'
        AND NOT EXISTS (
          SELECT 1 FROM rbac_permissions p
          WHERE p.module_id = m.id AND p.action = a.action
        )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE rp
      FROM rbac_role_permissions rp
      INNER JOIN rbac_permissions p ON p.id = rp.permission_id
      INNER JOIN modules m ON m.id = p.module_id
      WHERE m.code = '${MODULE_CODE}'
    `);
    await queryRunner.query(`
      DELETE FROM tenant_modules
      WHERE module_id IN (SELECT id FROM (SELECT id FROM modules WHERE code = '${MODULE_CODE}') x)
    `);
    await queryRunner.query(`
      DELETE p
      FROM rbac_permissions p
      INNER JOIN modules m ON m.id = p.module_id
      WHERE m.code = '${MODULE_CODE}'
    `);
    await queryRunner.query(`DELETE FROM modules WHERE code = '${MODULE_CODE}'`);
    await queryRunner.query(`DELETE FROM entity_registry WHERE code = '${ENTITY_CODE}'`);
    await queryRunner.query(`DROP TABLE IF EXISTS notification_deliveries`);
    await queryRunner.query(`DROP TABLE IF EXISTS notification_rules`);
  }
}
