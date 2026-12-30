import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

/**
 * Comprobante de pago u otro archivo de una póliza. También guarda el documento que la originó:
 * al rehacer el borrador la póliza cambia de id y el archivo se encuentra por su documento.
 */
@Entity('gl_entry_files')
@Index('idx_gl_entry_file_source', ['source_type', 'source_id'])
export class LedgerEntryFile {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  @Index('idx_gl_entry_file_entry')
  @Column({ type: 'varchar', length: 36 })
  entry_id: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  source_type: string | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  source_id: string | null;

  @Column({ type: 'varchar', length: 200 })
  file_name: string;

  @Column({ type: 'varchar', length: 500 })
  s3_key: string;

  @Column({ type: 'varchar', length: 100 })
  mime_type: string;

  @Column({ type: 'int', default: 0 })
  file_size: number;

  @Column({ type: 'varchar', length: 36, nullable: true })
  uploaded_by: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}
