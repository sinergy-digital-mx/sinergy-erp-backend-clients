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

/**
 * Regla de notificación de una organización (p. ej. recordatorio de pago vencido):
 * canales, horarios (hora local de `timezone`) y configuración propia del tipo.
 */
@Entity('notification_rules')
@Index('idx_notification_rules_tenant', ['tenant_id'])
@Index('idx_notification_rules_enabled', ['enabled', 'type'])
export class NotificationRule {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => RBACTenant, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'tenant_id' })
  tenant: RBACTenant;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  @Column({ type: 'varchar', length: 40 })
  type: string;

  @Column({ type: 'varchar', length: 150 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  /** ['whatsapp' | 'email' | 'sms'] */
  @Column({ type: 'json' })
  channels: string[];

  @Column({ type: 'tinyint', width: 1, default: 0 })
  enabled: boolean;

  @Column({ type: 'tinyint', default: 1 })
  times_per_day: number;

  /** ['HH:mm'] en hora local de la regla. */
  @Column({ type: 'json' })
  send_times: string[];

  @Column({ type: 'varchar', length: 64, default: 'America/Tijuana' })
  timezone: string;

  /** Recordatorio de pago: { kinds, min_days_overdue, repeat_every_days }. */
  @Column({ type: 'json', nullable: true })
  config: Record<string, any> | null;

  /** Mensaje propio; null → texto sugerido. */
  @Column({ type: 'text', nullable: true })
  message_template: string | null;

  @Column({ type: 'timestamp', nullable: true })
  last_run_at: Date | null;

  /** Último horario procesado ('AAAA-MM-DDTHH:mm' local): evita repetir el mismo horario. */
  @Column({ type: 'varchar', length: 20, nullable: true })
  last_slot_key: string | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  created_by: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
