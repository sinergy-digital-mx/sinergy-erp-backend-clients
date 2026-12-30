import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

export type PosCancellationStatus = 'pending' | 'approved' | 'rejected';

/** Cancelación pedida o hecha de una venta o un anticipo. Lleva una de las dos: orden o cotización. */
@Entity('pos_cancellation_requests')
@Index('idx_pos_cancellation_pending', ['tenant_id', 'status', 'billing_branch_id'])
@Index('idx_pos_cancellation_shift', ['pos_daily_shift_id'])
export class PosCancellationRequest {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  @Column({ type: 'varchar', length: 36, nullable: true })
  sales_order_id: string | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  quotation_id: string | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  billing_branch_id: string | null;

  @Column({ type: 'varchar', length: 60, nullable: true })
  folio: string | null;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0 })
  amount: number;

  @Column({ type: 'varchar', length: 500, nullable: true })
  reason: string | null;

  @Column({ type: 'varchar', length: 20, default: 'pending' })
  status: PosCancellationStatus;

  @Column({ type: 'varchar', length: 36 })
  requested_by: string;

  @Column({ type: 'varchar', length: 36, nullable: true })
  resolved_by: string | null;

  @Column({ type: 'datetime', nullable: true })
  resolved_at: Date | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  resolution_note: string | null;

  /** Corte abierto en la sucursal al autorizarla: ahí sale como movimiento de caja. */
  @Column({ type: 'varchar', length: 36, nullable: true })
  pos_daily_shift_id: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}
