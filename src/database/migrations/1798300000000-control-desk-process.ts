import { MigrationInterface, QueryRunner } from 'typeorm';

const VERDULERIA_TENANT_ID = 'a9c67ebf-715f-4cec-9af5-ba233e9f8e05';

/**
 * Proceso de Mesa de Control (Verdulería):
 * - Almacén frío/seco como dato (`warehouses.storage_kind`).
 * - Posiciones de armado o de resguardo (`control_desk_positions.kind`).
 * - Inicio de armado por orden (`control_desk_jobs.assembly_started_*`).
 * - Envíos planeados en el planificador (`planner_shipments` + `planner_placements.planner_shipment_id`).
 * - Configuración por organización (`control_desk_settings`). Apagada en todas; prendida en Verdulería.
 */
export class ControlDeskProcess1798300000000 implements MigrationInterface {
  name = 'ControlDeskProcess1798300000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!(await queryRunner.hasColumn('warehouses', 'storage_kind'))) {
      await queryRunner.query(
        `ALTER TABLE warehouses ADD COLUMN storage_kind varchar(10) NULL`,
      );
    }
    if (!(await queryRunner.hasColumn('control_desk_positions', 'kind'))) {
      await queryRunner.query(
        `ALTER TABLE control_desk_positions ADD COLUMN kind varchar(16) NOT NULL DEFAULT 'assembly'`,
      );
    }
    if (!(await queryRunner.hasColumn('control_desk_jobs', 'assembly_started_at'))) {
      await queryRunner.query(`
        ALTER TABLE control_desk_jobs
          ADD COLUMN assembly_started_at timestamp NULL,
          ADD COLUMN assembly_started_by varchar(36) NULL,
          ADD COLUMN stored_at timestamp NULL
      `);
    }

    if (!(await queryRunner.getTable('planner_shipments'))) {
      await queryRunner.query(`
        CREATE TABLE planner_shipments (
          id char(36) NOT NULL,
          tenant_id varchar(36) NOT NULL,
          billing_branch_id varchar(36) NULL,
          planned_date date NOT NULL,
          name varchar(80) NULL,
          truck_id varchar(36) NULL,
          driver_id varchar(36) NULL,
          shipping_id varchar(36) NULL,
          sort_order int NOT NULL DEFAULT 0,
          created_by varchar(36) NULL,
          created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          PRIMARY KEY (id),
          KEY idx_planner_shipments_day (tenant_id, planned_date, sort_order),
          KEY idx_planner_shipments_shipping (shipping_id),
          CONSTRAINT fk_planner_shipments_tenant FOREIGN KEY (tenant_id) REFERENCES rbac_tenants (id) ON DELETE CASCADE
        )
      `);
    }
    if (!(await queryRunner.hasColumn('planner_placements', 'planner_shipment_id'))) {
      await queryRunner.query(`
        ALTER TABLE planner_placements
          ADD COLUMN planner_shipment_id char(36) NULL,
          ADD KEY idx_planner_placements_shipment (planner_shipment_id),
          ADD CONSTRAINT fk_planner_placements_shipment FOREIGN KEY (planner_shipment_id)
            REFERENCES planner_shipments (id) ON DELETE SET NULL
      `);
    }

    if (!(await queryRunner.getTable('control_desk_settings'))) {
      await queryRunner.query(`
        CREATE TABLE control_desk_settings (
          id char(36) NOT NULL,
          tenant_id varchar(36) NOT NULL,
          fields json NOT NULL,
          created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          PRIMARY KEY (id),
          UNIQUE KEY uq_control_desk_settings_tenant (tenant_id),
          CONSTRAINT fk_control_desk_settings_tenant FOREIGN KEY (tenant_id) REFERENCES rbac_tenants (id) ON DELETE CASCADE
        )
      `);
    }

    // Verdulería: todo el proceso prendido.
    await queryRunner.query(
      `
      INSERT INTO control_desk_settings (id, tenant_id, fields, created_at, updated_at)
      SELECT UUID(), t.id, ?, NOW(), NOW()
      FROM rbac_tenants t
      WHERE t.id = ?
        AND NOT EXISTS (SELECT 1 FROM control_desk_settings s WHERE s.tenant_id = t.id)
      `,
      [
        JSON.stringify({
          planner_shipments: true,
          confirm_assembly_start: true,
          storage_positions: true,
          realtime: true,
        }),
        VERDULERIA_TENANT_ID,
      ],
    );

    // Verdulería: frío/seco por nombre de almacén (después se edita en Configurar).
    await queryRunner.query(
      `
      UPDATE warehouses
      SET storage_kind = CASE
        WHEN LOWER(CONCAT(COALESCE(name, ''), ' ', COALESCE(code, ''))) REGEXP 'fr[ií]o|refri|congel|cold' THEN 'cold'
        ELSE 'dry'
      END
      WHERE tenant_id = ? AND storage_kind IS NULL
      `,
      [VERDULERIA_TENANT_ID],
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (await queryRunner.hasColumn('planner_placements', 'planner_shipment_id')) {
      await queryRunner.query(
        `ALTER TABLE planner_placements DROP FOREIGN KEY fk_planner_placements_shipment`,
      );
      await queryRunner.query(
        `ALTER TABLE planner_placements DROP COLUMN planner_shipment_id`,
      );
    }
    await queryRunner.query(`DROP TABLE IF EXISTS planner_shipments`);
    await queryRunner.query(`DROP TABLE IF EXISTS control_desk_settings`);
    if (await queryRunner.hasColumn('control_desk_jobs', 'assembly_started_at')) {
      await queryRunner.query(`
        ALTER TABLE control_desk_jobs
          DROP COLUMN assembly_started_at,
          DROP COLUMN assembly_started_by,
          DROP COLUMN stored_at
      `);
    }
    if (await queryRunner.hasColumn('control_desk_positions', 'kind')) {
      await queryRunner.query(`ALTER TABLE control_desk_positions DROP COLUMN kind`);
    }
    if (await queryRunner.hasColumn('warehouses', 'storage_kind')) {
      await queryRunner.query(`ALTER TABLE warehouses DROP COLUMN storage_kind`);
    }
  }
}
