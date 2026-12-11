import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

/** Motivo de la salida de dinero de caja. */
export type PosCashOutflowReason = 'expense' | 'voucher';

/** Salida de dinero de la caja durante un corte (Gasto o Vale, con comentario). Resta del saldo. */
@Entity('pos_cash_outflows')
@Index('idx_pos_cash_outflow_shift', ['pos_daily_shift_id'])
export class PosCashOutflow {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  @Column({ type: 'varchar', length: 36 })
  pos_daily_shift_id: string;

  @Column({ type: 'varchar', length: 3, default: 'MXN' })
  currency: 'MXN' | 'USD';

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  amount: number;

  @Column({ type: 'varchar', length: 20 })
  reason: PosCashOutflowReason;

  @Column({ type: 'text', nullable: true })
  comment: string | null;

  @Column({ type: 'varchar', length: 36 })
  created_by: string;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}
