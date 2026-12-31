import { MigrationInterface, QueryRunner } from 'typeorm';

const CODE = 'bulk_emails';
/** Inmobiliaria Divino: única organización que lo estrena. */
const DIVINO_TENANT_ID = '54481b63-5516-458d-9bb3-d4e5cb028864';
const PERMISSIONS: Array<[string, string]> = [
  ['ViewMenu', 'Ver Correos masivos en el menú'],
  ['Read', 'Ver campañas, resultados y bajas'],
  ['Create', 'Crear y editar campañas'],
  ['Send', 'Enviar, programar, pausar y cancelar campañas'],
  ['Configure', 'Cambiar los datos de la empresa, el tope diario y el seguimiento de entregas'],
];

/** Correos masivos con la cuenta de Resend de cada organización. */
export class BulkEmails1799680000000 implements MigrationInterface {
  name = 'BulkEmails1799680000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS email_campaigns (
        id varchar(36) NOT NULL,
        tenant_id varchar(36) NOT NULL,
        name varchar(150) NOT NULL,
        subject varchar(200) NOT NULL DEFAULT '',
        preheader varchar(200) NOT NULL DEFAULT '',
        content json NOT NULL,
        audience json NOT NULL,
        status varchar(12) NOT NULL DEFAULT 'draft',
        scheduled_at datetime NULL,
        started_at datetime NULL,
        finished_at datetime NULL,
        resume_at datetime NULL,
        notice varchar(300) NULL,
        attempts int NOT NULL DEFAULT 0,
        consent_by varchar(36) NULL,
        consent_at datetime NULL,
        created_by varchar(36) NOT NULL,
        created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        KEY idx_email_campaign_tenant (tenant_id, status),
        KEY idx_email_campaign_status (status)
      ) ENGINE=InnoDB`);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS email_campaign_recipients (
        id varchar(36) NOT NULL,
        tenant_id varchar(36) NOT NULL,
        campaign_id varchar(36) NOT NULL,
        position int NOT NULL,
        email varchar(255) NOT NULL,
        first_name varchar(255) NOT NULL DEFAULT '',
        full_name varchar(255) NOT NULL DEFAULT '',
        company varchar(255) NOT NULL DEFAULT '',
        source varchar(10) NOT NULL,
        source_id varchar(36) NULL,
        status varchar(10) NOT NULL DEFAULT 'pending',
        batch_id varchar(36) NULL,
        batch_at datetime NULL,
        provider_id varchar(60) NULL,
        error varchar(300) NULL,
        sent_at datetime NULL,
        delivered_at datetime NULL,
        opened_at datetime NULL,
        clicked_at datetime NULL,
        bounced_at datetime NULL,
        complained_at datetime NULL,
        unsubscribed_at datetime NULL,
        PRIMARY KEY (id),
        UNIQUE KEY uq_email_campaign_recipient (campaign_id, email),
        KEY idx_email_campaign_recipient_status (campaign_id, status, position),
        KEY idx_email_campaign_recipient_sent (tenant_id, sent_at),
        CONSTRAINT fk_email_campaign_recipient FOREIGN KEY (campaign_id) REFERENCES email_campaigns (id) ON DELETE CASCADE
      ) ENGINE=InnoDB`);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS email_suppressions (
        id varchar(36) NOT NULL,
        tenant_id varchar(36) NOT NULL,
        email varchar(255) NOT NULL,
        reason varchar(14) NOT NULL,
        campaign_id varchar(36) NULL,
        created_at datetime NOT NULL,
        PRIMARY KEY (id),
        UNIQUE KEY uq_email_suppression (tenant_id, email)
      ) ENGINE=InnoDB`);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS email_campaign_settings (
        tenant_id varchar(36) NOT NULL,
        company_name varchar(160) NOT NULL DEFAULT '',
        address varchar(300) NOT NULL DEFAULT '',
        color char(7) NOT NULL DEFAULT '#1f2937',
        logo_id varchar(36) NULL,
        daily_limit int NOT NULL DEFAULT 500,
        webhook_id varchar(60) NULL,
        webhook_secret varchar(500) NULL,
        webhook_secret_iv varchar(64) NULL,
        PRIMARY KEY (tenant_id)
      ) ENGINE=InnoDB`);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS email_campaign_images (
        id varchar(36) NOT NULL,
        tenant_id varchar(36) NOT NULL,
        s3_key varchar(500) NOT NULL,
        content_type varchar(40) NOT NULL,
        created_at datetime NOT NULL,
        PRIMARY KEY (id),
        KEY idx_email_campaign_image_tenant (tenant_id)
      ) ENGINE=InnoDB`);

    await queryRunner.query(
      `INSERT INTO modules (id, name, code, parent_module_id, description, category, sort_order, created_at)
       SELECT UUID(), 'Correos masivos', ?, NULL, 'Campañas de correo a clientes, prospectos y listas', 'communication', 41, NOW()
       FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM modules WHERE code = ?)`,
      [CODE, CODE],
    );
    await queryRunner.query(
      `INSERT INTO entity_registry (code, name)
       SELECT ?, 'Correos masivos' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM entity_registry WHERE code = ?)`,
      [CODE, CODE],
    );
    await queryRunner.query(
      `INSERT INTO tenant_modules (id, tenant_id, module_id, is_enabled, created_at)
       SELECT UUID(), t.id, m.id, IF(t.id = ?, 1, 0), NOW()
       FROM rbac_tenants t JOIN modules m ON m.code = ?
       WHERE NOT EXISTS (SELECT 1 FROM tenant_modules tm WHERE tm.tenant_id = t.id AND tm.module_id = m.id)`,
      [DIVINO_TENANT_ID, CODE],
    );
    for (const [action, description] of PERMISSIONS) {
      await queryRunner.query(
        `INSERT INTO rbac_permissions (id, entity_registry_id, module_id, action, description, is_system_permission, created_at, updated_at)
         SELECT UUID(), er.id, m.id, ?, ?, 1, NOW(), NOW()
         FROM entity_registry er JOIN modules m ON m.code = er.code
         WHERE er.code = ?
           AND NOT EXISTS (SELECT 1 FROM rbac_permissions p WHERE p.module_id = m.id AND p.action = ?)`,
        [action, description, CODE, action],
      );
    }
    // Solo administradores: un envío masivo no se deshace. Los demás roles se dan desde Roles y permisos.
    await queryRunner.query(
      `INSERT INTO rbac_role_permissions (id, role_id, permission_id, created_at)
       SELECT UUID(), r.id, p.id, NOW()
       FROM rbac_roles r JOIN modules m ON m.code = ? JOIN rbac_permissions p ON p.module_id = m.id
       WHERE r.tenant_id = ? AND r.is_admin = 1
         AND NOT EXISTS (SELECT 1 FROM rbac_role_permissions x WHERE x.role_id = r.id AND x.permission_id = p.id)`,
      [CODE, DIVINO_TENANT_ID],
    );
    await queryRunner.query(
      'UPDATE users SET permissions_version = COALESCE(permissions_version, 0) + 1 WHERE tenant_id = ?',
      [DIVINO_TENANT_ID],
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE rp FROM rbac_role_permissions rp JOIN rbac_permissions p ON p.id = rp.permission_id
       JOIN modules m ON m.id = p.module_id WHERE m.code = ?`,
      [CODE],
    );
    await queryRunner.query('DELETE p FROM rbac_permissions p JOIN modules m ON m.id = p.module_id WHERE m.code = ?', [CODE]);
    await queryRunner.query('DELETE tm FROM tenant_modules tm JOIN modules m ON m.id = tm.module_id WHERE m.code = ?', [CODE]);
    await queryRunner.query('DELETE FROM modules WHERE code = ?', [CODE]);
    await queryRunner.query('DELETE FROM entity_registry WHERE code = ?', [CODE]);
    for (const table of [
      'email_campaign_recipients',
      'email_campaigns',
      'email_suppressions',
      'email_campaign_settings',
      'email_campaign_images',
    ]) {
      await queryRunner.query(`DROP TABLE IF EXISTS ${table}`);
    }
  }
}
