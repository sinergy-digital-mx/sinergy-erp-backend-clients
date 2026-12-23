import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { LedgerEntry } from './ledger-entry.entity';

/** Movimiento de una póliza: cargo o abono a una cuenta. */
@Entity('gl_entry_lines')
@Index('idx_gl_line_entry', ['entry_id', 'line_number'])
@Index('idx_gl_line_account', ['account_id'])
export class LedgerEntryLine {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  entry_id: string;

  @ManyToOne(() => LedgerEntry, (entry) => entry.lines, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'entry_id' })
  entry: LedgerEntry;

  @Column({ type: 'int' })
  line_number: number;

  @Column({ type: 'varchar', length: 36 })
  account_id: string;

  @Column({ type: 'varchar', length: 60, nullable: true })
  reference: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  description: string | null;

  @Column({ type: 'decimal', precision: 16, scale: 2, default: 0 })
  debit: number;

  @Column({ type: 'decimal', precision: 16, scale: 2, default: 0 })
  credit: number;

  /** Sucursal del movimiento (segmento de negocio). */
  @Column({ type: 'varchar', length: 36, nullable: true })
  billing_branch_id: string | null;
}
