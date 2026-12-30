import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

/** Comprobante que un proveedor le facturó a la razón social, bajado del SAT. */
@Entity('sat_received_invoices')
@Index('UQ_sat_received_uuid', ['fiscal_configuration_id', 'uuid'], { unique: true })
@Index('idx_sat_received_date', ['fiscal_configuration_id', 'date'])
export class ReceivedInvoice {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  @Column({ type: 'varchar', length: 36 })
  fiscal_configuration_id: string;

  @Column({ type: 'varchar', length: 36 })
  uuid: string;

  /** Tipo del SAT: I factura, E nota de crédito, P complemento de pago, T traslado, N nómina. */
  @Column({ type: 'char', length: 1 })
  type: string;

  @Column({ type: 'date' })
  date: string;

  @Column({ type: 'varchar', length: 60, nullable: true })
  folio: string | null;

  @Column({ type: 'varchar', length: 20 })
  rfc: string;

  @Column({ type: 'varchar', length: 200 })
  name: string;

  @Column({ type: 'varchar', length: 200, nullable: true })
  description: string | null;

  /** PUE = pagada al facturar; PPD = se paga después. */
  @Column({ type: 'char', length: 3, nullable: true })
  payment_method: string | null;

  @Column({ type: 'char', length: 3, default: 'MXN' })
  currency: string;

  /** En la moneda de la factura. */
  @Column({ type: 'decimal', precision: 16, scale: 2, default: 0 })
  total: number;

  @Column({ type: 'mediumtext', select: false })
  xml: string;

  @Column({ type: 'datetime', nullable: true })
  cancelled_at: Date | null;

  /** Alguien decidió que no es un gasto por registrar. */
  @Column({ type: 'datetime', nullable: true })
  dismissed_at: Date | null;

  /** Compra a la que corresponde, si su XML se subió ahí. */
  @Index('idx_sat_received_purchase')
  @Column({ type: 'varchar', length: 36, nullable: true })
  purchase_order_id: string | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  purchase_order_document_id: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}
