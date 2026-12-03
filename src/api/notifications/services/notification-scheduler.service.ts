import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotificationRule } from '../../../entities/notifications/notification-rule.entity';
import { NOTIFICATIONS_MODULE_CODE } from '../notifications.constants';
import { NotificationRulesService } from './notification-rules.service';

/** Interruptor: NOTIFICATIONS_SCHEDULER_ENABLED=false apaga los envíos programados. */
export function isNotificationsSchedulerEnabled(value = process.env.NOTIFICATIONS_SCHEDULER_ENABLED): boolean {
  const normalized = String(value ?? '').trim().toLowerCase();
  return !['false', '0', 'no', 'off'].includes(normalized);
}

/**
 * Cada 5 minutos revisa las reglas activas de organizaciones con el módulo habilitado.
 * Si ya pasó un horario de hoy (hora local de la regla) que no se ha procesado, lo
 * reclama en la BD y manda los recordatorios. Seguro con varias instancias: el
 * reclamo es un UPDATE condicional y cada envío tiene índice único por horario.
 */
@Injectable()
export class NotificationSchedulerService {
  private readonly logger = new Logger(NotificationSchedulerService.name);
  private running = false;

  constructor(
    @InjectRepository(NotificationRule)
    private readonly ruleRepo: Repository<NotificationRule>,
    private readonly rules: NotificationRulesService,
  ) {}

  @Cron(CronExpression.EVERY_5_MINUTES)
  async tick(): Promise<void> {
    if (!isNotificationsSchedulerEnabled() || this.running) return;
    this.running = true;
    try {
      await this.runDue();
    } catch (error) {
      this.logger.error(`Notificaciones programadas: ${(error as Error)?.message}`);
    } finally {
      this.running = false;
    }
  }

  async runDue(now: Date = new Date()): Promise<void> {
    const rules = await this.ruleRepo
      .createQueryBuilder('r')
      .innerJoin('tenant_modules', 'tm', 'tm.tenant_id = r.tenant_id AND tm.is_enabled = 1')
      .innerJoin('modules', 'm', 'm.id = tm.module_id AND m.code = :code', { code: NOTIFICATIONS_MODULE_CODE })
      .where('r.enabled = 1')
      .getMany();

    for (const rule of rules) {
      try {
        const summary = await this.rules.runScheduled(rule, now);
        if (summary && (summary.contracts || summary.failed)) {
          this.logger.log(
            `Regla "${rule.name}" (${rule.tenant_id}): ${summary.contracts} contratos · ` +
              `${summary.queued} en cola · ${summary.sent} enviados · ${summary.failed} con error · ${summary.skipped} omitidos`,
          );
        }
      } catch (error) {
        this.logger.error(`Regla ${rule.id}: ${(error as Error)?.message}`);
      }
    }
  }
}
