import { Column, Entity, Index, PrimaryColumn, UpdateDateColumn } from 'typeorm';

/** Foto de costos de un producto dentro de una versión (dos últimas compras, costo base y el base de la vigente). */
@Entity('price_list_version_costs')
@Index('price_list_version_cost_unique', ['version_id', 'product_id'], { unique: true })
export class PriceListVersionCost {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ type: 'varchar', length: 36 })
  version_id: string;

  @Column({ type: 'varchar', length: 36 })
  product_id: string;

  @Column({ type: 'decimal', precision: 16, scale: 4, nullable: true })
  cost_1: string | null;

  @Column({ type: 'decimal', precision: 16, scale: 4, nullable: true })
  cost_2: string | null;

  /** Costo base (por presentación, ver price_update_product_rules) sobre el que se aplica el margen de cada lista. */
  @Column({ type: 'decimal', precision: 16, scale: 4, nullable: true })
  average_cost: string | null;

  /** Costo base capturado a mano: "Actualizar costos" ya no lo recalcula. */
  @Column({ type: 'tinyint', width: 1, default: 0 })
  average_is_manual: boolean;

  @Column({ type: 'decimal', precision: 16, scale: 4, nullable: true })
  previous_average_cost: string | null;

  @Column({ type: 'varchar', length: 60, nullable: true })
  purchase_1_folio: string | null;

  @Column({ type: 'datetime', nullable: true })
  purchase_1_at: string | null;

  @Column({ type: 'varchar', length: 60, nullable: true })
  purchase_2_folio: string | null;

  @Column({ type: 'datetime', nullable: true })
  purchase_2_at: string | null;

  /** Aviso de compras de esa versión: "Posible incremento", "300/350". */
  @Column({ type: 'varchar', length: 160, nullable: true })
  note: string | null;

  /** Copia del costo de Compras (price_update_purchase_costs). Al publicar la versión ya no se mueve. */
  @Column({ type: 'decimal', precision: 16, scale: 4, nullable: true })
  purchase_cost: string | null;

  @Column({ type: 'datetime', nullable: true })
  purchase_cost_at: Date | null;

  /** No está en las listas elegidas: solo aporta el costo de otro (la caja de un kilo). No sale en la hoja. */
  @Column({ type: 'tinyint', width: 1, default: 0 })
  is_reference: boolean;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
