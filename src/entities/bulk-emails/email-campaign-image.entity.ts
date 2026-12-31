import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

/** Imagen de una campaña. Se sirve en una liga pública: los correos la cargan sin sesión. */
@Entity('email_campaign_images')
@Index('idx_email_campaign_image_tenant', ['tenant_id'])
export class EmailCampaignImage {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  @Column({ type: 'varchar', length: 500 })
  s3_key: string;

  @Column({ type: 'varchar', length: 40 })
  content_type: string;

  @Column({ type: 'datetime' })
  created_at: string;
}
