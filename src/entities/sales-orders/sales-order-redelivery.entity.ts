import { Column, CreateDateColumn, Entity, Index, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { SalesOrderRedeliveryLine } from './sales-order-redelivery-line.entity';

export type SalesOrderRedeliveryStatus = 'open' | 'done' | 'cancelled';

/** Reposición: otra entrega de la misma orden, solo con lo que faltó (folio OSV-000126-R1). */
@Entity('sales_order_redeliveries')
@Index('uq_redelivery_order_number', ['sales_order_id', 'number'], { unique: true })
@Index('idx_redelivery_tenant_status', ['tenant_id', 'status'])
export class SalesOrderRedelivery {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  @Column({ type: 'varchar', length: 36 })
  sales_order_id: string;

  @Column({ type: 'int' })
  number: number;

  @Column({ type: 'varchar', length: 12, default: 'open' })
  status: SalesOrderRedeliveryStatus;

  /** Parada en la que no se entregó completo. */
  @Column({ type: 'varchar', length: 36, nullable: true })
  source_shipping_stop_id: string | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  created_by: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  closed_at: Date | null;

  @OneToMany(() => SalesOrderRedeliveryLine, (line) => line.redelivery)
  lines: SalesOrderRedeliveryLine[];
}
