import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

/** Mes cerrado. Si no hay renglón, el mes está abierto. */
@Entity('gl_periods')
@Index('UQ_gl_period', ['fiscal_configuration_id', 'period'], { unique: true })
export class LedgerPeriod {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  @Column({ type: 'varchar', length: 36 })
  fiscal_configuration_id: string;

  /** AAAA-MM. */
  @Column({ type: 'char', length: 7 })
  period: string;

  @Column({ type: 'varchar', length: 36, nullable: true })
  closed_by: string | null;

  @Column({ type: 'datetime' })
  closed_at: Date;
}
