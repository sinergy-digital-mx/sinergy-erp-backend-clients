import { Column, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

/** Preferencias de una vista por usuario (p. ej. colores de la lista de órdenes). */
@Entity('user_view_settings')
@Index('uq_user_view_settings', ['tenant_id', 'user_id', 'view_key'], { unique: true })
export class UserViewSetting {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  @Column({ type: 'varchar', length: 36 })
  user_id: string;

  @Column({ type: 'varchar', length: 60 })
  view_key: string;

  @Column({ type: 'json' })
  settings: Record<string, unknown>;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
