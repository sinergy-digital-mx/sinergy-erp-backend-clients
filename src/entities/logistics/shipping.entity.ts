import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import { RBACTenant } from '../rbac/tenant.entity';
import { User } from '../users/user.entity';
import { Warehouse } from '../warehouse/warehouse.entity';
import { BillingBranch } from '../billing/billing-branch.entity';
import { Truck } from './truck.entity';
import { ShippingStop } from './shipping-stop.entity';
import { ShippingInventoryTransfer } from './shipping-inventory-transfer.entity';

export const SHIPPING_CARGO_KINDS = [
  'order_delivery',
  'inventory_transfer',
  'mixed',
] as const;

export type ShippingCargoKind = (typeof SHIPPING_CARGO_KINDS)[number];

export const SHIPPING_STATUSES = [
  'Creado',
  'En Ruta',
  'Completado',
  'Cancelado',
] as const;

export type ShippingStatus = (typeof SHIPPING_STATUSES)[number];

export const ACTIVE_SHIPPING_STATUSES: ShippingStatus[] = ['Creado', 'En Ruta'];

@Entity('shippings')
@Index('idx_shippings_tenant', ['tenant_id'])
@Index('idx_shippings_status', ['status'])
@Index('idx_shippings_date', ['shipping_date'])
export class Shipping {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => RBACTenant, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'tenant_id' })
  tenant: RBACTenant;

  @Column()
  tenant_id: string;

  /** Folio legible por día: NOV926-LUN-1 (único por organización). */
  @Column({ type: 'varchar', length: 24, nullable: true })
  folio: string | null;

  @Column({ type: 'date' })
  shipping_date: Date;

  @ManyToOne(() => User, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'created_by' })
  creator: User;

  @Column()
  created_by: string;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'edited_by' })
  editor: User | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  edited_by: string | null;

  @ManyToOne(() => User, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'driver_id' })
  driver: User;

  @Column({ type: 'varchar', length: 36 })
  driver_id: string;

  @ManyToOne(() => Truck, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'truck_id' })
  truck: Truck;

  @Column({ type: 'varchar', length: 36 })
  truck_id: string;

  @ManyToOne(() => BillingBranch, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'origin_billing_branch_id' })
  origin_billing_branch: BillingBranch | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  origin_billing_branch_id: string | null;

  /** Legacy: envíos antiguos. El origen de ruta es la sucursal. */
  @ManyToOne(() => Warehouse, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'origin_warehouse_id' })
  origin_warehouse: Warehouse | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  origin_warehouse_id: string | null;

  @Column({ type: 'varchar', length: 30, default: 'Creado' })
  status: ShippingStatus;

  @Column({ type: 'varchar', length: 30, default: 'order_delivery' })
  cargo_kind: ShippingCargoKind;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  distance_km: number | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  carta_porte_uuid: string | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  carta_porte_idccp: string | null;

  @Column({ type: 'longtext', nullable: true })
  carta_porte_xml: string | null;

  @Column({ type: 'timestamp', nullable: true })
  carta_porte_stamped_at: Date | null;

  @Column({ type: 'text', nullable: true })
  carta_porte_error: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 3, nullable: true })
  carta_porte_peso_kg: number | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  carta_porte_environment: 'demo' | 'production' | null;

  /** Bodega empezó a recibir la unidad (Retorno de unidad). */
  @Column({ type: 'timestamp', nullable: true })
  return_started_at: Date | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  return_started_by: string | null;

  /** Cierre en Retorno de unidad: el camión regresó y se aprobaron las entregas. */
  @Column({ type: 'timestamp', nullable: true })
  returned_at: Date | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  returned_by: string | null;

  @Column({ type: 'text', nullable: true })
  return_notes: string | null;

  @OneToMany(() => ShippingStop, (stop) => stop.shipping)
  stops: ShippingStop[];

  @OneToMany(() => ShippingInventoryTransfer, (link) => link.shipping)
  transfer_links: ShippingInventoryTransfer[];

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
