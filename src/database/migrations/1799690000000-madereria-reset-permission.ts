import { MigrationInterface, QueryRunner } from 'typeorm';

const MADERERIA_ORGANIZATION_ID = 'afff1757-dbcf-4715-a756-6b22bb2c59d5';
const ENTITY_CODE = 'madereria_inventory_import';

/** Dirección puede borrar los datos de prueba desde Importación de inventario. El permiso ya existía sin asignar. */
export class MadereriaResetPermission1799690000000 implements MigrationInterface {
  name = 'MadereriaResetPermission1799690000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `INSERT INTO rbac_role_permissions (id, role_id, permission_id, created_at)
       SELECT UUID(), r.id, p.id, NOW()
         FROM rbac_roles r
         JOIN entity_registry e ON e.code = ?
         JOIN rbac_permissions p ON p.entity_registry_id = e.id AND p.action = 'Delete'
        WHERE r.tenant_id = ? AND r.name = 'Direccion'
          AND NOT EXISTS (SELECT 1 FROM rbac_role_permissions x WHERE x.role_id = r.id AND x.permission_id = p.id)`,
      [ENTITY_CODE, MADERERIA_ORGANIZATION_ID],
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE rp FROM rbac_role_permissions rp
         JOIN rbac_roles r ON r.id = rp.role_id AND r.tenant_id = ? AND r.name = 'Direccion'
         JOIN rbac_permissions p ON p.id = rp.permission_id AND p.action = 'Delete'
         JOIN entity_registry e ON e.id = p.entity_registry_id AND e.code = ?`,
      [MADERERIA_ORGANIZATION_ID, ENTITY_CODE],
    );
  }
}
