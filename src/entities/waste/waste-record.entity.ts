import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Product } from '../products/product.entity';
import { Warehouse } from '../warehouse/warehouse.entity';
import { UoMCatalog } from '../uom-catalog/uom-catalog.entity';
import { InventoryBatch } from '../purchase-orders/inventory-batch.entity';
import { User } from '../users/user.entity';
import { WasteReason, WasteResolutionStatus, WasteSource } from './waste.enums';

/**
 * Registro de merma: mercancía que no entra (o sale) del inventario vendible.
 * La cantidad va en la UOM base del lote (la misma del kardex).
 */
@Entity('inv_s_waste_records')
@Index('idx_waste_tenant_date', ['tenant_id', 'occurred_at'])
@Index('idx_waste_product', ['tenant_id', 'product_id'])
@Index('idx_waste_batch', ['tenant_id', 'inventory_batch_id'])
@Index('idx_waste_purchase_order', ['tenant_id', 'purchase_order_id'])
@Index('uq_waste_number', ['tenant_id', 'series', 'number'], { unique: true })
export class WasteRecord {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  tenant_id: string;

  /** Consecutivo por organización (folio MER-000001). */
  @Column({ type: 'int' })
  number: number;

  @Column({ length: 20 })
  folio: string;

  /** Clave de la razón social cuando los folios van por razón social; vacío = consecutivo de la organización. */
  @Column({ type: 'varchar', length: 8, default: '' })
  series: string;

  @Column({ type: 'enum', enum: WasteSource })
  source: WasteSource;

  @ManyToOne(() => Product, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'product_id' })
  product: Product;

  @Column()
  product_id: string;

  @ManyToOne(() => InventoryBatch, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'inventory_batch_id' })
  inventory_batch: InventoryBatch | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  inventory_batch_id: string | null;

  @ManyToOne(() => Warehouse, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'warehouse_id' })
  warehouse: Warehouse;

  @Column()
  warehouse_id: string;

  @Column({ type: 'decimal', precision: 12, scale: 3 })
  quantity: number;

  @ManyToOne(() => UoMCatalog, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'uom_id' })
  uom: UoMCatalog;

  @Column()
  uom_id: string;

  /** Costo unitario MXN congelado al registrar (mismo criterio que el kardex). */
  @Column({ type: 'decimal', precision: 16, scale: 4, nullable: true })
  unit_cost: number | null;

  @Column({ type: 'decimal', precision: 16, scale: 2, nullable: true })
  total_cost: number | null;

  @Column({ type: 'enum', enum: WasteReason })
  reason: WasteReason;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  /** Foto o documento de evidencia (URL). Opcional. */
  @Column({ type: 'varchar', length: 500, nullable: true })
  evidence_url: string | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  purchase_order_id: string | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  purchase_order_detail_id: string | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  purchase_order_reception_id: string | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  vendor_id: string | null;

  /** Solo mermas ligadas a compra: qué resolvió el proveedor. */
  @Column({ type: 'enum', enum: WasteResolutionStatus, nullable: true })
  resolution_status: WasteResolutionStatus | null;

  @Column({ type: 'date', nullable: true })
  resolution_date: string | null;

  @Column({ type: 'text', nullable: true })
  resolution_notes: string | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  resolved_by: string | null;

  @Column({ type: 'timestamp' })
  occurred_at: Date;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'created_by' })
  created_by_user: User | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  created_by: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
