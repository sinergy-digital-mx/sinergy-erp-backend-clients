import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

/** approval = espera autorización · ready = lista para timbrar. */
export type CreditNoteRequestStatus = 'approval' | 'ready' | 'rejected' | 'discarded' | 'stamped';
/** return = lo confirmó Almacén en el retorno · claim = reclamo o diferencia que captura cobranza. */
export type CreditNoteOrigin = 'return' | 'claim';

/** Renglón de la nota: siempre sale de un producto de la factura. */
export interface CreditNoteLine {
  /** Posición del producto en la factura. */
  concept: number;
  description: string;
  unit: string;
  quantity: number;
  /** Solo si se corrigió el precio: el precio correcto, sin impuestos. */
  unit_price: number | null;
  base: number;
  tax: number;
  total: number;
}

@Entity('credit_note_requests')
@Index('idx_credit_note_request_status', ['tenant_id', 'status'])
@Index('idx_credit_note_request_invoice', ['invoice_id'])
@Index('idx_credit_note_request_note', ['credit_note_id'])
export class CreditNoteRequest {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  @Column({ type: 'int' })
  customer_id: number;

  /** Factura que se corrige. */
  @Column({ type: 'varchar', length: 36 })
  invoice_id: string;

  @Column({ type: 'varchar', length: 36 })
  sales_order_id: string;

  @Column({ type: 'varchar', length: 12 })
  origin: CreditNoteOrigin;

  @Column({ type: 'varchar', length: 20 })
  reason_code: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  notes: string | null;

  @Column({ type: 'varchar', length: 12 })
  status: CreditNoteRequestStatus;

  /** Con impuestos. */
  @Column({ type: 'decimal', precision: 14, scale: 2 })
  amount: number;

  @Column({ type: 'varchar', length: 3, default: 'MXN' })
  currency: string;

  @Column({ type: 'json' })
  lines: CreditNoteLine[];

  /** Nota timbrada. */
  @Column({ type: 'varchar', length: 36, nullable: true })
  credit_note_id: string | null;

  @Column({ type: 'varchar', length: 36 })
  requested_by: string;

  @Column({ type: 'varchar', length: 36, nullable: true })
  approved_by: string | null;

  @Column({ type: 'datetime', nullable: true })
  approved_at: Date | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  resolution_note: string | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  stamped_by: string | null;

  @Column({ type: 'datetime', nullable: true })
  stamped_at: Date | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}
