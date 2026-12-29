import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { PosSalePaymentMethod } from './pos-sale-payment-method.enum';

/**
 * none: ninguna factura lo lleva · pending: por timbrar · stamping: timbrando ·
 * stamped: timbrado · failed: falta y se puede reintentar.
 */
export type PosCreditComplementStatus = 'none' | 'pending' | 'stamping' | 'stamped' | 'failed';

/** Un pago de caja para varias órdenes a crédito. Cada orden es un renglón de `pos_shift_abonos`. */
@Entity('pos_credit_payments')
@Index('UQ_pos_credit_payment_number', ['tenant_id', 'series', 'number'], { unique: true })
@Index('UQ_pos_credit_payment_request', ['tenant_id', 'request_id'], { unique: true })
export class PosCreditPayment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  /** Consecutivo de la organización: folio PC-000001. */
  @Column({ type: 'int' })
  number: number;

  /** Clave de la razón social cuando los folios van por razón social; vacío = consecutivo de la organización. */
  @Column({ type: 'varchar', length: 8, default: '' })
  series: string;

  /** Id que genera la pantalla: evita cobrar dos veces si se repite el envío. */
  @Column({ type: 'varchar', length: 36 })
  request_id: string;

  @Column({ type: 'int' })
  customer_id: number;

  @Column({ type: 'varchar', length: 36 })
  fiscal_configuration_id: string;

  @Column({ type: 'varchar', length: 36 })
  billing_branch_id: string;

  @Column({ type: 'varchar', length: 36 })
  pos_daily_shift_id: string;

  @Column({ type: 'varchar', length: 20 })
  payment_method: PosSalePaymentMethod;

  @Column({ type: 'varchar', length: 3, default: 'MXN' })
  currency: 'MXN' | 'USD';

  /** En la moneda en que se recibió. */
  @Column({ type: 'decimal', precision: 12, scale: 2 })
  amount: number;

  /** Tipo de cambio del día, si se recibió en dólares o si pagó en pesos una orden en dólares. */
  @Column({ type: 'decimal', precision: 12, scale: 6, nullable: true })
  exchange_rate: number | null;

  /** Lo recibido, en pesos. */
  @Column({ type: 'decimal', precision: 12, scale: 2 })
  amount_mxn: number;

  @Column({ type: 'varchar', length: 120, nullable: true })
  reference_number: string | null;

  @Column({ type: 'varchar', length: 20, default: 'none' })
  complement_status: PosCreditComplementStatus;

  @Column({ type: 'varchar', length: 500, nullable: true })
  complement_error: string | null;

  @Column({ type: 'varchar', length: 36 })
  created_by: string;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
