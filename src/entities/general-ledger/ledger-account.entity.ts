import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

export type LedgerAccountType = 'asset' | 'liability' | 'equity' | 'income' | 'cost' | 'expense';
export type LedgerNature = 'debit' | 'credit';
export type LedgerPartyType = 'customer' | 'vendor';

/** Renglón del estado de resultados al que suma la cuenta. */
export type StatementSection =
  | 'revenue'
  | 'returns'
  | 'cost'
  | 'operating_expenses'
  | 'financial_income'
  | 'financial_expenses'
  | 'other_income'
  | 'other_expenses'
  | 'income_tax';

/** Cuenta contable. El catálogo es de cada razón social. */
@Entity('gl_accounts')
@Index('UQ_gl_account_code', ['fiscal_configuration_id', 'code'], { unique: true })
@Index('UQ_gl_account_party', ['parent_id', 'party_type', 'party_id'], { unique: true })
export class LedgerAccount {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  @Column({ type: 'varchar', length: 36 })
  fiscal_configuration_id: string;

  @Column({ type: 'varchar', length: 36, nullable: true })
  parent_id: string | null;

  @Column({ type: 'varchar', length: 40 })
  code: string;

  @Column({ type: 'varchar', length: 160 })
  name: string;

  @Column({ type: 'varchar', length: 12 })
  type: LedgerAccountType;

  @Column({ type: 'varchar', length: 6 })
  nature: LedgerNature;

  /** Solo cuentas de resultados. */
  @Column({ type: 'varchar', length: 24, nullable: true })
  statement_section: StatementSection | null;

  /** Código agrupador del SAT (contabilidad electrónica). */
  @Column({ type: 'varchar', length: 12, nullable: true })
  sat_code: string | null;

  /** false = solo agrupa: no recibe movimientos. */
  @Column({ type: 'tinyint', width: 1, default: 1 })
  is_postable: boolean;

  @Column({ type: 'tinyint', width: 1, default: 1 })
  is_active: boolean;

  /** Subcuenta de un cliente o proveedor: la crea el sistema al generar pólizas. */
  @Column({ type: 'varchar', length: 10, nullable: true })
  party_type: LedgerPartyType | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  party_id: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
