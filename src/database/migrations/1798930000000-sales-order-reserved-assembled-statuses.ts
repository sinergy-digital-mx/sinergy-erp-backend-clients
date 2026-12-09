import { MigrationInterface, QueryRunner } from 'typeorm';

const LEGACY = [
  'Creada', 'Creada PEPS', 'En Selección', 'Lista para entrega', 'Lista para envío', 'Surtida', 'Cancelada',
  'En cola', 'En Camino', 'En camión', 'Entregada', 'Entregada parcial', 'No entregada',
];
const CURRENT = [
  'Creada', 'Reservada', 'En Selección', 'Lista para entrega', 'Armada', 'Surtida', 'Cancelada',
  'En cola', 'En Camino', 'En camión', 'Entregada', 'Entregada parcial', 'No entregada',
];

const enumOf = (values: string[]) => values.map((value) => `'${value}'`).join(', ');

/**
 * Flujo de la orden con selección: Creada → Reservada → En Selección → Armada.
 * "Creada PEPS" pasa a "Reservada" y "Lista para envío" a "Armada".
 */
export class SalesOrderReservedAssembledStatuses1798930000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const all = [...new Set([...LEGACY, ...CURRENT])];
    await queryRunner.query(
      `ALTER TABLE inv_s_sales_orders MODIFY COLUMN general_status ENUM(${enumOf(all)}) NOT NULL DEFAULT 'Creada'`,
    );
    await queryRunner.query(`UPDATE inv_s_sales_orders SET general_status = 'Reservada' WHERE general_status = 'Creada PEPS'`);
    await queryRunner.query(`UPDATE inv_s_sales_orders SET general_status = 'Armada' WHERE general_status = 'Lista para envío'`);
    await queryRunner.query(
      `ALTER TABLE inv_s_sales_orders MODIFY COLUMN general_status ENUM(${enumOf(CURRENT)}) NOT NULL DEFAULT 'Creada'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const all = [...new Set([...LEGACY, ...CURRENT])];
    await queryRunner.query(
      `ALTER TABLE inv_s_sales_orders MODIFY COLUMN general_status ENUM(${enumOf(all)}) NOT NULL DEFAULT 'Creada'`,
    );
    await queryRunner.query(`UPDATE inv_s_sales_orders SET general_status = 'Creada PEPS' WHERE general_status = 'Reservada'`);
    await queryRunner.query(`UPDATE inv_s_sales_orders SET general_status = 'Lista para envío' WHERE general_status = 'Armada'`);
    await queryRunner.query(
      `ALTER TABLE inv_s_sales_orders MODIFY COLUMN general_status ENUM(${enumOf(LEGACY)}) NOT NULL DEFAULT 'Creada'`,
    );
  }
}
