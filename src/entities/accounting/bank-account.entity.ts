import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

/** Cuenta de la empresa donde depositan los clientes. */
@Entity('acc_bank_accounts')
@Index('uq_acc_bank_account', ['fiscal_configuration_id', 'account_number'], { unique: true })
export class BankAccount {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  @Column({ type: 'varchar', length: 36 })
  fiscal_configuration_id: string;

  @Column({ type: 'varchar', length: 80 })
  name: string;

  @Column({ type: 'varchar', length: 80 })
  bank_name: string;

  /** RFC del banco: va en el complemento junto con la cuenta. */
  @Column({ type: 'varchar', length: 13 })
  bank_rfc: string;

  /** CLABE (18) o número de cuenta (10). */
  @Column({ type: 'varchar', length: 18 })
  account_number: string;

  /** Cuenta contable de este banco. Vacía = la de bancos de la configuración contable. */
  @Column({ type: 'varchar', length: 36, nullable: true })
  ledger_account_id: string | null;

  @Column({ type: 'tinyint', width: 1, default: 1 })
  is_active: boolean;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
