import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

/** Órdenes que cubre una misma factura (remisiones facturadas juntas). Incluye la orden de origen. */
@Entity('electronic_invoice_orders')
@Index('uq_electronic_invoice_order', ['electronic_invoice_id', 'sales_order_id'], { unique: true })
@Index('idx_electronic_invoice_order_sales', ['tenant_id', 'sales_order_id'])
export class ElectronicInvoiceOrder {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  @Column({ type: 'varchar', length: 36 })
  electronic_invoice_id: string;

  @Column({ type: 'varchar', length: 36 })
  sales_order_id: string;

  /** Total de la orden al facturarla. */
  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0 })
  amount: string;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}
