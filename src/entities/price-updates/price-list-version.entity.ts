import { Column, CreateDateColumn, Entity, Index, PrimaryColumn, UpdateDateColumn } from 'typeorm';

export type PriceListVersionStatus = 'draft' | 'published' | 'superseded';

/** Versión de listas de precio: agrupa todas las listas de la organización en una fecha. */
@Entity('price_list_versions')
@Index('price_list_version_number_unique', ['tenant_id', 'number'], { unique: true })
@Index('price_list_version_status_index', ['tenant_id', 'status'])
export class PriceListVersion {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  @Column({ type: 'int' })
  number: number;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'varchar', length: 16, default: 'draft' })
  status: PriceListVersionStatus;

  @Column({ type: 'date', nullable: true })
  valid_from: string | null;

  /** Hora local (HH:mm) en que entra en vigor; vacía = al empezar el día. */
  @Column({ type: 'char', length: 5, nullable: true })
  valid_from_time: string | null;

  @Column({ type: 'date', nullable: true })
  valid_to: string | null;

  /** Momento en UTC en que se publica solo. Con valor, el borrador está programado y no se edita. */
  @Column({ type: 'datetime', nullable: true })
  scheduled_at: string | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  scheduled_by: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  /** Listas que entran en la versión. */
  @Column({ type: 'json', nullable: true })
  price_list_ids: string[] | null;

  /** Listas que se modifican en este borrador; las demás se copian sin cambios. */
  @Column({ type: 'json', nullable: true })
  editable_list_ids: string[] | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  base_version_id: string | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  created_by: string | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  published_by: string | null;

  @Column({ type: 'timestamp', nullable: true })
  published_at: Date | null;

  @Column({ type: 'timestamp', nullable: true })
  superseded_at: Date | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
