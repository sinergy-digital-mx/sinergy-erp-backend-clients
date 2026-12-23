import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

/** Producto de interés de un cliente: sale primero al capturar sus órdenes. */
@Entity('customer_products')
@Index('uq_customer_product', ['customer_id', 'product_id'], { unique: true })
@Index('idx_customer_products_tenant', ['tenant_id', 'customer_id'])
export class CustomerProduct {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  @Column({ type: 'int' })
  customer_id: number;

  @Column({ type: 'varchar', length: 36 })
  product_id: string;

  @Column({ type: 'varchar', length: 36, nullable: true })
  created_by: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}
