import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

/** Por razón social: los anticipos se piden, cobran, aplican y cancelan solo desde Punto de venta. */
export class AdvancesPosOnly1799280000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const fiscal = await queryRunner.getTable('fiscal_configurations');
    if (fiscal && !fiscal.findColumnByName('advances_pos_only')) {
      await queryRunner.addColumn(
        'fiscal_configurations',
        new TableColumn({
          name: 'advances_pos_only',
          type: 'tinyint',
          width: 1,
          default: 0,
          isNullable: false,
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const fiscal = await queryRunner.getTable('fiscal_configurations');
    if (fiscal?.findColumnByName('advances_pos_only')) {
      await queryRunner.dropColumn('fiscal_configurations', 'advances_pos_only');
    }
  }
}
