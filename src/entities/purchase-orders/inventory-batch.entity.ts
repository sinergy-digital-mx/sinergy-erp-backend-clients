import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  Index,
} from 'typeorm';
import { RBACTenant } from '../rbac/tenant.entity';
import { Warehouse } from '../warehouse/warehouse.entity';
import { Product } from '../products/product.entity';
import { UoMCatalog } from '../uom-catalog/uom-catalog.entity';
import { PurchaseOrderBatch } from './purchase-order-batch.entity';
import { PurchaseOrderBatchDetail } from './purchase-order-batch-detail.entity';

@Entity('inv_s_batches')
@Index('idx_tenant', ['tenant_id'])
@Index('idx_warehouse', ['warehouse_id'])
@Index('idx_product', ['product_id'])
@Index('idx_batch_number', ['batch_number'])
@Index('idx_purchase_order', ['purchase_order_batch_id'])
@Index('uq_batch_number', ['tenant_id', 'batch_number'], { unique: true })
export class InventoryBatch {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => RBACTenant, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'tenant_id' })
  tenant: RBACTenant;

  @Column()
  tenant_id: string;

  @Column({ length: 50 })
  batch_number: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  source_tag_identifier: string | null;

  @Column({ type: 'varchar', length: 30, nullable: true })
  pedimento_number: string | null;

  @Column({ type: 'json', nullable: true })
  pedimento_entries: Array<{
    number: string | null;
    date: string | null;
    customs: string | null;
    vendor: string | null;
    raw: string;
  }> | null;

  /**
   * Tamaño opcional del lote (p. ej. 8 o 12).
   * Independiente de uom_id (existencia: PT, ft², pza).
   */
  @Column({ type: 'decimal', precision: 12, scale: 3, nullable: true })
  measure: number | null;

  /** Unidad del tamaño (Foot, PIES, …). No es la UOM de la OC ni del inventario. */
  @ManyToOne(() => UoMCatalog, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'measure_uom_id' })
  measure_uom: UoMCatalog | null;

  @Column({ nullable: true })
  measure_uom_id: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  photo: string | null;

  @ManyToOne(() => Warehouse, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'warehouse_id' })
  warehouse: Warehouse;

  @Column()
  warehouse_id: string;

  @ManyToOne(() => Product, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'product_id' })
  product: Product;

  @Column()
  product_id: string;

  @ManyToOne(() => UoMCatalog, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'uom_id' })
  uom: UoMCatalog;

  @Column()
  uom_id: string;

  /** Quantity received at creation time — never changes */
  @Column({ type: 'decimal', precision: 12, scale: 3 })
  initial_quantity: number;

  /** Current available quantity — decremented as stock is consumed/transferred */
  @Column({ type: 'decimal', precision: 12, scale: 3 })
  available_quantity: number;

  @ManyToOne(() => PurchaseOrderBatch, (po) => po.batches, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'purchase_order_batch_id' })
  purchase_order_batch: PurchaseOrderBatch;

  @Column({ nullable: true })
  purchase_order_batch_id: string;

  @ManyToOne(() => PurchaseOrderBatchDetail, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'purchase_order_detail_id' })
  purchase_order_detail: PurchaseOrderBatchDetail;

  @Column({ nullable: true })
  purchase_order_detail_id: string;

  /** Lote origen cuando este lote se creó por transferencia parcial */
  @ManyToOne(() => InventoryBatch, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'transferred_from_batch_id' })
  transferred_from_batch: InventoryBatch | null;

  @Column({ nullable: true })
  transferred_from_batch_id: string | null;

  /**
   * Costo unitario MXN del lote cuando no viene de una orden de compra
   * (lotes creados por ajuste de inventario). Con OC se sigue leyendo de la línea de OC.
   */
  @Column({ type: 'decimal', precision: 16, scale: 4, nullable: true })
  unit_cost_mxn: number | null;

  @Column()
  created_by: string;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}
