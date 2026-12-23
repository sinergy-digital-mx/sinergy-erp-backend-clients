import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { SalesOrderRedelivery } from './sales-order-redelivery.entity';

@Entity('sales_order_redelivery_lines')
@Index('uq_redelivery_line', ['redelivery_id', 'sales_order_detail_id'], { unique: true })
export class SalesOrderRedeliveryLine {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => SalesOrderRedelivery, (row) => row.lines, { createForeignKeyConstraints: false })
  @JoinColumn({ name: 'redelivery_id' })
  redelivery: SalesOrderRedelivery;

  @Column({ type: 'varchar', length: 36 })
  redelivery_id: string;

  @Column({ type: 'varchar', length: 36 })
  sales_order_detail_id: string;

  /** Lo que lleva esta entrega, en la unidad de venta. */
  @Column({ type: 'decimal', precision: 12, scale: 3 })
  quantity: number;

  @Column({ type: 'decimal', precision: 12, scale: 3 })
  quantity_base: number;

  /** Lo que no se encontró al armarla: pasa a la siguiente reposición. */
  @Column({ type: 'decimal', precision: 12, scale: 3, default: 0 })
  missing_quantity: number;

  @Column({ type: 'decimal', precision: 12, scale: 3, default: 0 })
  missing_quantity_base: number;

  @Column({ type: 'varchar', length: 30, nullable: true })
  reason: string | null;
}
