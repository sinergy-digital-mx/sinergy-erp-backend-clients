import { MigrationInterface, QueryRunner } from 'typeorm';

const VERDULERIA_TENANT_ID = 'a9c67ebf-715f-4cec-9af5-ba233e9f8e05';

/**
 * Submódulos: un módulo puede ser hijo de otro (modules.parent_module_id).
 * Un submódulo se prende/apaga por organización igual que un módulo (tenant_modules), pero por
 * defecto NO tiene permisos propios: quién lo usa lo deciden los permisos del módulo padre.
 * Sobre pedido (special_orders) pasa a ser hijo de Productos y se le quitan sus 2 permisos.
 */
export class SubmodulesParentAndSpecialOrders1798910000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!(await queryRunner.hasColumn('modules', 'parent_module_id'))) {
      await queryRunner.query(`
        ALTER TABLE modules
        ADD COLUMN parent_module_id VARCHAR(36) NULL AFTER code,
        ADD INDEX idx_modules_parent (parent_module_id)
      `);
    }

    await queryRunner.query(`
      UPDATE modules child
      JOIN modules parent ON parent.code = 'products'
      SET child.parent_module_id = parent.id,
          child.description = 'Productos que se compran cuando el cliente los pide: casilla, etiqueta, aviso a Compras y lista'
      WHERE child.code = 'special_orders'
    `);

    // Sin permisos propios: se usa products:Update para marcar y la visibilidad la da el submódulo.
    await queryRunner.query(`
      DELETE rp FROM rbac_role_permissions rp
      JOIN rbac_permissions p ON p.id = rp.permission_id
      JOIN modules m ON m.id = p.module_id
      WHERE m.code = 'special_orders'
    `);
    await queryRunner.query(`
      DELETE p FROM rbac_permissions p
      JOIN modules m ON m.id = p.module_id
      WHERE m.code = 'special_orders'
    `);
    await queryRunner.query(`
      DELETE er FROM entity_registry er
      WHERE er.code = 'SpecialOrder'
        AND NOT EXISTS (SELECT 1 FROM rbac_permissions p WHERE p.entity_registry_id = er.id)
    `);

    await queryRunner.query(`
      UPDATE users SET permissions_version = COALESCE(permissions_version, 0) + 1
      WHERE tenant_id = '${VERDULERIA_TENANT_ID}'
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (await queryRunner.hasColumn('modules', 'parent_module_id')) {
      await queryRunner.query(`ALTER TABLE modules DROP INDEX idx_modules_parent, DROP COLUMN parent_module_id`);
    }
  }
}
