import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

/** Cómo se numeran los documentos de la organización. Sin renglón: un solo consecutivo. */
@Entity('folio_settings')
export class FolioSettings {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  tenant_id: string;

  /** Cada razón social lleva su propio consecutivo. */
  @Column({ type: 'boolean', default: false })
  per_company: boolean;

  @Column({ type: 'varchar', length: 36, nullable: true })
  updated_by: string | null;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
