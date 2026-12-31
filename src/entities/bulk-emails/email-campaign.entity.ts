import type { CampaignDesign } from './campaign-design.types';
import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

export type CampaignStatus = 'draft' | 'scheduled' | 'sending' | 'paused' | 'sent' | 'cancelled';
export type AudienceScope = 'none' | 'all' | 'groups';

/** A quién va la campaña. `extra` son correos escritos a mano. */
export interface CampaignAudience {
  customers: AudienceScope;
  customer_groups: string[];
  leads: AudienceScope;
  lead_groups: string[];
  extra: Array<{ email: string; name?: string }>;
}

/** `design`: por bloques. `html`: propio, en `html`. `simple`: el formulario de las primeras campañas. */
export interface CampaignContent {
  mode: 'design' | 'simple' | 'html';
  design?: CampaignDesign | null;
  title?: string;
  body?: string;
  image_id?: string | null;
  button_text?: string;
  button_url?: string;
  html?: string;
}

/** Campaña de correo masivo. Las fechas `datetime` se guardan en UTC. */
@Entity('email_campaigns')
@Index('idx_email_campaign_tenant', ['tenant_id', 'status'])
export class EmailCampaign {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  @Column({ type: 'varchar', length: 150 })
  name: string;

  @Column({ type: 'varchar', length: 200, default: '' })
  subject: string;

  /** Texto que se ve junto al asunto en la bandeja de entrada. */
  @Column({ type: 'varchar', length: 200, default: '' })
  preheader: string;

  @Column({ type: 'json' })
  content: CampaignContent;

  @Column({ type: 'json' })
  audience: CampaignAudience;

  @Column({ type: 'varchar', length: 12, default: 'draft' })
  status: CampaignStatus;

  @Column({ type: 'datetime', nullable: true })
  scheduled_at: string | null;

  @Column({ type: 'datetime', nullable: true })
  started_at: string | null;

  @Column({ type: 'datetime', nullable: true })
  finished_at: string | null;

  /** No enviar antes de esta hora (tope diario). */
  @Column({ type: 'datetime', nullable: true })
  resume_at: string | null;

  /** Por qué está detenida o en espera, en palabras del usuario. */
  @Column({ type: 'varchar', length: 300, nullable: true })
  notice: string | null;

  @Column({ type: 'int', default: 0 })
  attempts: number;

  /** Quién confirmó que los destinatarios aceptaron recibir correos. */
  @Column({ type: 'varchar', length: 36, nullable: true })
  consent_by: string | null;

  @Column({ type: 'datetime', nullable: true })
  consent_at: string | null;

  @Column({ type: 'varchar', length: 36 })
  created_by: string;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
