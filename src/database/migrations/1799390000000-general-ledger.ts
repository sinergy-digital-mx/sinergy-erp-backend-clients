import { MigrationInterface, QueryRunner } from 'typeorm';

const CODE = 'general_ledger';
const VERDULERIA_TENANT_ID = 'a9c67ebf-715f-4cec-9af5-ba233e9f8e05';
const MADERIA_ZONA_NORTE_TENANT_ID = 'afff1757-dbcf-4715-a756-6b22bb2c59d5';
const ENABLED = [VERDULERIA_TENANT_ID, MADERIA_ZONA_NORTE_TENANT_ID];

const PERMISSIONS: Array<[string, string]> = [
  ['ViewMenu', 'Ver Contabilidad en el menú'],
  ['Read', 'Ver pólizas, catálogo y estado de resultados'],
  ['Create', 'Generar, capturar y editar borradores de pólizas'],
  ['Post', 'Contabilizar y cancelar pólizas, cerrar y reabrir meses'],
  ['Configure', 'Cambiar el catálogo de cuentas y las reglas de pólizas'],
];

const OPTIONS = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci';

/**
 * Contabilidad: catálogo de cuentas, pólizas y estado de resultados por razón social.
 * El módulo anterior (`accounting`) pasa a llamarse "Cobranza y pagos"; su código no cambia.
 */
export class GeneralLedger1799390000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS gl_accounts (
        id varchar(36) NOT NULL,
        tenant_id varchar(36) NOT NULL,
        fiscal_configuration_id varchar(36) NOT NULL,
        parent_id varchar(36) NULL,
        code varchar(40) NOT NULL,
        name varchar(160) NOT NULL,
        type varchar(12) NOT NULL,
        nature varchar(6) NOT NULL,
        statement_section varchar(24) NULL,
        sat_code varchar(12) NULL,
        is_postable tinyint(1) NOT NULL DEFAULT 1,
        is_active tinyint(1) NOT NULL DEFAULT 1,
        party_type varchar(10) NULL,
        party_id varchar(36) NULL,
        created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY UQ_gl_account_code (fiscal_configuration_id, code),
        UNIQUE KEY UQ_gl_account_party (parent_id, party_type, party_id),
        CONSTRAINT fk_gl_account_tenant FOREIGN KEY (tenant_id) REFERENCES rbac_tenants (id) ON DELETE CASCADE,
        CONSTRAINT fk_gl_account_fiscal FOREIGN KEY (fiscal_configuration_id) REFERENCES fiscal_configurations (id)
      ) ${OPTIONS}`);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS gl_settings (
        id varchar(36) NOT NULL,
        tenant_id varchar(36) NOT NULL,
        fiscal_configuration_id varchar(36) NOT NULL,
        cost_method varchar(12) NOT NULL DEFAULT 'purchases',
        numbering varchar(6) NOT NULL DEFAULT 'month',
        customer_accounts varchar(12) NOT NULL DEFAULT 'individual',
        vendor_accounts varchar(12) NOT NULL DEFAULT 'individual',
        accounts json NOT NULL,
        rules json NOT NULL,
        updated_by varchar(36) NULL,
        created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY UQ_gl_settings_fiscal (fiscal_configuration_id),
        CONSTRAINT fk_gl_settings_tenant FOREIGN KEY (tenant_id) REFERENCES rbac_tenants (id) ON DELETE CASCADE
      ) ${OPTIONS}`);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS gl_entries (
        id varchar(36) NOT NULL,
        tenant_id varchar(36) NOT NULL,
        fiscal_configuration_id varchar(36) NOT NULL,
        type varchar(8) NOT NULL,
        number int NULL,
        number_scope varchar(7) NULL,
        date date NOT NULL,
        period char(7) NOT NULL,
        concept varchar(200) NOT NULL,
        status varchar(10) NOT NULL DEFAULT 'draft',
        rule_key varchar(24) NULL,
        is_edited tinyint(1) NOT NULL DEFAULT 0,
        total_debit decimal(16,2) NOT NULL DEFAULT 0,
        total_credit decimal(16,2) NOT NULL DEFAULT 0,
        document_count int NOT NULL DEFAULT 0,
        created_by varchar(36) NULL,
        posted_by varchar(36) NULL,
        posted_at datetime NULL,
        cancel_reason varchar(200) NULL,
        created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY UQ_gl_entry_number (fiscal_configuration_id, type, number_scope, number),
        KEY idx_gl_entry_period (fiscal_configuration_id, period, status),
        CONSTRAINT fk_gl_entry_tenant FOREIGN KEY (tenant_id) REFERENCES rbac_tenants (id) ON DELETE CASCADE
      ) ${OPTIONS}`);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS gl_entry_lines (
        id varchar(36) NOT NULL,
        entry_id varchar(36) NOT NULL,
        line_number int NOT NULL,
        account_id varchar(36) NOT NULL,
        reference varchar(60) NULL,
        description varchar(200) NULL,
        debit decimal(16,2) NOT NULL DEFAULT 0,
        credit decimal(16,2) NOT NULL DEFAULT 0,
        billing_branch_id varchar(36) NULL,
        PRIMARY KEY (id),
        KEY idx_gl_line_entry (entry_id, line_number),
        KEY idx_gl_line_account (account_id),
        CONSTRAINT fk_gl_line_entry FOREIGN KEY (entry_id) REFERENCES gl_entries (id) ON DELETE CASCADE,
        CONSTRAINT fk_gl_line_account FOREIGN KEY (account_id) REFERENCES gl_accounts (id)
      ) ${OPTIONS}`);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS gl_entry_documents (
        id varchar(36) NOT NULL,
        entry_id varchar(36) NOT NULL,
        source_type varchar(20) NOT NULL,
        source_id varchar(36) NOT NULL,
        active_key tinyint NULL DEFAULT 1,
        date date NOT NULL,
        folio varchar(60) NULL,
        invoice_folio varchar(60) NULL,
        uuid varchar(40) NULL,
        rfc varchar(20) NULL,
        name varchar(200) NULL,
        total decimal(16,2) NOT NULL DEFAULT 0,
        PRIMARY KEY (id),
        KEY idx_gl_document_entry (entry_id),
        UNIQUE KEY UQ_gl_document_source (source_type, source_id, active_key),
        CONSTRAINT fk_gl_document_entry FOREIGN KEY (entry_id) REFERENCES gl_entries (id) ON DELETE CASCADE
      ) ${OPTIONS}`);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS gl_periods (
        id varchar(36) NOT NULL,
        tenant_id varchar(36) NOT NULL,
        fiscal_configuration_id varchar(36) NOT NULL,
        period char(7) NOT NULL,
        closed_by varchar(36) NULL,
        closed_at datetime NOT NULL,
        PRIMARY KEY (id),
        UNIQUE KEY UQ_gl_period (fiscal_configuration_id, period),
        CONSTRAINT fk_gl_period_tenant FOREIGN KEY (tenant_id) REFERENCES rbac_tenants (id) ON DELETE CASCADE
      ) ${OPTIONS}`);

    await queryRunner.query("UPDATE modules SET name = 'Cobranza y pagos' WHERE code = 'accounting'");
    await queryRunner.query(
      `INSERT INTO modules (id, name, code, parent_module_id, description, category, sort_order, created_at)
       SELECT UUID(), 'Contabilidad', ?, NULL, 'Pólizas, catálogo de cuentas y estado de resultados', 'finance', 4, NOW()
       FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM modules WHERE code = ?)`,
      [CODE, CODE],
    );
    await queryRunner.query(
      `INSERT INTO entity_registry (code, name)
       SELECT ?, 'Contabilidad' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM entity_registry WHERE code = ?)`,
      [CODE, CODE],
    );
    await queryRunner.query(
      `INSERT INTO tenant_modules (id, tenant_id, module_id, is_enabled, created_at)
       SELECT UUID(), t.id, m.id, IF(t.id IN (?, ?), 1, 0), NOW()
       FROM rbac_tenants t JOIN modules m ON m.code = ?
       WHERE NOT EXISTS (SELECT 1 FROM tenant_modules tm WHERE tm.tenant_id = t.id AND tm.module_id = m.id)`,
      [...ENABLED, CODE],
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
    // Dirección, administradores y el rol de Contabilidad. Cobranza y Operaciones no ven la utilidad.
    await queryRunner.query(
      `INSERT INTO rbac_role_permissions (id, role_id, permission_id, created_at)
       SELECT UUID(), roles.role_id, p.id, NOW()
       FROM (
         SELECT DISTINCT rp.role_id
         FROM rbac_role_permissions rp
         JOIN rbac_permissions ap ON ap.id = rp.permission_id AND ap.action = 'Read'
         JOIN modules am ON am.id = ap.module_id AND am.code = 'accounting'
         JOIN rbac_roles r ON r.id = rp.role_id
         WHERE r.tenant_id IN (?, ?) AND (r.is_system_role = 1 OR r.name LIKE 'Contab%')
       ) roles
       JOIN modules m ON m.code = ?
       JOIN rbac_permissions p ON p.module_id = m.id
       WHERE NOT EXISTS (
         SELECT 1 FROM rbac_role_permissions x WHERE x.role_id = roles.role_id AND x.permission_id = p.id
       )`,
      [...ENABLED, CODE],
    );
    await queryRunner.query(
      'UPDATE users SET permissions_version = COALESCE(permissions_version, 0) + 1 WHERE tenant_id IN (?, ?)',
      ENABLED,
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
    await queryRunner.query("UPDATE modules SET name = 'Cobranza / Contabilidad' WHERE code = 'accounting'");
    for (const table of ['gl_periods', 'gl_entry_documents', 'gl_entry_lines', 'gl_entries', 'gl_settings', 'gl_accounts']) {
      await queryRunner.query(`DROP TABLE IF EXISTS ${table}`);
    }
  }
}
