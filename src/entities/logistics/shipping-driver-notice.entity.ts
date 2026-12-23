import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

/** Qué cambió en el viaje del chofer. */
export const DRIVER_NOTICE_KINDS = [
  'stop_removed', // le quitaron una orden
  'stop_added', // le pasaron una orden
  'trip_removed', // el viaje pasó a otro chofer
  'trip_assigned', // recibió un viaje que ya iba en ruta
  'trip_cancelled', // Logística canceló el viaje
] as const;
export type DriverNoticeKind = (typeof DRIVER_NOTICE_KINDS)[number];

/** Aviso para el chofer; sigue pendiente hasta que toca «Enterado». */
@Entity('shipping_driver_notices')
@Index('idx_driver_notices_pending', ['tenant_id', 'driver_id', 'acknowledged_at'])
export class ShippingDriverNotice {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  @Column({ type: 'varchar', length: 36 })
  driver_id: string;

  @Column({ type: 'varchar', length: 36, nullable: true })
  shipping_id: string | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  sales_order_id: string | null;

  @Column({ type: 'varchar', length: 20 })
  kind: DriverNoticeKind;

  @Column({ type: 'varchar', length: 500 })
  message: string;

  @Column({ type: 'varchar', length: 36, nullable: true })
  created_by: string | null;

  @Column({ type: 'timestamp', nullable: true })
  acknowledged_at: Date | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}
