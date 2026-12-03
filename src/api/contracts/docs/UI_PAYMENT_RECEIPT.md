# UI — Recibo de pago

## 2026-12-02 — Razón social y correo reutilizables

`PaymentReceiptService` expone `branding(orgId, contractFiscalId)` (razón social, RFC y logo con la misma prioridad que el recibo) y `sendEmail(orgId, payload)` (envío por la configuración activa de Resend; acepta `content_id` para imágenes en línea). Los usa el recordatorio de pago del módulo Notificaciones (`src/api/notifications/docs/API_NOTIFICATIONS.md`). El recibo no cambia.

## 2026-12-02 — Nombre del archivo del recibo

Antes `recibo-1.pdf`. Ahora `receiptFileName()`: "CONT-2-16 - Pago #1 - Quiara Carranza.pdf" (contrato · Pago/Enganche/Cuota HOA con número · cliente), sin caracteres no válidos. Aplica a descarga, correo y WhatsApp (la imagen usa el mismo nombre en .png). La descarga manda `Content-Disposition` con `filename*` UTF-8 (`attachmentDisposition`) y CORS expone `Content-Disposition` para que el frontend use ese nombre al guardar.

## 2026-12-02 — Mensaje de WhatsApp sin firma

El texto del recibo por WhatsApp ya no termina con "— Razón social": la razón social ya va en la imagen y en el PDF.

## 2026-12-02 — Error de WhatsApp con el paso que falló

Al enviar el recibo por WhatsApp salía "Internal server error" sin detalle. Ahora `PaymentReceiptWhatsappService.send` marca el paso en curso (conexión, PDF, teléfono, imagen, encolar) y, si algo inesperado truena, responde 500 con "No se pudo enviar por WhatsApp (al <paso>): <detalle>" y lo deja en el log. La imagen es opcional: si falla, se manda solo el PDF.

## 2026-12-02 — Recibo por WhatsApp más amable (imagen + PDF)

El cliente recibía solo `recibo-1.pdf` con un texto seco. Ahora se mandan dos mensajes, en orden, con la misma referencia (`contract_payment` / `contract_downpayment_payment`) en `whatsapp_messages`:

1. **Imagen del recibo** (`recibo-N.png`) con el mensaje. Tarjeta con logo (PNG/JPG/GIF) y nombre de la razón social del recibo, "Recibo de pago/enganche", "Hola, {cliente}", monto grande, estado (pagado / pago parcial), concepto (`Pago #N · mes de año`), contrato, lote (`lote N, manzana M` o código), fecha de pago, forma de pago (si hay) y saldo de este pago (solo si es parcial). Misma técnica que el recordatorio de suscripciones (SVG → PNG con `@resvg/resvg-js` y Roboto).
2. **PDF** (el mismo de correo/descarga) con `Recibo en PDF · Pago #N`.

Mensaje por defecto (lo devuelve `compose` y el diálogo lo deja editar; si el usuario lo cambia, se usa su texto):

```
Hola Ana, 👋
Te compartimos el recibo de tu pago #3 del contrato CONT-2-16 (lote 1, manzana 6).

Monto: *$120.63 USD*
Fecha: 3 de diciembre de 2026
Forma de pago: depósito bancario

¡Gracias por tu pago!
— {Razón social}
```

Enganche: "tu pago de enganche #N". Sin lote, fecha o forma de pago, esas partes se omiten. Si la imagen no se puede generar, se manda solo el PDF con el mensaje. La respuesta del POST agrega `image_sent`.

Código: `contract-payments/payment-receipt-image.util.ts` (+ spec), `payment-receipt-whatsapp.util.ts` (`buildReceiptWhatsappCaption`, `receiptConceptLabel`), `receiptBundle()` ahora también da `logo_data`, `pending` y `payment_method`.

## 2026-12-02 — Forma de pago y estado con mayúscula

En el recibo (correo, PDF y vista previa) "efectivo", "pagado"… salían en minúscula en la tabla. Ahora `payment_method` y `status` llevan la primera letra en mayúscula ("Efectivo", "Pagado"). Solo se usan como valor en la tabla, no a media frase.

## 2026-12-02 — Recibo por WhatsApp

Pagos y enganche pueden mandar el mismo PDF del recibo por WhatsApp (pedido del cliente; solo si la organización tiene WhatsApp conectado).

- `GET  /api/tenant/contracts/:contractId/payments/:paymentId/receipt/whatsapp/compose` → `{ phone, customer_name, caption, attachment_name }`.
- `POST /api/tenant/contracts/:contractId/payments/:paymentId/receipt/whatsapp` (202) body `{ phone?, message? }` → `{ queued, message_id, sent_to, status }`.
- Igual en `/downpayment-payments/:paymentId/receipt/whatsapp[/compose]`.
- Permisos: los del correo (`Contract:Read` para compose, `Contract:Update` para enviar) **y** `whatsapp:Create`.
- Teléfono: el escrito o el del cliente (principal, luego adicional, con su lada); 10 dígitos → `52…`. Texto por defecto: `Recibo de pago #N · CONT-XXX · $monto USD` (`Recibo de enganche #N …`).
- Sin sesión conectada responde 400 «WhatsApp no está conectado…» antes de generar el PDF. El envío entra a la cola de WhatsApp (`whatsapp_messages`, `reference_type` `contract_payment` / `contract_downpayment_payment`), así aparece en "Últimos mensajes".
- Código: `contract-payments/payment-receipt-whatsapp.service.ts`, `payment-receipt-whatsapp.util.ts`, `PaymentReceiptService.receiptBundle()`.

## Historial

- 2026-11-20: El recibo dice manzana y número de lote. Ya no pone el código del lote ni el nombre del lote como proyecto.
- 2026-11-03: El PDF y el correo se arman al descargar o al enviar. No hay un recibo guardado. Si el contrato tiene razón social, esa es la que sale. Un correo ya enviado conserva el nombre de ese momento.
- 2026-10-23: **Razón social y logo del recibo** ya no va en Pagos ni en Enganche. Queda en **Editar** (razón social del contrato + logo del recibo).
- 2026-10-23: El PDF y el correo toman logo y nombre de `contract.fiscal_configuration_id`. La razón social de la plantilla queda como respaldo de contratos sin esa asignación.
- 2026-10-13: El recibo deja elegir la razón social y subir su logo. Ese logo y ese nombre salen en el PDF de enganches y de pagos.
- 2026-10-12: El PDF y el correo indican el número de cuota y el mes (`due_date`) en enganches y pagos.

En cada fila de pagos del contrato:

- **Descargar recibo PDF**
- **Enviar recibo por correo** abre un modal con vista previa, destinatario, CC y nota. El PDF va adjunto.

La plantilla es una por organización. En el modal, **Editar plantilla** muestra asunto, HTML, variables y la vista previa de ejemplo. Guardar o restaurar la predeterminada.

El emisor del recibo es la **razón social del contrato** (`fiscal_configuration_id`). De ahí salen logo, nombre y RFC. Ver `UI_CONTRACT_FISCAL.md`.

La razón social se elige en **Editar**. El logo del recibo también se sube ahí. Enganches y pagos del mismo contrato usan esa razón social. Si el contrato no tiene una, se usa la de la plantilla; si tampoco, la marcada como logo del sistema.

La razón social y el RFC salen de esa configuración efectiva. Si no hay razón social, se usa el nombre de la organización.

El recibo dice a qué cuota corresponde: **Pago 12 · octubre de 2026** o **Enganche 2 · marzo de 2026**. El mes sale de la fecha de vencimiento. En el PDF va en el texto y en la línea del contrato. En el correo, variable `payment_reference` (y `payment_month`). Las plantillas ya guardadas lo reciben aunque no tengan la variable.

## Endpoints

```http
GET   /api/tenant/contracts/{contractId}/payments/receipt-template
PATCH /api/tenant/contracts/{contractId}/payments/receipt-template
POST  /api/tenant/contracts/{contractId}/payments/receipt-template/logo
GET   /api/tenant/contracts/{contractId}/payments/{paymentId}/receipt.pdf
GET   /api/tenant/contracts/{contractId}/payments/{paymentId}/receipt/compose
POST  /api/tenant/contracts/{contractId}/payments/{paymentId}/receipt/send
```

PATCH:

```json
{ "subject": "Recibo {{payment_number}}", "body_html": "<!DOCTYPE html>...", "reset_default": false, "fiscal_configuration_id": "uuid-o-null" }
```

POST logo: `multipart/form-data` con `file` y `fiscal_configuration_id`. Guarda el archivo en esa razón social y la deja seleccionada para el recibo. La respuesta es la misma del GET.

POST:

```json
{ "to_email": "cliente@correo.com", "cc": [], "extra_message": "Gracias" }
```

El correo usa la configuración activa de Resend en Sistema.
