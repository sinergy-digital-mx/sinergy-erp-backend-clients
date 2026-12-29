import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

/** RE remisión · CN factura de contado · CR factura a crédito · N notificación. Cada una con su consecutivo. */
export const ORDER_DOCUMENT_KINDS = ['RE', 'CN', 'CR', 'N'] as const;
export type OrderDocumentKind = (typeof ORDER_DOCUMENT_KINDS)[number];

/** Documento con el que sale una orden de venta. */
@Entity('order_documents')
@Index('uq_order_documents_number', ['tenant_id', 'kind', 'number', 'sales_order_id'], { unique: true })
@Index('idx_order_documents_order', ['tenant_id', 'sales_order_id'])
export class OrderDocument {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  /** Razón social de su consecutivo. null = el consecutivo de la organización. */
  @Column({ type: 'varchar', length: 36, nullable: true })
  fiscal_configuration_id: string | null;

  @Column({ type: 'varchar', length: 36 })
  sales_order_id: string;

  @Column({ type: 'varchar', length: 2 })
  kind: OrderDocumentKind;

  /** Varias remisiones en una factura comparten número. */
  @Column({ type: 'int', unsigned: true })
  number: number;

  /** CN y CR: su CFDI. Si se cancela, el documento deja de contar. */
  @Column({ type: 'varchar', length: 36, nullable: true })
  electronic_invoice_id: string | null;

  /** El chofer cobra en efectivo al entregar. */
  @Column({ type: 'boolean', default: false })
  collects_cash: boolean;

  /** N de una reposición: la entrega que acompaña. null = la entrega original. */
  @Index('idx_order_documents_redelivery')
  @Column({ type: 'varchar', length: 36, nullable: true })
  redelivery_id: string | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  created_by: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  cancelled_at: Date | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  cancelled_by: string | null;
}
