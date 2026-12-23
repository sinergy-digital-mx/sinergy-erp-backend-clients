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
import { SalesOrder } from '../sales-orders/sales-order.entity';
import { CustomerAddress } from '../customers/customer-address.entity';
import { Shipping } from './shipping.entity';

export type LocationStatus = 'ok' | 'without_location';

/** Resultado de una entrega (pre-reporte del chofer o aprobación del operador). */
export const STOP_DELIVERY_STATUSES = ['delivered', 'partial', 'not_delivered'] as const;
export type StopDeliveryStatus = (typeof STOP_DELIVERY_STATUSES)[number];

/** Motivo cuando la entrega es parcial o no se entregó. */
export const STOP_DELIVERY_REASONS = [
  'customer_rejected_good', // el cliente ya no lo quiere; producto en buen estado
  'damaged', // producto en mal estado (merma)
  'missing', // no venía en la unidad
  'customer_absent', // cerrado o no había quién recibiera
  'other', // otro motivo (nota obligatoria)
] as const;
export type StopDeliveryReason = (typeof STOP_DELIVERY_REASONS)[number];

@Entity('shipping_stops')
@Index('idx_shipping_stops_tenant', ['tenant_id'])
@Index('idx_shipping_stops_shipping', ['shipping_id'])
@Index('idx_shipping_stops_sales_order', ['tenant_id', 'sales_order_id'])
export class ShippingStop {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => RBACTenant, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'tenant_id' })
  tenant: RBACTenant;

  @Column()
  tenant_id: string;

  @ManyToOne(() => Shipping, (shipping) => shipping.stops, {
    onDelete: 'CASCADE',
    nullable: false,
  })
  @JoinColumn({ name: 'shipping_id' })
  shipping: Shipping;

  @Column()
  shipping_id: string;

  @ManyToOne(() => SalesOrder, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'sales_order_id' })
  sales_order: SalesOrder;

  @Column()
  sales_order_id: string;

  @Column({ type: 'int' })
  stop_sequence: number;

  /** Reposición que lleva esta parada (null = la entrega original de la orden). */
  @Column({ type: 'varchar', length: 36, nullable: true })
  redelivery_id: string | null;

  /** 1 → OSV-000126-R1. */
  @Column({ type: 'int', nullable: true })
  redelivery_number: number | null;

  @ManyToOne(() => CustomerAddress, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'customer_address_id' })
  customer_address: CustomerAddress | null;

  @Column({ type: 'int', nullable: true })
  customer_address_id: number | null;

  @Column({ type: 'varchar', length: 30, default: 'without_location' })
  location_status: LocationStatus;

  @Column({ type: 'decimal', precision: 10, scale: 6, nullable: true })
  delivery_latitude: number | null;

  @Column({ type: 'decimal', precision: 10, scale: 6, nullable: true })
  delivery_longitude: number | null;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  distance_from_previous_km: number | null;

  /** El chofer tocó «Iniciar entrega»; mientras tanto Logística no la puede mover. */
  @Column({ type: 'timestamp', nullable: true })
  delivery_started_at: Date | null;

  // ---- Pre-reporte del chofer (pendiente de aprobación) ----
  @Column({ type: 'varchar', length: 20, nullable: true })
  delivery_status: StopDeliveryStatus | null;

  @Column({ type: 'varchar', length: 30, nullable: true })
  delivery_reason: StopDeliveryReason | null;

  @Column({ type: 'text', nullable: true })
  delivery_notes: string | null;

  /** Quién recibió la mercancía. */
  @Column({ type: 'varchar', length: 120, nullable: true })
  delivery_receiver_name: string | null;

  /** Clave S3 de la foto de evidencia. */
  @Column({ type: 'varchar', length: 500, nullable: true })
  delivery_photo: string | null;

  /** Clave S3 de la firma (PNG). */
  @Column({ type: 'varchar', length: 500, nullable: true })
  delivery_signature: string | null;

  @Column({ type: 'timestamp', nullable: true })
  delivery_reported_at: Date | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  delivery_reported_by: string | null;

  // ---- Aprobación del operador (Retorno de unidad) ----
  @Column({ type: 'varchar', length: 20, nullable: true })
  approved_status: StopDeliveryStatus | null;

  @Column({ type: 'text', nullable: true })
  approval_notes: string | null;

  @Column({ type: 'timestamp', nullable: true })
  approved_at: Date | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  approved_by: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
