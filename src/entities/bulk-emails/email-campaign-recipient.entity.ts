import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

export type RecipientStatus = 'pending' | 'sending' | 'sent' | 'failed' | 'skipped';

/** Un correo de una campaña. El id viaja en la liga de baja y en la etiqueta que regresa Resend. */
@Entity('email_campaign_recipients')
@Index('uq_email_campaign_recipient', ['campaign_id', 'email'], { unique: true })
@Index('idx_email_campaign_recipient_status', ['campaign_id', 'status', 'position'])
@Index('idx_email_campaign_recipient_sent', ['tenant_id', 'sent_at'])
export class EmailCampaignRecipient {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  @Column({ type: 'varchar', length: 36 })
  campaign_id: string;

  @Column({ type: 'int' })
  position: number;

  @Column({ type: 'varchar', length: 255 })
  email: string;

  @Column({ type: 'varchar', length: 255, default: '' })
  first_name: string;

  @Column({ type: 'varchar', length: 255, default: '' })
  full_name: string;

  @Column({ type: 'varchar', length: 255, default: '' })
  company: string;

  @Column({ type: 'varchar', length: 10 })
  source: 'customer' | 'lead' | 'extra';

  @Column({ type: 'varchar', length: 36, nullable: true })
  source_id: string | null;

  @Column({ type: 'varchar', length: 10, default: 'pending' })
  status: RecipientStatus;

  /** Lote de hasta 100 correos: se reintenta con la misma llave para no duplicar. */
  @Column({ type: 'varchar', length: 36, nullable: true })
  batch_id: string | null;

  @Column({ type: 'datetime', nullable: true })
  batch_at: string | null;

  @Column({ type: 'varchar', length: 60, nullable: true })
  provider_id: string | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  error: string | null;

  @Column({ type: 'datetime', nullable: true })
  sent_at: string | null;

  @Column({ type: 'datetime', nullable: true })
  delivered_at: string | null;

  @Column({ type: 'datetime', nullable: true })
  opened_at: string | null;

  @Column({ type: 'datetime', nullable: true })
  clicked_at: string | null;

  @Column({ type: 'datetime', nullable: true })
  bounced_at: string | null;

  @Column({ type: 'datetime', nullable: true })
  complained_at: string | null;

  @Column({ type: 'datetime', nullable: true })
  unsubscribed_at: string | null;
}
