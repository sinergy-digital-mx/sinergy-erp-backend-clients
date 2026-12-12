import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Verificación: cuánto falta o sobra de un producto (en la unidad de la orden),
 * para que el almacén sepa si agregar o retirar. Se limpia al volver a surtir.
 */
export class ControlDeskVerifyQty1799100000000 implements MigrationInterface {
  name = 'ControlDeskVerifyQty1799100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!(await queryRunner.hasColumn('control_desk_pick_lines', 'verify_qty'))) {
      await queryRunner.query(
        `ALTER TABLE control_desk_pick_lines ADD COLUMN verify_qty DECIMAL(14,4) NULL AFTER verify_issue`,
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE control_desk_pick_lines DROP COLUMN verify_qty`);
  }
}
