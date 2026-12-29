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
import { InventoryAdjustment } from './inventory-adjustment.entity';
import { InventoryBatch } from '../purchase-orders/inventory-batch.entity';
import { Product } from '../products/product.entity';
import { UoMCatalog } from '../uom-catalog/uom-catalog.entity';
import {
  InventoryAdjustmentLineType,
  InventoryAdjustmentReason,
} from './inventory-adjustment.enums';

/**
 * Renglón del ajuste.
 * - Reclasificación: sale `source_quantity` del lote origen y entra `quantity` del producto destino.
 *   El valor que sale pasa completo al lote nuevo.
 * - Entrada manual: entra `quantity` con el costo capturado.
 */
@Entity('inv_s_inventory_adjustment_lines')
@Index('idx_adj_line_adjustment', ['inventory_adjustment_id'])
@Index('idx_adj_line_source_batch', ['source_batch_id'])
@Index('idx_adj_line_created_batch', ['created_batch_id'])
export class InventoryAdjustmentLine {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => InventoryAdjustment, (adjustment) => adjustment.lines, {
    onDelete: 'CASCADE',
    nullable: false,
  })
  @JoinColumn({ name: 'inventory_adjustment_id' })
  inventory_adjustment: InventoryAdjustment;

  @Column()
  inventory_adjustment_id: string;

  @Column({ type: 'enum', enum: InventoryAdjustmentLineType })
  line_type: InventoryAdjustmentLineType;

  @Column({ type: 'enum', enum: InventoryAdjustmentReason })
  reason: InventoryAdjustmentReason;

  @Column({ type: 'varchar', length: 500, nullable: true })
  notes: string | null;

  /** Solo reclasificación: lote del que sale la existencia. */
  @ManyToOne(() => InventoryBatch, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'source_batch_id' })
  source_batch: InventoryBatch | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  source_batch_id: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 3, nullable: true })
  source_quantity: number | null;

  /** Producto y unidad que entran (lote nuevo). */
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

  @Column({ type: 'decimal', precision: 12, scale: 3 })
  quantity: number;

  /** Entrada manual: costo capturado. Reclasificación: costo heredado (se fija al autorizar). */
  @Column({ type: 'decimal', precision: 16, scale: 4, nullable: true })
  unit_cost_mxn: number | null;

  /** Llave S3 de la foto de evidencia (opcional). */
  @Column({ type: 'varchar', length: 500, nullable: true })
  evidence_photo: string | null;

  /** Lote creado al autorizar. */
  @ManyToOne(() => InventoryBatch, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'created_batch_id' })
  created_batch: InventoryBatch | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  created_batch_id: string | null;

  /** Existencia del lote origen antes y después de aplicar (auditoría). */
  @Column({ type: 'decimal', precision: 12, scale: 3, nullable: true })
  source_quantity_before_post: number | null;

  @Column({ type: 'decimal', precision: 12, scale: 3, nullable: true })
  source_quantity_after_post: number | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
