import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * La OC ya no elige almacén: guarda su propia sucursal y el almacén se escoge por artículo
 * en la recepción (un producto va al seco y otro al frío).
 * - `billing_branch_id` en la OC, llenado con la sucursal del almacén de las OC existentes.
 * - `warehouse_id` pasa a opcional (las OC viejas lo conservan).
 */
export class PurchaseOrderBranchOptionalWarehouse1799050000000 implements MigrationInterface {
  private async column(queryRunner: QueryRunner, name: string) {
    const rows: Array<{ COLUMN_TYPE: string; IS_NULLABLE: string }> = await queryRunner.query(
      `SELECT COLUMN_TYPE, IS_NULLABLE FROM information_schema.columns
        WHERE table_schema = DATABASE() AND table_name = 'inv_s_purchase_order_batch' AND column_name = ?`,
      [name],
    );
    return rows[0] ?? null;
  }

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!(await this.column(queryRunner, 'billing_branch_id'))) {
      await queryRunner.query(
        `ALTER TABLE inv_s_purchase_order_batch
           ADD COLUMN billing_branch_id varchar(36) NULL AFTER fiscal_configuration_id,
           ADD INDEX idx_po_billing_branch (billing_branch_id)`,
      );
    }
    await queryRunner.query(
      `UPDATE inv_s_purchase_order_batch po
         JOIN warehouses w ON w.id = po.warehouse_id
          SET po.billing_branch_id = w.billing_branch_id
        WHERE po.billing_branch_id IS NULL`,
    );

    const warehouse = await this.column(queryRunner, 'warehouse_id');
    if (warehouse && warehouse.IS_NULLABLE === 'NO') {
      await queryRunner.query(
        `ALTER TABLE inv_s_purchase_order_batch MODIFY COLUMN warehouse_id ${warehouse.COLUMN_TYPE} NULL`,
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (await this.column(queryRunner, 'billing_branch_id')) {
      await queryRunner.query(`ALTER TABLE inv_s_purchase_order_batch DROP INDEX idx_po_billing_branch`);
      await queryRunner.query(`ALTER TABLE inv_s_purchase_order_batch DROP COLUMN billing_branch_id`);
    }
  }
}
