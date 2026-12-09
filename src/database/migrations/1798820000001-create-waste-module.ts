import { MigrationInterface, QueryRunner, Table, TableIndex } from 'typeorm';

const VERDULERIA_TENANT_ID = 'a9c67ebf-715f-4cec-9af5-ba233e9f8e05';
const MODULE_CODE = 'waste';

/**
 * Mermas y recepciones de OC:
 * - Kardex: tipo de movimiento `waste` (salida por merma).
 * - inv_s_waste_records: registro de merma con costo y seguimiento con proveedor.
 * - inv_s_purchase_order_receptions: bitácora de cada recepción (completa/parcial, faltante, merma).
 * - Módulo `waste` con permisos waste:ViewMenu/Read/Create/Update; encendido solo en Verdulería.
 */
export class CreateWasteModule1798820000001 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1) Kardex: agrega 'waste' al enum conservando los valores actuales
    const ledger = await queryRunner.getTable('inv_s_stock_ledger');
    const movement = ledger?.findColumnByName('movement_type');
    const current = (movement?.enum ?? []).map(String);
    if (movement && !current.includes('waste')) {
      const values = [...current, 'waste'].map((value) => `'${value}'`).join(', ');
      await queryRunner.query(`
        ALTER TABLE inv_s_stock_ledger
        MODIFY COLUMN movement_type ENUM(${values}) NOT NULL
      `);
    }

    // 2) Registros de merma
    if (!(await queryRunner.hasTable('inv_s_waste_records'))) {
      await queryRunner.createTable(
        new Table({
          name: 'inv_s_waste_records',
          columns: [
            { name: 'id', type: 'varchar', length: '36', isPrimary: true },
            { name: 'tenant_id', type: 'varchar', length: '36', isNullable: false },
            { name: 'number', type: 'int', isNullable: false },
            { name: 'folio', type: 'varchar', length: '20', isNullable: false },
            {
              name: 'source',
              type: 'enum',
              enum: ['purchase_receipt', 'inventory', 'return'],
              isNullable: false,
            },
            { name: 'product_id', type: 'varchar', length: '36', isNullable: false },
            { name: 'inventory_batch_id', type: 'varchar', length: '36', isNullable: true },
            { name: 'warehouse_id', type: 'varchar', length: '36', isNullable: false },
            { name: 'quantity', type: 'decimal', precision: 12, scale: 3, isNullable: false },
            { name: 'uom_id', type: 'varchar', length: '36', isNullable: false },
            { name: 'unit_cost', type: 'decimal', precision: 16, scale: 4, isNullable: true },
            { name: 'total_cost', type: 'decimal', precision: 16, scale: 2, isNullable: true },
            {
              name: 'reason',
              type: 'enum',
              enum: ['quality', 'expiration', 'damage', 'return', 'other'],
              isNullable: false,
            },
            { name: 'notes', type: 'text', isNullable: true },
            { name: 'evidence_url', type: 'varchar', length: '500', isNullable: true },
            { name: 'purchase_order_id', type: 'varchar', length: '36', isNullable: true },
            { name: 'purchase_order_detail_id', type: 'varchar', length: '36', isNullable: true },
            { name: 'purchase_order_reception_id', type: 'varchar', length: '36', isNullable: true },
            { name: 'vendor_id', type: 'varchar', length: '36', isNullable: true },
            {
              name: 'resolution_status',
              type: 'enum',
              enum: ['pending', 'replaced', 'credit_note', 'absorbed'],
              isNullable: true,
            },
            { name: 'resolution_date', type: 'date', isNullable: true },
            { name: 'resolution_notes', type: 'text', isNullable: true },
            { name: 'resolved_by', type: 'varchar', length: '36', isNullable: true },
            { name: 'occurred_at', type: 'timestamp', isNullable: false },
            { name: 'created_by', type: 'varchar', length: '36', isNullable: true },
            { name: 'created_at', type: 'timestamp', default: 'CURRENT_TIMESTAMP', isNullable: false },
            {
              name: 'updated_at',
              type: 'timestamp',
              default: 'CURRENT_TIMESTAMP',
              onUpdate: 'CURRENT_TIMESTAMP',
              isNullable: false,
            },
          ],
        }),
      );
      await queryRunner.createIndices('inv_s_waste_records', [
        new TableIndex({ name: 'idx_waste_tenant_date', columnNames: ['tenant_id', 'occurred_at'] }),
        new TableIndex({ name: 'idx_waste_product', columnNames: ['tenant_id', 'product_id'] }),
        new TableIndex({ name: 'idx_waste_batch', columnNames: ['tenant_id', 'inventory_batch_id'] }),
        new TableIndex({
          name: 'idx_waste_purchase_order',
          columnNames: ['tenant_id', 'purchase_order_id'],
        }),
        new TableIndex({
          name: 'uq_waste_number',
          columnNames: ['tenant_id', 'number'],
          isUnique: true,
        }),
      ]);
    }

    // 3) Bitácora de recepciones de OC
    if (!(await queryRunner.hasTable('inv_s_purchase_order_receptions'))) {
      await queryRunner.createTable(
        new Table({
          name: 'inv_s_purchase_order_receptions',
          columns: [
            { name: 'id', type: 'varchar', length: '36', isPrimary: true },
            { name: 'tenant_id', type: 'varchar', length: '36', isNullable: false },
            { name: 'purchase_order_id', type: 'varchar', length: '36', isNullable: false },
            { name: 'reception_number', type: 'int', isNullable: false },
            { name: 'reception_type', type: 'varchar', length: '20', isNullable: false },
            { name: 'shortage_reason', type: 'text', isNullable: true },
            { name: 'notes', type: 'text', isNullable: true },
            { name: 'total_received', type: 'decimal', precision: 14, scale: 3, default: 0 },
            { name: 'total_rejected', type: 'decimal', precision: 14, scale: 3, default: 0 },
            { name: 'total_shortage', type: 'decimal', precision: 14, scale: 3, default: 0 },
            { name: 'lines', type: 'json', isNullable: false },
            { name: 'created_by', type: 'varchar', length: '36', isNullable: true },
            { name: 'created_at', type: 'timestamp', default: 'CURRENT_TIMESTAMP', isNullable: false },
          ],
        }),
      );
      await queryRunner.createIndex(
        'inv_s_purchase_order_receptions',
        new TableIndex({
          name: 'idx_po_reception_order',
          columnNames: ['tenant_id', 'purchase_order_id'],
        }),
      );
    }

    // 4) Módulo, entidad y permisos
    await queryRunner.query(`
      INSERT INTO modules (id, name, code, description, category, sort_order, created_at)
      SELECT UUID(), 'Mermas', '${MODULE_CODE}',
        'Merma de recepción e inventario, costo y seguimiento con proveedor', 'inventory', 30, NOW()
      WHERE NOT EXISTS (SELECT 1 FROM modules WHERE code = '${MODULE_CODE}');
    `);
    await queryRunner.query(`
      INSERT INTO entity_registry (code, name)
      SELECT 'Waste', 'Mermas'
      WHERE NOT EXISTS (SELECT 1 FROM entity_registry WHERE code = 'Waste');
    `);
    await queryRunner.query(`
      INSERT INTO rbac_permissions (
        id, entity_registry_id, module_id, action, description,
        is_system_permission, created_at, updated_at
      )
      SELECT UUID(), er.id, m.id, a.action, a.description, 1, NOW(), NOW()
      FROM entity_registry er
      JOIN modules m ON m.code = '${MODULE_CODE}'
      JOIN (
        SELECT 'ViewMenu' AS action, 'Ver Mermas en el menú' AS description
        UNION ALL SELECT 'Read', 'Consultar mermas y reporte'
        UNION ALL SELECT 'Create', 'Registrar mermas de inventario'
        UNION ALL SELECT 'Update', 'Actualizar el seguimiento con el proveedor'
      ) a
      WHERE er.code = 'Waste'
        AND NOT EXISTS (
          SELECT 1 FROM rbac_permissions p
          WHERE p.module_id = m.id AND p.action = a.action
        );
    `);

    // 5) Apagado para todas las organizaciones; encendido en Verdulería
    await queryRunner.query(`
      INSERT INTO tenant_modules (id, tenant_id, module_id, is_enabled, created_at)
      SELECT UUID(), t.id, m.id, IF(t.id = '${VERDULERIA_TENANT_ID}', 1, 0), NOW()
      FROM rbac_tenants t
      JOIN modules m ON m.code = '${MODULE_CODE}'
      WHERE NOT EXISTS (
        SELECT 1 FROM tenant_modules tm
        WHERE tm.tenant_id = t.id AND tm.module_id = m.id
      );
    `);
    await queryRunner.query(`
      UPDATE tenant_modules tm
      JOIN modules m ON m.id = tm.module_id
      SET tm.is_enabled = 1
      WHERE tm.tenant_id = '${VERDULERIA_TENANT_ID}' AND m.code = '${MODULE_CODE}'
    `);

    // 6) Rol Admin recibe todos los permisos del módulo
    await queryRunner.query(`
      INSERT INTO rbac_role_permissions (id, role_id, permission_id, created_at)
      SELECT UUID(), pairs.role_id, pairs.permission_id, NOW()
      FROM (
        SELECT DISTINCT r.id AS role_id, p.id AS permission_id
        FROM rbac_roles r
        JOIN rbac_permissions p ON p.module_id = (
          SELECT id FROM modules WHERE code = '${MODULE_CODE}' LIMIT 1
        )
        WHERE r.name = 'Admin' OR r.is_admin = 1
      ) pairs
      WHERE NOT EXISTS (
        SELECT 1 FROM rbac_role_permissions rp
        WHERE rp.role_id = pairs.role_id AND rp.permission_id = pairs.permission_id
      )
    `);

    await queryRunner.query(`
      UPDATE users
      SET permissions_version = COALESCE(permissions_version, 0) + 1
      WHERE tenant_id = '${VERDULERIA_TENANT_ID}'
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE rp FROM rbac_role_permissions rp
      INNER JOIN rbac_permissions p ON p.id = rp.permission_id
      INNER JOIN modules m ON m.id = p.module_id
      WHERE m.code = '${MODULE_CODE}';
    `);
    await queryRunner.query(`
      DELETE FROM tenant_modules
      WHERE module_id = (SELECT id FROM (SELECT id FROM modules WHERE code = '${MODULE_CODE}' LIMIT 1) x);
    `);
    await queryRunner.query(`
      DELETE p FROM rbac_permissions p
      INNER JOIN modules m ON m.id = p.module_id
      WHERE m.code = '${MODULE_CODE}';
    `);
    await queryRunner.query(`DELETE FROM modules WHERE code = '${MODULE_CODE}';`);
    await queryRunner.query(`DELETE FROM entity_registry WHERE code = 'Waste';`);

    if (await queryRunner.hasTable('inv_s_purchase_order_receptions')) {
      await queryRunner.dropTable('inv_s_purchase_order_receptions');
    }
    if (await queryRunner.hasTable('inv_s_waste_records')) {
      await queryRunner.dropTable('inv_s_waste_records');
    }
    // El valor 'waste' del enum del kardex se deja: quitarlo fallaría si ya hay movimientos.
  }
}
