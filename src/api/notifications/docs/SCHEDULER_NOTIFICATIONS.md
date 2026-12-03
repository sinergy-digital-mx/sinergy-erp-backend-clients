# Scheduler — Notificaciones

## 2026-12-02 — Envío programado de recordatorios

`NotificationSchedulerService` (`@Cron` cada 5 minutos, `@nestjs/schedule` ya registrado en `RBACModule`).

1. Toma las reglas `enabled = 1` de organizaciones con el módulo `notifications` habilitado (`tenant_modules.is_enabled = 1`).
2. Con la hora local de la regla (`timezone`, por defecto `America/Tijuana`) calcula el último horario de hoy que ya pasó (`latestDueSlot`). Si el servidor estuvo apagado en dos horarios, solo se toma el más reciente.
3. Si ese horario es posterior a `last_slot_key`, lo **reclama** con un `UPDATE … WHERE last_slot_key IS NULL OR last_slot_key < :slot`. Solo la instancia que logra el UPDATE envía.
4. Por cada cliente · contrato · canal revisa la repetición: con un envío programado previo (`sent`/`queued`) de la misma regla, se vuelve a mandar el mismo día (otro horario) o cuando pasaron `repeat_every_days` días.
5. Antes de mandar inserta el envío en `notification_deliveries`; el índice único `(rule_id, customer_id, contract_id, channel, slot_key)` impide duplicados aunque corran varias instancias.
6. Actualiza `last_run_at` y deja log con el resumen.

Al crear o activar una regla (o cambiar sus horarios) `last_slot_key` se fija al horario de hoy que ya pasó: no se manda de golpe, empieza en el siguiente horario.

**Interruptor**: `NOTIFICATIONS_SCHEDULER_ENABLED=false` (o `0`/`no`/`off`) apaga los envíos programados. Sin la variable queda encendido. Los envíos manuales no dependen de él.

Pruebas: `utils/notification-schedule.util.spec.ts` (horarios recomendados, horarios propios, zona horaria, clave de horario, repetición, interruptor).
