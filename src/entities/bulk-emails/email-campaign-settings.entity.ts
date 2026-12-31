import { Column, Entity, PrimaryColumn } from 'typeorm';

/** Datos del pie, color, tope diario y seguimiento de entregas de cada organización. */
@Entity('email_campaign_settings')
export class EmailCampaignSettings {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  tenant_id: string;

  @Column({ type: 'varchar', length: 160, default: '' })
  company_name: string;

  @Column({ type: 'varchar', length: 300, default: '' })
  address: string;

  @Column({ type: 'char', length: 7, default: '#1f2937' })
  color: string;

  @Column({ type: 'varchar', length: 36, nullable: true })
  logo_id: string | null;

  /** Correos por cada 24 horas, entre todas las campañas. */
  @Column({ type: 'int', default: 500 })
  daily_limit: number;

  /** Aviso de entregas dado de alta en Resend; vacío si la clave se capturó a mano. */
  @Column({ type: 'varchar', length: 60, nullable: true })
  webhook_id: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  webhook_secret: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  webhook_secret_iv: string | null;
}
