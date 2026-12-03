# API — Notificaciones (`/api/tenant/notifications`)

## 2026-12-02 — Módulo inicial: recordatorios de pago vencido

Nuevo módulo `notifications` (categoría Comunicación). Reglas por organización que mandan a cada cliente con cuotas vencidas un recordatorio con el total a pagar hoy (incluye interés moratorio), por WhatsApp (imagen + texto) y/o correo (HTML con la imagen en línea). Se envían solas en el horario de la regla (ver [SCHEDULER_NOTIFICATIONS.md](./SCHEDULER_NOTIFICATIONS.md)) o manualmente (a todos, o desde el contrato). SMS se acepta en el modelo pero aún no envía (queda `skipped`, "Próximamente"). Modelo de datos: [DATA_MODEL_NOTIFICATIONS.md](./DATA_MODEL_NOTIFICATIONS.md).

## Permisos

Entidad `notifications` · módulo `notifications`. Acciones: `ViewMenu`, `Read`, `Create`, `Update`, `Delete` y `Send` (envío manual). La migración no asigna roles; a Divino se le habilitó el módulo y su rol Admin recibió las 6 acciones (2026-12-02).

## Endpoints

| Método | Ruta | Permiso | Qué hace |
|---|---|---|---|
| GET | `/defaults` | Read | Tipos, horarios recomendados (1 → 10:00; 2 → 10:00 y 17:00), config por defecto, mensaje sugerido y variables |
| GET | `/rules` | Read | Reglas de la organización (`schedule_summary`: "2 veces al día · 10:00 y 17:00") |
| POST | `/rules/preview` | Read | Vista previa con la configuración del editor sin guardar (no envía) |
| GET | `/rules/:id` | Read | Una regla |
| POST | `/rules` | Create | Crear regla |
| PATCH | `/rules/:id` | Update | Editar / activar / desactivar |
| DELETE | `/rules/:id` | Delete | Eliminar (el historial queda con `rule_id` null) |
| GET | `/rules/:id/preview?include_image=true` | Read | Quién lo recibiría hoy: clientes, contratos, cuotas, totales por moneda, sin teléfono/correo, mensaje e imagen de ejemplo (data URI) y hasta 100 destinatarios. **No envía** |
| POST | `/rules/:id/send-now` | Send | Enviar ahora a todos los vencidos (ignora horario y repetición). Responde `{ customers, contracts, sent, queued, failed, skipped, duplicate }` |
| GET | `/deliveries` | Read | Historial paginado. Filtros: `rule_id`, `contract_id`, `channel`, `status`, `trigger`, `search` (cliente, contrato o destino), `page`, `limit` (≤100) |
| GET | `/payment-reminders/contracts/:contractId` | Send | Datos para el diálogo del contrato: cliente, teléfono, correo, cuotas, total, mensaje sugerido, `whatsapp_connected` |
| POST | `/payment-reminders/contracts/:contractId/send` | Send | Recordatorio manual de un contrato. Body `{ channels?, phone?, email?, message?, kinds? }` (por defecto WhatsApp). Responde `{ results: [{ channel, status, error_message, recipient }] }` |

Cuerpo de regla: `{ type: 'payment_reminder', name, description?, channels: ['whatsapp'|'email'|'sms'], enabled, times_per_day: 1|2, send_times: ['HH:mm'], timezone? ('America/Tijuana'), config: { kinds: ['payment','downpayment'], min_days_overdue ≥1, repeat_every_days ≥1 }, message_template? }`. Si `message_template` es igual al sugerido se guarda `null` (sigue al sugerido).

## Qué cuotas entran

- Mensualidades (`contract_payments`) y/o enganche en pagos (`contract_downpayment_payments`) según `config.kinds`.
- Solo `pendiente`/`parcial` con al menos `min_days_overdue` días de atraso (1 = vencida desde ayer), en hora local de la regla.
- Se excluyen contratos `cancelado` y `completado`.
- Monto: `amount_pending` (o `amount` si viene en 0 en una pendiente) + interés. El interés usa `resolveLateInterest` (misma lógica del detalle: tasa del contrato, días de gracia `payment_due_day`, ajuste manual o condonado). El enganche no genera interés.
- Un recordatorio por cliente · contrato (si un cliente tiene dos contratos vencidos recibe dos).

## Mensaje

Variables: `{nombre}`, `{pagos}` ("2 pagos vencidos"), `{contrato}`, `{lote}`, `{total}`, `{interes}`. Un paréntesis cuya variable queda vacía se quita (sin lote o sin interés). Sugerido:

```
Hola {nombre}, 👋
Te recordamos que tienes {pagos} del contrato {contrato} ({lote}).

Total a pagar hoy: *{total}* (incluye {interes} de interés).

Si ya pagaste, ignora este mensaje. ¡Gracias!
```

Imagen: `utils/payment-reminder-image.util.ts` (SVG → PNG con `@resvg/resvg-js` y Roboto, mismo lenguaje que el recibo): razón social con logo, "RECORDATORIO DE PAGO", saludo, total grande, interés, "N pagos vencidos", cuotas con días de atraso e interés (máx. 8 + "y N más") y pie "Si ya pagaste, ignora este mensaje.". Razón social y logo salen de `PaymentReceiptService.branding()` (misma prioridad que el recibo).

## Canales y errores

- **WhatsApp**: `WhatsappMessageService.sendBuffer` (imagen + texto; solo texto si resvg no está). `reference_type` = `payment_reminder`, `reference_id` = contrato. Sin sesión activa → envío `failed` con "WhatsApp no está conectado…" (en masivo no truena, sigue con los demás). Sin teléfono → `skipped`. Límite diario de WhatsApp → `failed` con el mensaje del límite.
- **Correo**: configuración activa (Resend) vía `PaymentReceiptService.sendEmail()`; imagen adjunta en línea (`content_id`). Sin correo → `skipped`; errores de Resend → `failed` con el motivo.
- **SMS**: `skipped` ("El envío por SMS estará disponible próximamente.").
- WhatsApp queda `queued` (la cola lo manda uno por uno); el estado final está en `whatsapp_messages` (`whatsapp_message_id`).
