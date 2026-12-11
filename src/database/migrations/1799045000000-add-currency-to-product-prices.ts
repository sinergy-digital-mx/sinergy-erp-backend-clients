import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

/**
 * Moneda del precio de venta (MXN/USD). Los precios existentes quedan en MXN.
 * Un precio en USD se cobra en pesos con el tipo de cambio del día (Cambio USD/MXN).
 */
export class AddCurrencyToProductPrices1799045000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('product_prices');
    if (!table?.findColumnByName('currency')) {
      await queryRunner.addColumn(
        'product_prices',
        new TableColumn({
          name: 'currency',
          type: 'enum',
          enum: ['MXN', 'USD'],
          default: "'MXN'",
          isNullable: false,
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('product_prices');
    if (table?.findColumnByName('currency')) {
      await queryRunner.dropColumn('product_prices', 'currency');
    }
  }
}
