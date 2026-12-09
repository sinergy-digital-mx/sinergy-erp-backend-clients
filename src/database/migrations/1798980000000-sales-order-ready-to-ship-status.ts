import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Estado "Armada" pasa a llamarse "Lista para envío". Las órdenes en "Lista para entrega"
 * (nombre anterior de la misma etapa) también pasan a "Lista para envío".
 * "Lista para entrega" se queda en el enum solo por compatibilidad (sin filas).
 */
const BEFORE = [
  'Creada', 'Reservada', 'En Selección', 'Lista para entrega', 'Armada', 'Surtida', 'Cancelada',
  'En cola', 'En Camino', 'En camión', 'Entregada', 'Entregada parcial', 'No entregada',
];
const WIDE = [...BEFORE, 'Lista para envío'];
const AFTER = WIDE.filter((status) => status !== 'Armada');

const enumSql = (values: string[]) => `ENUM(${values.map((v) => `'${v}'`).join(', ')})`;

export class SalesOrderReadyToShipStatus1798980000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const tail = `NOT NULL DEFAULT 'Creada'`;
    await queryRunner.query(
      `ALTER TABLE inv_s_sales_orders MODIFY general_status ${enumSql(WIDE)} ${tail}`,
    );
    await queryRunner.query(
      `UPDATE inv_s_sales_orders SET general_status = 'Lista para envío' WHERE general_status IN ('Armada', 'Lista para entrega')`,
    );
    await queryRunner.query(
      `ALTER TABLE inv_s_sales_orders MODIFY general_status ${enumSql(AFTER)} ${tail}`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const tail = `NOT NULL DEFAULT 'Creada'`;
    await queryRunner.query(`ALTER TABLE inv_s_sales_orders MODIFY general_status ${enumSql(WIDE)} ${tail}`);
    await queryRunner.query(
      `UPDATE inv_s_sales_orders SET general_status = 'Armada' WHERE general_status = 'Lista para envío'`,
    );
    await queryRunner.query(`ALTER TABLE inv_s_sales_orders MODIFY general_status ${enumSql(BEFORE)} ${tail}`);
  }
}
