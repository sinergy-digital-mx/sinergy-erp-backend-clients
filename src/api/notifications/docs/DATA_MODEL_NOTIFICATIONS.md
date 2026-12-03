# Modelo de datos — Notificaciones

## 2026-12-02 — Tablas iniciales

Migración `1798100000000-create-notifications.ts` (`CreateNotifications1798100000000`, utf8mb4). Corrida el 2026-12-02 en `sinergy_erp_prod` (sistema en pruebas). También registra el módulo `notifications` (Comunicación, "Notificaciones"), `entity_registry.notifications` y los permisos ViewMenu/Read/Create/Update/Delete/Send; no asigna roles ni habilita el módulo a ninguna organización. `down` borra permisos, asignaciones, módulo y tablas.

Entidades: `src/entities/notifications/notification-rule.entity.ts`, `notification-delivery.entity.ts`.

### `notification_rules`

| Columna | Tipo | Nota |
|---|---|---|
| id | varchar(36) PK | uuid |
| tenant_id | varchar(36) FK `rbac_tenants` CASCADE | |
| type | varchar(40) | `payment_reminder` |
| name / description | varchar(150) / text | |
| channels | json | `['whatsapp','email','sms']` |
| enabled | tinyint(1) | 0 por defecto |
| times_per_day | tinyint | 1 o 2 |
| send_times | json | `['10:00','17:00']` (hora local) |
| timezone | varchar(64) | `America/Tijuana` |
| config | json | `{ kinds, min_days_overdue, repeat_every_days }` |
| message_template | text null | null = mensaje sugerido |
| last_run_at | timestamp null | última corrida programada |
| last_slot_key | varchar(20) null | último horario procesado `AAAA-MM-DDTHH:mm` |
| created_by, created_at, updated_at | | |

Índices: `tenant_id`; `(enabled, type)`.

### `notification_deliveries`

| Columna | Tipo | Nota |
|---|---|---|
| id | varchar(36) PK | |
| tenant_id | FK `rbac_tenants` CASCADE | |
| rule_id | FK `notification_rules` SET NULL | null en envíos desde el contrato |
| customer_id | int FK `customers` SET NULL | |
| contract_id | varchar(36) utf8mb4_unicode_ci FK `contracts` SET NULL | misma collation que `contracts.id` |
| channel | varchar(16) | whatsapp / email / sms |
| status | varchar(16) | sent / queued / failed / skipped |
| trigger | varchar(16) | scheduled / manual (palabra reservada: va entre comillas invertidas en SQL) |
| slot_key | varchar(40) | horario `AAAA-MM-DDTHH:mm`, o `manual:…` |
| recipient | varchar(190) null | teléfono o correo usado |
| error_message | varchar(500) null | en español |
| whatsapp_message_id | varchar(36) null | id en `whatsapp_messages` |
| payload | json | cliente, contrato, moneda, totales, cuotas |
| created_by, created_at | | |

Índices: único `(rule_id, customer_id, contract_id, channel, slot_key)` (idempotencia); `(tenant_id, created_at)`, `(tenant_id, status)`, `(tenant_id, contract_id)`, `customer_id`.

Nota: se agregó `contract_id` al índice único (además de lo pedido) porque un cliente con dos contratos vencidos recibe un recordatorio por contrato.
