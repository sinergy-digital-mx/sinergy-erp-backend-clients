import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import type { LedgerSourceType } from '../../api/general-ledger/general-ledger.constants';
import { LedgerEntry } from './ledger-entry.entity';

/** Documento que respalda la póliza (orden, compra, pago…) con su CFDI si lo tiene. */
@Entity('gl_entry_documents')
@Index('idx_gl_document_entry', ['entry_id'])
@Index('UQ_gl_document_source', ['source_type', 'source_id', 'active_key'], { unique: true })
export class LedgerEntryDocument {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  entry_id: string;

  @ManyToOne(() => LedgerEntry, (entry) => entry.documents, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'entry_id' })
  entry: LedgerEntry;

  @Column({ type: 'varchar', length: 20 })
  source_type: LedgerSourceType;

  @Column({ type: 'varchar', length: 36 })
  source_id: string;

  /** 1 = vigente. null al cancelar la póliza: el documento se puede volver a contabilizar. */
  @Column({ type: 'tinyint', nullable: true, default: 1 })
  active_key: number | null;

  @Column({ type: 'date' })
  date: string;

  @Column({ type: 'varchar', length: 60, nullable: true })
  folio: string | null;

  @Column({ type: 'varchar', length: 60, nullable: true })
  invoice_folio: string | null;

  @Column({ type: 'varchar', length: 40, nullable: true })
  uuid: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  rfc: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  name: string | null;

  @Column({ type: 'decimal', precision: 16, scale: 2, default: 0 })
  total: number;
}
