import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

/** VEN-03: observación opcional por línea de cotización (igual que en OV y OC). */
export class AddQuotationLineNotes1798810000031 implements MigrationInterface {
  name = 'AddQuotationLineNotes1798810000031';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('inv_s_quotation_details');
    if (!table?.findColumnByName('notes')) {
      await queryRunner.addColumn(
        'inv_s_quotation_details',
        new TableColumn({
          name: 'notes',
          type: 'varchar',
          length: '500',
          isNullable: true,
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('inv_s_quotation_details');
    if (table?.findColumnByName('notes')) {
      await queryRunner.dropColumn('inv_s_quotation_details', 'notes');
    }
  }
}
