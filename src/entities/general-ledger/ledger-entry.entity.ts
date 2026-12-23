import { Column, CreateDateColumn, Entity, Index, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { LedgerEntryDocument } from './ledger-entry-document.entity';
import { LedgerEntryLine } from './ledger-entry-line.entity';

/** journal = Diario · income = Ingresos · expense = Egresos. */
export type LedgerEntryType = 'journal' | 'income' | 'expense';
export type LedgerEntryStatus = 'draft' | 'posted' | 'cancelled';

/** Póliza. El número se asigna al contabilizar, así no quedan huecos por borradores. */
@Entity('gl_entries')
@Index('UQ_gl_entry_number', ['fiscal_configuration_id', 'type', 'number_scope', 'number'], { unique: true })
@Index('idx_gl_entry_period', ['fiscal_configuration_id', 'period', 'status'])
export class LedgerEntry {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  @Column({ type: 'varchar', length: 36 })
  fiscal_configuration_id: string;

  @Column({ type: 'varchar', length: 8 })
  type: LedgerEntryType;

  @Column({ type: 'int', nullable: true })
  number: number | null;

  /** Dónde corre el consecutivo: 2026-08 (mensual) o 2026 (anual). */
  @Column({ type: 'varchar', length: 7, nullable: true })
  number_scope: string | null;

  @Column({ type: 'date' })
  date: string;

  /** Mes contable, AAAA-MM. */
  @Column({ type: 'char', length: 7 })
  period: string;

  @Column({ type: 'varchar', length: 200 })
  concept: string;

  @Column({ type: 'varchar', length: 10, default: 'draft' })
  status: LedgerEntryStatus;

  /** Regla que la generó; null = capturada a mano. */
  @Column({ type: 'varchar', length: 24, nullable: true })
  rule_key: string | null;

  /** Un borrador editado a mano ya no se vuelve a armar al generar. */
  @Column({ type: 'tinyint', width: 1, default: 0 })
  is_edited: boolean;

  @Column({ type: 'decimal', precision: 16, scale: 2, default: 0 })
  total_debit: number;

  @Column({ type: 'decimal', precision: 16, scale: 2, default: 0 })
  total_credit: number;

  @Column({ type: 'int', default: 0 })
  document_count: number;

  @Column({ type: 'varchar', length: 36, nullable: true })
  created_by: string | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  posted_by: string | null;

  @Column({ type: 'datetime', nullable: true })
  posted_at: Date | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  cancel_reason: string | null;

  @OneToMany(() => LedgerEntryLine, (line) => line.entry)
  lines: LedgerEntryLine[];

  @OneToMany(() => LedgerEntryDocument, (document) => document.entry)
  documents: LedgerEntryDocument[];

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
