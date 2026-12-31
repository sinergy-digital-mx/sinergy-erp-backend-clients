import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

export type SuppressionReason = 'unsubscribed' | 'bounced' | 'complained' | 'manual';

/** Correo al que ya no se le mandan campañas. */
@Entity('email_suppressions')
@Index('uq_email_suppression', ['tenant_id', 'email'], { unique: true })
export class EmailSuppression {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  @Column({ type: 'varchar', length: 255 })
  email: string;

  @Column({ type: 'varchar', length: 14 })
  reason: SuppressionReason;

  @Column({ type: 'varchar', length: 36, nullable: true })
  campaign_id: string | null;

  @Column({ type: 'datetime' })
  created_at: string;
}
