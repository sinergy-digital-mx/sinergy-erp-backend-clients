import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../users/user.entity';

/** Línea de una recepción (cantidades en la UOM de la línea de la OC). */
export interface PurchaseOrderReceptionLine {
  line_item_id: string;
  product_id: string;
  product_name: string | null;
  uom_name: string | null;
  ordered_quantity: number;
  previously_received_quantity: number;
  /** Lo que llegó físicamente (incluye la merma). */
  received_quantity: number;
  /** Parte de lo recibido que se rechazó como merma. */
  rejected_quantity: number;
  /** Bueno = recibido - merma. Es lo que queda vendible. */
  accepted_quantity: number;
  /** Lo que faltó contra lo pedido tras esta recepción. */
  shortage_quantity: number;
  rejection_reason: string | null;
  rejection_notes: string | null;
  batch_numbers: string[];
}

export type PurchaseOrderReceptionType = 'complete' | 'partial';

/**
 * Bitácora de cada recepción de una OC: completa o parcial,
 * motivo del faltante y merma por línea.
 */
@Entity('inv_s_purchase_order_receptions')
@Index('idx_po_reception_order', ['tenant_id', 'purchase_order_id'])
export class PurchaseOrderReception {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  tenant_id: string;

  @Column({ type: 'varchar', length: 36 })
  purchase_order_id: string;

  /** Consecutivo dentro de la OC (1, 2, 3…). */
  @Column({ type: 'int' })
  reception_number: number;

  @Column({ type: 'varchar', length: 20 })
  reception_type: PurchaseOrderReceptionType;

  @Column({ type: 'text', nullable: true })
  shortage_reason: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'decimal', precision: 14, scale: 3, default: 0 })
  total_received: number;

  @Column({ type: 'decimal', precision: 14, scale: 3, default: 0 })
  total_rejected: number;

  @Column({ type: 'decimal', precision: 14, scale: 3, default: 0 })
  total_shortage: number;

  @Column({ type: 'json' })
  lines: PurchaseOrderReceptionLine[];

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'created_by' })
  created_by_user: User | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  created_by: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}
