import { Column, Entity, Index, PrimaryColumn, UpdateDateColumn } from 'typeorm';

/** Cómo se calcula el precio de un producto: presentación del costo, márgenes propios y dependencia de otro producto. */
@Entity('price_update_product_rules')
@Index('price_update_product_rule_unique', ['tenant_id', 'product_id'], { unique: true })
@Index('price_update_product_rule_source_index', ['tenant_id', 'source_product_id'])
export class PriceUpdateProductRule {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  @Column({ type: 'varchar', length: 36 })
  product_id: string;

  /** Presentación en la que compras da el costo: "caja", "doc"… */
  @Column({ type: 'varchar', length: 40, nullable: true })
  cost_unit: string | null;

  /** Cuántas unidades base trae esa presentación. */
  @Column({ type: 'decimal', precision: 12, scale: 4, default: 1 })
  cost_divisor: string;

  /** none = exacto; unit = redondea el precio de la unidad; cost_unit = redondea la caja y luego divide. */
  @Column({ type: 'varchar', length: 12, default: 'cost_unit' })
  rounding: string;

  /** Margen propio por lista: { [price_list_id]: porcentaje }. */
  @Column({ type: 'json', nullable: true })
  margins: Record<string, number> | null;

  /** Listas que copian el precio de otra: { [lista]: lista de la que copia }. */
  @Column({ type: 'json', nullable: true })
  mirrors: Record<string, string> | null;

  /** Producto del que sale el precio (el kilo sale de la caja). */
  @Column({ type: 'varchar', length: 36, nullable: true })
  source_product_id: string | null;

  /** divide | multiply | add */
  @Column({ type: 'varchar', length: 10, nullable: true })
  source_operation: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 4, nullable: true })
  source_value: string | null;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
