import { Column, CreateDateColumn, Entity, Index, PrimaryColumn, UpdateDateColumn } from 'typeorm';

/** Cómo se arma el PDF o Excel de una lista: para todos (`customer_id` vacío) o para un cliente. */
@Entity('price_list_formats')
@Index('price_list_format_unique', ['tenant_id', 'price_list_id', 'customer_id'], { unique: true })
export class PriceListFormat {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  @Column({ type: 'varchar', length: 36 })
  price_list_id: string;

  @Column({ type: 'varchar', length: 36, default: '' })
  customer_id: string;

  /** Ver `PriceListLayout` en utils/price-list-layout.util.ts. */
  @Column({ type: 'json' })
  layout: unknown;

  /** Lo que pidió el usuario a la IA. */
  @Column({ type: 'text', nullable: true })
  instructions: string | null;

  /** Archivo de ejemplo en S3. */
  @Column({ type: 'varchar', length: 500, nullable: true })
  sample_key: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  sample_name: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  sample_mime: string | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  updated_by: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
