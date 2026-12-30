import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

/** Renglón del estado de cuenta del banco. */
@Entity('gl_bank_movements')
@Index('uq_gl_bank_movement', ['bank_account_id', 'fingerprint'], { unique: true })
@Index('idx_gl_bank_movement_date', ['bank_account_id', 'date'])
export class BankMovement {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  @Column({ type: 'varchar', length: 36 })
  fiscal_configuration_id: string;

  @Column({ type: 'varchar', length: 36 })
  bank_account_id: string;

  /** Archivo del que salió: permite quitarlo completo. */
  @Index('idx_gl_bank_movement_import')
  @Column({ type: 'varchar', length: 36 })
  import_id: string;

  /** Lugar en el archivo, para conservar el orden del banco dentro del día. */
  @Column({ type: 'int', default: 0 })
  position: number;

  @Column({ type: 'date' })
  date: string;

  @Column({ type: 'varchar', length: 300, default: '' })
  description: string;

  @Column({ type: 'varchar', length: 80, nullable: true })
  reference: string | null;

  /** Positivo = depósito; negativo = retiro. */
  @Column({ type: 'decimal', precision: 16, scale: 2 })
  amount: number;

  @Column({ type: 'decimal', precision: 16, scale: 2, nullable: true })
  balance: number | null;

  /** Identifica el renglón para no repetirlo al subir otra vez el archivo. */
  @Column({ type: 'char', length: 64 })
  fingerprint: string;

  @Index('idx_gl_bank_movement_entry')
  @Column({ type: 'varchar', length: 36, nullable: true })
  entry_id: string | null;

  /** auto: lo ligó el sistema · manual: lo ligó una persona · none: una persona dijo que no es esa póliza. */
  @Column({ type: 'varchar', length: 8, nullable: true })
  match_kind: 'auto' | 'manual' | 'none' | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  created_by: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}
