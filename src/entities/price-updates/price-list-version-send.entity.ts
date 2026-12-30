import { Column, CreateDateColumn, Entity, Index, PrimaryColumn } from 'typeorm';

export type PriceListSendChannel = 'email' | 'download';

/** Registro de cada descarga o correo de una lista. */
@Entity('price_list_version_sends')
@Index('price_list_version_send_version_index', ['version_id', 'sent_at'])
@Index('price_list_version_send_list_index', ['tenant_id', 'price_list_id', 'sent_at'])
export class PriceListVersionSend {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  /** Versión con la que se puso el precio; null = precios en uso que no salieron de ninguna. */
  @Column({ type: 'varchar', length: 36, nullable: true })
  version_id: string | null;

  @Column({ type: 'varchar', length: 36 })
  price_list_id: string;

  @Column({ type: 'varchar', length: 36, nullable: true })
  customer_id: string | null;

  @Column({ type: 'varchar', length: 16 })
  channel: PriceListSendChannel;

  /** "pdf", "xlsx" o "pdf,xlsx". */
  @Column({ type: 'varchar', length: 20 })
  formats: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  to_email: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  subject: string | null;

  @Column({ type: 'varchar', length: 16, default: 'sent' })
  status: 'sent' | 'failed';

  @Column({ type: 'varchar', length: 500, nullable: true })
  error_message: string | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  sent_by: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  sent_at: Date;
}
