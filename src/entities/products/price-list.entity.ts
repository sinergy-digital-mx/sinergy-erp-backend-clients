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

@Entity('product_price_lists')
@Index('tenant_name_index', ['tenant_id', 'name'], { unique: true })
@Index('tenant_index', ['tenant_id'])
export class PriceList {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => RBACTenant, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'tenant_id' })
  tenant: RBACTenant;

  @Column()
  tenant_id: string;

  @Column({ length: 255 })
  name: string;

  @Column({ type: 'int', nullable: true })
  list_number: number | null;

  @Column({ type: 'decimal', precision: 6, scale: 2, nullable: true })
  margin_percent: number | null;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ default: true })
  is_active: boolean;

  /**
   * Razón social de la lista. NULL = aplica a todas (lo de siempre). Con valor, sus precios solo
   * salen al vender con esa razón social (submódulo «Listas por razón social»).
   */
  @Column({ type: 'varchar', length: 36, nullable: true })
  fiscal_configuration_id: string | null;

  /**
   * Sucursal de la lista. NULL = todas (lo de siempre). Con valor, la lista solo sale en el punto de
   * venta de esa sucursal y va primero (submódulo «Listas por sucursal»).
   */
  @Column({ type: 'varchar', length: 36, nullable: true })
  billing_branch_id: string | null;

  /** Precio de referencia de los márgenes. Una sola lista a la vez. */
  @Column({ default: false })
  is_margin_default: boolean;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
