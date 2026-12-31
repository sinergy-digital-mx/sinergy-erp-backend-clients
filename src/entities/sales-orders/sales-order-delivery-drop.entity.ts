import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

/** applied = ya bajó del total · credit_note = la orden tiene factura; falta la nota de crédito. */
export type SalesOrderDeliveryDropStatus = 'applied' | 'credit_note';

/** Lo que el cliente ya no quiso al recibir (o al cancelar una reposición). */
@Entity('sales_order_delivery_drops')
@Index('idx_delivery_drop_order', ['tenant_id', 'sales_order_id'])
export class SalesOrderDeliveryDrop {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  @Column({ type: 'varchar', length: 36 })
  sales_order_id: string;

  @Column({ type: 'varchar', length: 36 })
  sales_order_detail_id: string;

  @Column({ type: 'decimal', precision: 12, scale: 3 })
  quantity: number;

  @Column({ type: 'decimal', precision: 12, scale: 3 })
  quantity_base: number;

  /** Importe con impuestos (pesos). */
  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0 })
  amount: number;

  @Column({ type: 'varchar', length: 24 })
  source: 'return' | 'redelivery_cancelled';

  @Column({ type: 'varchar', length: 36, nullable: true })
  source_id: string | null;

  @Column({ type: 'varchar', length: 12, default: 'applied' })
  status: SalesOrderDeliveryDropStatus;

  @Column({ type: 'varchar', length: 30, nullable: true })
  reason: string | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  created_by: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  applied_at: Date | null;

  /** Nota de crédito que la cubre (solicitud). */
  @Column({ type: 'varchar', length: 36, nullable: true })
  credit_note_request_id: string | null;
}
