import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { RBACTenant } from '../rbac/tenant.entity';
import { Warehouse } from '../warehouse/warehouse.entity';
import { User } from '../users/user.entity';
import { InventoryAdjustmentStatus } from './inventory-adjustment.enums';
import { InventoryAdjustmentLine } from './inventory-adjustment-line.entity';

/**
 * Ajuste de inventario (AJI-000001): entradas manuales y reclasificaciones
 * de un almacén. Se aplica solo al autorizarlo.
 */
@Entity('inv_s_inventory_adjustments')
@Index('idx_adj_tenant_status', ['tenant_id', 'status'])
@Index('uq_adj_folio', ['tenant_id', 'folio'], { unique: true })
@Index('idx_adj_warehouse', ['warehouse_id'])
@Index('idx_adj_created_at', ['created_at'])
export class InventoryAdjustment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => RBACTenant, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'tenant_id' })
  tenant: RBACTenant;

  @Column()
  tenant_id: string;

  @Column({ length: 20 })
  folio: string;

  @ManyToOne(() => Warehouse, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'warehouse_id' })
  warehouse: Warehouse;

  @Column()
  warehouse_id: string;

  @Column({
    type: 'enum',
    enum: InventoryAdjustmentStatus,
    default: InventoryAdjustmentStatus.DRAFT,
  })
  status: InventoryAdjustmentStatus;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @ManyToOne(() => User, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'created_by' })
  created_by_user: User;

  @Column()
  created_by: string;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;

  @ManyToOne(() => User, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'submitted_by' })
  submitted_by_user: User | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  submitted_by: string | null;

  @Column({ type: 'timestamp', nullable: true })
  submitted_at: Date | null;

  @ManyToOne(() => User, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'authorized_by' })
  authorized_by_user: User | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  authorized_by: string | null;

  @Column({ type: 'timestamp', nullable: true })
  authorized_at: Date | null;

  @Column({ type: 'text', nullable: true })
  authorization_notes: string | null;

  @ManyToOne(() => User, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'rejected_by' })
  rejected_by_user: User | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  rejected_by: string | null;

  @Column({ type: 'timestamp', nullable: true })
  rejected_at: Date | null;

  @Column({ type: 'text', nullable: true })
  rejection_reason: string | null;

  @ManyToOne(() => User, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'cancelled_by' })
  cancelled_by_user: User | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  cancelled_by: string | null;

  @Column({ type: 'timestamp', nullable: true })
  cancelled_at: Date | null;

  @Column({ type: 'text', nullable: true })
  cancellation_reason: string | null;

  @OneToMany(() => InventoryAdjustmentLine, (line) => line.inventory_adjustment)
  lines: InventoryAdjustmentLine[];
}
