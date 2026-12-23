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
import { ShippingStop } from './shipping-stop.entity';
import type { StopDeliveryReason } from './shipping-stop.entity';

/** Estado del registro de merma de lo devuelto en mal estado. */
export const STOP_LINE_PENDING_ACTIONS = ['redeliver', 'drop'] as const;
export type ShippingStopLinePendingAction = (typeof STOP_LINE_PENDING_ACTIONS)[number];
export type ShippingStopLineWasteStatus = 'pending' | 'registered';

/**
 * Cantidades por línea de OV dentro de una parada (unidad de venta de la línea).
 * reported_* = pre-reporte del chofer · delivered/returned_* = lo que aprobó el operador.
 */
@Entity('shipping_stop_lines')
@Index('idx_shipping_stop_lines_tenant', ['tenant_id'])
@Index('uq_shipping_stop_lines_detail', ['shipping_stop_id', 'sales_order_detail_id'], { unique: true })
export class ShippingStopLine {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  @ManyToOne(() => ShippingStop, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'shipping_stop_id' })
  shipping_stop: ShippingStop;

  @Column({ type: 'varchar', length: 36 })
  shipping_stop_id: string;

  @Column({ type: 'varchar', length: 36 })
  sales_order_detail_id: string;

  @Column({ type: 'varchar', length: 36, nullable: true })
  product_id: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 3, default: 0 })
  ordered_quantity: number;

  @Column({ type: 'decimal', precision: 12, scale: 3, nullable: true })
  reported_delivered_quantity: number | null;

  @Column({ type: 'decimal', precision: 12, scale: 3, nullable: true })
  reported_returned_quantity: number | null;

  /** Por qué regresa lo que no se entregó de este producto. */
  @Column({ type: 'varchar', length: 30, nullable: true })
  reported_reason: StopDeliveryReason | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  reported_notes: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 3, nullable: true })
  delivered_quantity: number | null;

  @Column({ type: 'decimal', precision: 12, scale: 3, nullable: true })
  returned_good_quantity: number | null;

  @Column({ type: 'decimal', precision: 12, scale: 3, nullable: true })
  returned_damaged_quantity: number | null;

  /** Por qué no se entregó completo, según quien revisó el retorno (el del chofer no se toca). */
  @Column({ type: 'varchar', length: 30, nullable: true })
  approved_reason: StopDeliveryReason | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  approved_notes: string | null;

  /** Qué pasa con lo que no se entregó: se repone en otra entrega o ya no lo quiere. */
  @Column({ type: 'varchar', length: 12, nullable: true })
  pending_action: ShippingStopLinePendingAction | null;

  /** Cantidad (unidad de venta) que ya regresó al inventario al cerrar. */
  @Column({ type: 'decimal', precision: 12, scale: 3, default: 0 })
  restocked_quantity: number;

  @Column({ type: 'varchar', length: 20, nullable: true })
  waste_status: ShippingStopLineWasteStatus | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  waste_reference_id: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
