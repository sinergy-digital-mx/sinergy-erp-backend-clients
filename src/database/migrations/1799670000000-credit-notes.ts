import { MigrationInterface, QueryRunner } from 'typeorm';

const APPROVE = 'ApproveCreditNotes';
/** Secciones de Cobranza y pagos: antes un solo permiso abría todo. */
const SECTIONS: Array<[string, string]> = [
  ['ViewCollections', 'Ver la sección Cobranza: por cobrar, pagos, remisiones y notas de crédito'],
  ['ViewCashier', 'Ver la sección Caja: corte, ventas cobradas y factura a público en general'],
  ['ViewPayables', 'Ver la sección Proveedores: cuentas por pagar'],
];

/** Notas de crédito con solicitud y autorización, y permisos por sección de Cobranza y pagos. */
export class CreditNotes1799670000000 implements MigrationInterface {
  name = 'CreditNotes1799670000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS credit_note_requests (
        id varchar(36) NOT NULL,
        tenant_id varchar(36) NOT NULL,
        customer_id int NOT NULL,
        invoice_id varchar(36) NOT NULL,
        sales_order_id varchar(36) NOT NULL,
        origin varchar(12) NOT NULL,
        reason_code varchar(20) NOT NULL,
        notes varchar(500) NULL,
        status varchar(12) NOT NULL,
        amount decimal(14,2) NOT NULL,
        currency varchar(3) NOT NULL DEFAULT 'MXN',
        \`lines\` json NOT NULL,
        credit_note_id varchar(36) NULL,
        requested_by varchar(36) NOT NULL,
        approved_by varchar(36) NULL,
        approved_at datetime NULL,
        resolution_note varchar(500) NULL,
        stamped_by varchar(36) NULL,
        stamped_at datetime NULL,
        created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        KEY idx_credit_note_request_status (tenant_id, status),
        KEY idx_credit_note_request_invoice (invoice_id),
        KEY idx_credit_note_request_note (credit_note_id)
      ) ENGINE=InnoDB`);
    if (!(await queryRunner.hasColumn('sales_order_delivery_drops', 'credit_note_request_id'))) {
      await queryRunner.query(
        `ALTER TABLE sales_order_delivery_drops
           ADD COLUMN credit_note_request_id varchar(36) NULL,
           ADD KEY idx_delivery_drop_credit_note (tenant_id, status)`,
      );
    }
    for (const [action, description] of [...SECTIONS, [APPROVE, 'Autorizar notas de crédito por reclamo']]) {
      await queryRunner.query(
        `INSERT INTO rbac_permissions
           (id, entity_registry_id, module_id, action, description, is_system_permission, created_at, updated_at)
         SELECT UUID(), base.entity_registry_id, base.module_id, ?, ?, 1, NOW(), NOW()
         FROM rbac_permissions base
         INNER JOIN modules m ON m.id = base.module_id AND m.code = 'accounting'
         WHERE base.action = 'Read'
           AND NOT EXISTS (
             SELECT 1 FROM (SELECT module_id, action FROM rbac_permissions) p
             WHERE p.module_id = base.module_id AND p.action = ?
           )`,
        [action, description, action],
      );
    }
    // Quien ya veía Cobranza y pagos conserva las tres secciones; autorizar es de Dirección y administradores.
    await this.grant(queryRunner, SECTIONS.map(([action]) => action), '');
    await this.grant(queryRunner, [APPROVE], `AND (r.is_admin = 1 OR LOWER(r.name) IN ('dirección', 'direccion'))`);
    await queryRunner.query(
      `UPDATE users u
         INNER JOIN rbac_user_roles ur ON ur.user_id = u.id
         INNER JOIN rbac_role_permissions rp ON rp.role_id = ur.role_id
         INNER JOIN rbac_permissions p ON p.id = rp.permission_id AND p.action = 'ViewCollections'
         SET u.permissions_version = COALESCE(u.permissions_version, 0) + 1`,
    );
  }

  private async grant(queryRunner: QueryRunner, actions: string[], where: string): Promise<void> {
    await queryRunner.query(
      `INSERT INTO rbac_role_permissions (id, role_id, permission_id)
       SELECT UUID(), rp.role_id, target.id
       FROM rbac_role_permissions rp
       INNER JOIN rbac_roles r ON r.id = rp.role_id
       INNER JOIN rbac_permissions base ON base.id = rp.permission_id AND base.action = 'Read'
       INNER JOIN modules m ON m.id = base.module_id AND m.code = 'accounting'
       INNER JOIN rbac_permissions target ON target.module_id = base.module_id AND target.action IN (?)
       LEFT JOIN (SELECT role_id, permission_id FROM rbac_role_permissions) existing
         ON existing.role_id = rp.role_id AND existing.permission_id = target.id
       WHERE existing.role_id IS NULL ${where}`,
      [actions],
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const actions = [...SECTIONS.map(([action]) => action), APPROVE];
    await queryRunner.query(
      `DELETE rp FROM rbac_role_permissions rp
       INNER JOIN rbac_permissions p ON p.id = rp.permission_id
       INNER JOIN modules m ON m.id = p.module_id
       WHERE m.code = 'accounting' AND p.action IN (?)`,
      [actions],
    );
    await queryRunner.query(
      `DELETE p FROM rbac_permissions p INNER JOIN modules m ON m.id = p.module_id
       WHERE m.code = 'accounting' AND p.action IN (?)`,
      [actions],
    );
    if (await queryRunner.hasColumn('sales_order_delivery_drops', 'credit_note_request_id')) {
      await queryRunner.query(
        'ALTER TABLE sales_order_delivery_drops DROP KEY idx_delivery_drop_credit_note, DROP COLUMN credit_note_request_id',
      );
    }
    await queryRunner.query('DROP TABLE IF EXISTS credit_note_requests');
  }
}
