import { MigrationInterface, QueryRunner, Table, TableIndex } from 'typeorm';

const ENTITY_CODE = 'InventoryAdjustment';
const MODULE_CODE = 'inventory_adjustments';
const NEW_LEDGER_TYPES = ['manual_entry', 'reclassification'];

/**
 * Ajustes de inventario (AJI): entrada manual y reclasificación con autorización.
 * - Kardex: tipos `manual_entry` y `reclassification`.
 * - inv_s_batches.unit_cost_mxn: costo de lotes que no vienen de OC.
 * - inv_s_inventory_adjustments / inv_s_inventory_adjustment_lines.
 * - Módulo `inventory_adjustments` (habilitado donde está habilitado Inventario).
 *   rbac_permissions tiene UNIQUE(module_id, action): no pueden colgar del módulo Inventario.
 * - Permisos InventoryAdjustment:Read/Create/Authorize, solo a roles administradores.
 */
export class InventoryAdjustments1799600000000 implements MigrationInterface {
  name = 'InventoryAdjustments1799600000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1) Kardex: nuevos tipos conservando los actuales
    const ledger = await queryRunner.getTable('inv_s_stock_ledger');
    const movement = ledger?.findColumnByName('movement_type');
    const current = (movement?.enum ?? []).map(String);
    const missing = NEW_LEDGER_TYPES.filter((type) => !current.includes(type));
    if (movement && missing.length) {
      const values = [...current, ...missing].map((value) => `'${value}'`).join(', ');
      await queryRunner.query(
        `ALTER TABLE inv_s_stock_ledger MODIFY COLUMN movement_type ENUM(${values}) NOT NULL`,
      );
    }

    // 2) Costo propio del lote (lotes sin OC)
    if (!(await queryRunner.hasColumn('inv_s_batches', 'unit_cost_mxn'))) {
      await queryRunner.query(
        `ALTER TABLE inv_s_batches ADD COLUMN unit_cost_mxn DECIMAL(16,4) NULL`,
      );
    }

    // 3) Encabezado
    if (!(await queryRunner.hasTable('inv_s_inventory_adjustments'))) {
      await queryRunner.createTable(
        new Table({
          name: 'inv_s_inventory_adjustments',
          columns: [
            { name: 'id', type: 'varchar', length: '36', isPrimary: true },
            { name: 'tenant_id', type: 'varchar', length: '36', isNullable: false },
            { name: 'folio', type: 'varchar', length: '20', isNullable: false },
            { name: 'warehouse_id', type: 'varchar', length: '36', isNullable: false },
            {
              name: 'status',
              type: 'enum',
              enum: ['draft', 'submitted', 'posted', 'cancelled'],
              default: "'draft'",
              isNullable: false,
            },
            { name: 'notes', type: 'text', isNullable: true },
            { name: 'created_by', type: 'varchar', length: '36', isNullable: false },
            { name: 'created_at', type: 'timestamp', default: 'CURRENT_TIMESTAMP', isNullable: false },
            {
              name: 'updated_at',
              type: 'timestamp',
              default: 'CURRENT_TIMESTAMP',
              onUpdate: 'CURRENT_TIMESTAMP',
              isNullable: false,
            },
            { name: 'submitted_by', type: 'varchar', length: '36', isNullable: true },
            { name: 'submitted_at', type: 'timestamp', isNullable: true },
            { name: 'authorized_by', type: 'varchar', length: '36', isNullable: true },
            { name: 'authorized_at', type: 'timestamp', isNullable: true },
            { name: 'authorization_notes', type: 'text', isNullable: true },
            { name: 'rejected_by', type: 'varchar', length: '36', isNullable: true },
            { name: 'rejected_at', type: 'timestamp', isNullable: true },
            { name: 'rejection_reason', type: 'text', isNullable: true },
            { name: 'cancelled_by', type: 'varchar', length: '36', isNullable: true },
            { name: 'cancelled_at', type: 'timestamp', isNullable: true },
            { name: 'cancellation_reason', type: 'text', isNullable: true },
          ],
        }),
      );
      await queryRunner.createIndices('inv_s_inventory_adjustments', [
        new TableIndex({ name: 'idx_adj_tenant_status', columnNames: ['tenant_id', 'status'] }),
        new TableIndex({ name: 'uq_adj_folio', columnNames: ['tenant_id', 'folio'], isUnique: true }),
        new TableIndex({ name: 'idx_adj_warehouse', columnNames: ['warehouse_id'] }),
        new TableIndex({ name: 'idx_adj_created_at', columnNames: ['created_at'] }),
      ]);
    }

    // 4) Renglones
    if (!(await queryRunner.hasTable('inv_s_inventory_adjustment_lines'))) {
      await queryRunner.createTable(
        new Table({
          name: 'inv_s_inventory_adjustment_lines',
          columns: [
            { name: 'id', type: 'varchar', length: '36', isPrimary: true },
            { name: 'inventory_adjustment_id', type: 'varchar', length: '36', isNullable: false },
            {
              name: 'line_type',
              type: 'enum',
              enum: ['reclassification', 'manual_entry'],
              isNullable: false,
            },
            {
              name: 'reason',
              type: 'enum',
              enum: ['capture_error', 'count_surplus', 'undocumented_return', 'other'],
              isNullable: false,
            },
            { name: 'notes', type: 'varchar', length: '500', isNullable: true },
            { name: 'source_batch_id', type: 'varchar', length: '36', isNullable: true },
            { name: 'source_quantity', type: 'decimal', precision: 12, scale: 3, isNullable: true },
            { name: 'product_id', type: 'varchar', length: '36', isNullable: false },
            { name: 'uom_id', type: 'varchar', length: '36', isNullable: false },
            { name: 'quantity', type: 'decimal', precision: 12, scale: 3, isNullable: false },
            { name: 'unit_cost_mxn', type: 'decimal', precision: 16, scale: 4, isNullable: true },
            { name: 'evidence_photo', type: 'varchar', length: '500', isNullable: true },
            { name: 'created_batch_id', type: 'varchar', length: '36', isNullable: true },
            {
              name: 'source_quantity_before_post',
              type: 'decimal',
              precision: 12,
              scale: 3,
              isNullable: true,
            },
            {
              name: 'source_quantity_after_post',
              type: 'decimal',
              precision: 12,
              scale: 3,
              isNullable: true,
            },
            { name: 'created_at', type: 'timestamp', default: 'CURRENT_TIMESTAMP', isNullable: false },
            {
              name: 'updated_at',
              type: 'timestamp',
              default: 'CURRENT_TIMESTAMP',
              onUpdate: 'CURRENT_TIMESTAMP',
              isNullable: false,
            },
          ],
          foreignKeys: [
            {
              columnNames: ['inventory_adjustment_id'],
              referencedTableName: 'inv_s_inventory_adjustments',
              referencedColumnNames: ['id'],
              onDelete: 'CASCADE',
            },
          ],
        }),
      );
      await queryRunner.createIndices('inv_s_inventory_adjustment_lines', [
        new TableIndex({ name: 'idx_adj_line_adjustment', columnNames: ['inventory_adjustment_id'] }),
        new TableIndex({ name: 'idx_adj_line_source_batch', columnNames: ['source_batch_id'] }),
        new TableIndex({ name: 'idx_adj_line_created_batch', columnNames: ['created_batch_id'] }),
      ]);
    }

    // 5) Módulo propio, entidad y permisos
    await queryRunner.query(`
      INSERT INTO modules (id, name, code, description, category, sort_order, created_at)
      SELECT UUID(), 'Ajustes de inventario', '${MODULE_CODE}',
        'Entradas manuales y reclasificaciones de existencia con autorización', 'inventory', 31, NOW()
      WHERE NOT EXISTS (SELECT 1 FROM modules WHERE code = '${MODULE_CODE}');
    `);
    await queryRunner.query(`
      INSERT INTO tenant_modules (id, tenant_id, module_id, is_enabled, created_at)
      SELECT UUID(), t.id, m.id,
        COALESCE((
          SELECT MAX(tm.is_enabled) FROM tenant_modules tm
          JOIN modules inv ON inv.id = tm.module_id AND inv.code = 'inventory'
          WHERE tm.tenant_id = t.id
        ), 0),
        NOW()
      FROM rbac_tenants t
      JOIN modules m ON m.code = '${MODULE_CODE}'
      WHERE NOT EXISTS (
        SELECT 1 FROM tenant_modules tm WHERE tm.tenant_id = t.id AND tm.module_id = m.id
      );
    `);
    await queryRunner.query(`
      INSERT INTO entity_registry (code, name)
      SELECT '${ENTITY_CODE}', 'Ajustes de inventario'
      WHERE NOT EXISTS (SELECT 1 FROM entity_registry WHERE code = '${ENTITY_CODE}');
    `);
    await queryRunner.query(`
      INSERT INTO rbac_permissions (
        id, entity_registry_id, module_id, action, description,
        is_system_permission, created_at, updated_at
      )
      SELECT UUID(), er.id,
        (SELECT id FROM modules WHERE code = '${MODULE_CODE}' LIMIT 1),
        a.action, a.description, 1, NOW(), NOW()
      FROM entity_registry er
      JOIN (
        SELECT 'Read' AS action, 'Ver ajustes de inventario (entradas manuales y reclasificaciones)' AS description
        UNION ALL SELECT 'Create', 'Capturar y enviar ajustes de inventario'
        UNION ALL SELECT 'Authorize', 'Autorizar o rechazar ajustes de inventario (mueve existencia)'
      ) a
      WHERE er.code = '${ENTITY_CODE}'
        AND NOT EXISTS (
          SELECT 1 FROM rbac_permissions p
          WHERE p.entity_registry_id = er.id AND p.action = a.action
        );
    `);

    // 6) Solo roles administradores reciben los permisos
    await queryRunner.query(`
      INSERT INTO rbac_role_permissions (id, role_id, permission_id, created_at)
      SELECT UUID(), pairs.role_id, pairs.permission_id, NOW()
      FROM (
        SELECT DISTINCT r.id AS role_id, p.id AS permission_id
        FROM rbac_roles r
        JOIN entity_registry er ON er.code = '${ENTITY_CODE}'
        JOIN rbac_permissions p ON p.entity_registry_id = er.id
        WHERE r.is_admin = 1
      ) pairs
      WHERE NOT EXISTS (
        SELECT 1 FROM rbac_role_permissions rp
        WHERE rp.role_id = pairs.role_id AND rp.permission_id = pairs.permission_id
      )
    `);

    await queryRunner.query(`
      UPDATE users u
      SET u.permissions_version = COALESCE(u.permissions_version, 0) + 1
      WHERE EXISTS (
        SELECT 1 FROM rbac_user_roles ur
        JOIN rbac_roles r ON r.id = ur.role_id
        WHERE ur.user_id = u.id AND r.is_admin = 1
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE rp FROM rbac_role_permissions rp
      INNER JOIN rbac_permissions p ON p.id = rp.permission_id
      INNER JOIN entity_registry er ON er.id = p.entity_registry_id
      WHERE er.code = '${ENTITY_CODE}';
    `);
    await queryRunner.query(`
      DELETE p FROM rbac_permissions p
      INNER JOIN entity_registry er ON er.id = p.entity_registry_id
      WHERE er.code = '${ENTITY_CODE}';
    `);
    await queryRunner.query(`DELETE FROM entity_registry WHERE code = '${ENTITY_CODE}';`);
    await queryRunner.query(`
      DELETE tm FROM tenant_modules tm
      INNER JOIN modules m ON m.id = tm.module_id
      WHERE m.code = '${MODULE_CODE}';
    `);
    await queryRunner.query(`DELETE FROM modules WHERE code = '${MODULE_CODE}';`);

    if (await queryRunner.hasTable('inv_s_inventory_adjustment_lines')) {
      await queryRunner.dropTable('inv_s_inventory_adjustment_lines');
    }
    if (await queryRunner.hasTable('inv_s_inventory_adjustments')) {
      await queryRunner.dropTable('inv_s_inventory_adjustments');
    }
    // inv_s_batches.unit_cost_mxn y los tipos del kardex se dejan: quitarlos fallaría si ya hay datos.
  }
}
