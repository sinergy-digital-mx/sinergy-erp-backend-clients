import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

/** Último costo que dio Compras de un producto, por presentación. Vive fuera de las versiones. */
@Entity('price_update_purchase_costs')
@Index('price_update_purchase_cost_unique', ['tenant_id', 'product_id'], { unique: true })
export class PriceUpdatePurchaseCost {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  @Column({ type: 'varchar', length: 36 })
  product_id: string;

  @Column({ type: 'decimal', precision: 16, scale: 4 })
  cost: string;

  @Column({ type: 'decimal', precision: 16, scale: 4, nullable: true })
  previous_cost: string | null;

  /** "Méndez", "300/350", "Posible incremento". */
  @Column({ type: 'varchar', length: 160, nullable: true })
  note: string | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  updated_by: string | null;

  @Column({ type: 'datetime' })
  updated_at: Date;
}

/** Historial de lo que ha capturado Compras. */
@Entity('price_update_purchase_cost_logs')
@Index('price_update_purchase_cost_log_index', ['tenant_id', 'product_id', 'created_at'])
export class PriceUpdatePurchaseCostLog {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  @Column({ type: 'varchar', length: 36 })
  product_id: string;

  @Column({ type: 'decimal', precision: 16, scale: 4 })
  cost: string;

  @Column({ type: 'varchar', length: 160, nullable: true })
  note: string | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  created_by: string | null;

  @Column({ type: 'datetime' })
  created_at: Date;
}
