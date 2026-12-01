import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Estatus de selección y armado: Creada PEPS, Lista para envío y En camión.
 * Los valores anteriores se conservan.
 */
export class AddSalesOrderDeskStatuses1797800000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE \`inv_s_sales_orders\`
      MODIFY COLUMN \`general_status\`
      ENUM(
        'Creada',
        'Creada PEPS',
        'En Selección',
        'Lista para entrega',
        'Lista para envío',
        'Surtida',
        'Cancelada',
        'En cola',
        'En Camino',
        'En camión'
      )
      NOT NULL
      DEFAULT 'Creada'
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE \`inv_s_sales_orders\`
      SET \`general_status\` = 'Creada'
      WHERE \`general_status\` = 'Creada PEPS'
    `);
    await queryRunner.query(`
      UPDATE \`inv_s_sales_orders\`
      SET \`general_status\` = 'Lista para entrega'
      WHERE \`general_status\` = 'Lista para envío'
    `);
    await queryRunner.query(`
      UPDATE \`inv_s_sales_orders\`
      SET \`general_status\` = 'En Camino'
      WHERE \`general_status\` = 'En camión'
    `);
    await queryRunner.query(`
      ALTER TABLE \`inv_s_sales_orders\`
      MODIFY COLUMN \`general_status\`
      ENUM(
        'Creada',
        'En Selección',
        'Lista para entrega',
        'Surtida',
        'Cancelada',
        'En cola',
        'En Camino'
      )
      NOT NULL
      DEFAULT 'Creada'
    `);
  }
}
