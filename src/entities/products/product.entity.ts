import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import { RBACTenant } from '../rbac/tenant.entity';
import { Category } from '../categories/category.entity';
import { Subcategory } from '../categories/subcategory.entity';
import { ProductItemKind } from './product-item-kind.enum';

@Entity('products')
@Index('UQ_products_tenant_sku', ['tenant_id', 'sku'], { unique: true })
@Index('UQ_products_tenant_external_sku', ['tenant_id', 'external_sku'], { unique: true })
@Index('IDX_products_tenant_id', ['tenant_id'])
@Index('IDX_products_sku', ['sku'])
@Index('IDX_products_external_sku', ['external_sku'])
@Index('IDX_products_category_id', ['category_id'])
@Index('IDX_products_subcategory_id', ['subcategory_id'])
@Index('IDX_products_tenant_category', ['tenant_id', 'category_id'])
@Index('IDX_products_tenant_subcategory', ['tenant_id', 'subcategory_id'])
@Index('IDX_products_tenant_item_kind', ['tenant_id', 'item_kind'])
export class Product {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => RBACTenant, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'tenant_id' })
  tenant: RBACTenant;

  @Column()
  tenant_id: string;

  @Column({ length: 255 })
  sku: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  external_sku: string | null;

  @Column({ length: 255 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  photo: string | null;

  @Column({ default: true })
  is_active: boolean;

  /** "Sobre pedido": se maneja rara vez y se compra cuando el cliente lo pide (avisa a Compras). */
  @Column({ type: 'boolean', default: false })
  is_special_order: boolean;

  @Column({ type: 'varchar', length: 16, default: ProductItemKind.Goods })
  item_kind: ProductItemKind;

  @ManyToOne(() => Category, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'category_id' })
  category: Category | null;

  @Column({ nullable: true })
  category_id: string | null;

  @ManyToOne(() => Subcategory, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'subcategory_id' })
  subcategory: Subcategory | null;

  @Column({ nullable: true })
  subcategory_id: string | null;

  @Column({ type: 'varchar', length: 8, nullable: true })
  sat_clave: string | null;

  /** Descripción para la factura (CFDI). Vacía = se factura con el nombre del producto. */
  @Column({ type: 'varchar', length: 1000, nullable: true })
  invoice_description: string | null;

  /** Se vende por medida (p. ej. covers): en el POS se elige la medida y se cobra precio × medida. */
  @Column({ type: 'boolean', default: false })
  sells_by_measure: boolean;

  /** Se pesa en el punto de venta: al agregarlo en kilos el POS abre "Pesar" (báscula o a mano). */
  @Column({ type: 'boolean', default: false })
  sells_by_weight: boolean;

  /** Medidas habilitadas para vender (en la unidad base del producto, p. ej. pies): [2, 4, 6]. */
  @Column({ type: 'json', nullable: true })
  measure_options: number[] | null;

  /** Lista de flete activada en el producto (submódulo Flete). NULL = no se le puede cobrar flete. */
  @Column({ type: 'varchar', length: 36, nullable: true })
  freight_list_id: string | null;

  /** Margen objetivo (%) sobre el costo promedio; pestaña "Análisis" del catálogo. NULL = sin definir. */
  @Column({
    type: 'decimal',
    precision: 6,
    scale: 2,
    nullable: true,
    transformer: {
      to: (value: number | null | undefined) => value,
      from: (value: string | null) => (value == null ? null : Number(value)),
    },
  })
  target_margin_percent: number | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
