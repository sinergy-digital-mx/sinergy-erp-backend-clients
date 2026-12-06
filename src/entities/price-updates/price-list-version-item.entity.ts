import { Column, Entity, Index, PrimaryColumn, UpdateDateColumn } from 'typeorm';

/** Precio de un producto en una lista y unidad, dentro de una versión. */
@Entity('price_list_version_items')
@Index('price_list_version_item_unique', ['version_id', 'product_id', 'price_list_id', 'product_uom_id'], {
  unique: true,
})
@Index('price_list_version_item_list_index', ['version_id', 'price_list_id'])
export class PriceListVersionItem {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ type: 'varchar', length: 36 })
  version_id: string;

  @Column({ type: 'varchar', length: 36 })
  product_id: string;

  @Column({ type: 'varchar', length: 36 })
  price_list_id: string;

  @Column({ type: 'varchar', length: 36 })
  product_uom_id: string;

  @Column({ type: 'decimal', precision: 16, scale: 4 })
  price: string;

  /** Precio que estaba vigente al crear el borrador (para marcar subidas y bajadas). */
  @Column({ type: 'decimal', precision: 16, scale: 4, nullable: true })
  previous_price: string | null;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
