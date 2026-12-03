import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { RBACTenant } from '../rbac/tenant.entity';
import { NotificationRule } from './notification-rule.entity';

/**
 * Bitácora de envíos de notificaciones (uno por cliente · contrato · canal).
 * El índice único (regla, cliente, contrato, canal, horario) hace idempotentes los
 * envíos programados aunque corran varias instancias de la app.
 */
@Entity('notification_deliveries')
@Index('idx_notification_deliveries_tenant_created', ['tenant_id', 'created_at'])
@Index('idx_notification_deliveries_tenant_status', ['tenant_id', 'status'])
@Index('idx_notification_deliveries_contract', ['tenant_id', 'contract_id'])
@Index('uq_notification_deliveries_slot', ['rule_id', 'customer_id', 'contract_id', 'channel', 'slot_key'], {
  unique: true,
})
export class NotificationDelivery {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => RBACTenant, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'tenant_id' })
  tenant: RBACTenant;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  @ManyToOne(() => NotificationRule, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'rule_id' })
  rule: NotificationRule | null;

  /** null en envíos manuales desde el contrato. */
  @Column({ type: 'varchar', length: 36, nullable: true })
  rule_id: string | null;

  @Column({ type: 'int', nullable: true })
  customer_id: number | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  contract_id: string | null;

  @Column({ type: 'varchar', length: 16 })
  channel: string;

  /** sent | queued | failed | skipped */
  @Column({ type: 'varchar', length: 16, default: 'queued' })
  status: string;

  /** scheduled | manual */
  @Column({ type: 'varchar', length: 16, default: 'scheduled' })
  trigger: string;

  /** Horario local 'AAAA-MM-DDTHH:mm' (programados) o 'manual:…'. */
  @Column({ type: 'varchar', length: 40 })
  slot_key: string;

  @Column({ type: 'varchar', length: 190, nullable: true })
  recipient: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  error_message: string | null;

  /** id del registro en whatsapp_messages (no el de WAHA). */
  @Column({ type: 'varchar', length: 36, nullable: true })
  whatsapp_message_id: string | null;

  /** Resumen: cliente, contrato, cuotas, montos, moneda. */
  @Column({ type: 'json', nullable: true })
  payload: Record<string, any> | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  created_by: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}
