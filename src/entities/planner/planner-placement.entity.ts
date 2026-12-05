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
import { RBACTenant } from '../rbac/tenant.entity';
import { SalesOrder } from '../sales-orders/sales-order.entity';

/** Día y orden de armado de una orden. No cambia la fecha tentativa. */
@Entity('planner_placements')
@Index('uq_planner_placements_order', ['tenant_id', 'sales_order_id'], { unique: true })
@Index('idx_planner_placements_day', ['tenant_id', 'planned_date', 'sort_order'])
export class PlannerPlacement {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => RBACTenant, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'tenant_id' })
  tenant: RBACTenant;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  @ManyToOne(() => SalesOrder, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'sales_order_id' })
  sales_order: SalesOrder;

  @Column({ type: 'varchar', length: 36 })
  sales_order_id: string;

  /** Null = sigue en la bandeja, sin día de armado. */
  @Column({ type: 'date', nullable: true })
  planned_date: string | null;

  @Column({ type: 'int', default: 0 })
  sort_order: number;

  /** Envío planeado del día donde va la orden (null = suelta en el día). */
  @Column({ type: 'char', length: 36, nullable: true })
  planner_shipment_id: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
