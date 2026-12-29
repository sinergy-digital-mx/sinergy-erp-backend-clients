# API — Facturación de envíos (`tenant/delivery-billing`)

Proceso y reglas: `PROCESS_DELIVERY_PIPELINE.md`. Con la regla `billing_before_departure` apagada no se usa.

## 2026-12-29 — Series por razón social
- Con folios por razón social (`api/billing/docs/API_FOLIO_SETTINGS.md`), `GET /series` agrega `companies` con los números de cada una y `PUT /series` pide `fiscal_configuration_id`. Las órdenes del envío traen `fiscal_configuration_id`.

## 2026-12-29 — N por reposición y candado por orden
- Al abrirse una reposición se genera su N, ligada en `order_documents.redelivery_id`. La factura o remisión de la orden no cambia. Migración `1799560000000`.
- `GET /orders/:id/pdf?shipping_id=` da el documento de esa entrega; la N solo lleva lo que se repone. `POST /orders/:id/document` con `notice` la crea si faltara.
- Las órdenes del envío traen `is_redelivery` y el folio `-R{n}`.
- Un documento a la vez por orden (`GET_LOCK order-billing:{id}`): dos personas ya no generan dos facturas ni dos RE.

## 2026-12-28 — Creación

| Método | Ruta | Permiso | Qué hace |
|---|---|---|---|
| GET | `/` | `DeliveryBilling:Read` | Envíos por salir entre fechas, con sus órdenes y documento |
| GET | `/series` | `DeliveryBilling:Read` | Siguiente número de cada serie |
| PUT | `/series` | `DeliveryBilling:Create` | Define el siguiente; nunca menor a lo usado |
| POST | `/orders/:id/document` | `DeliveryBilling:Create` | Genera factura, remisión o notificación |
| GET | `/orders/:id/pdf` | `DeliveryBilling:Read` | PDF del documento |
| DELETE | `/documents/:id` | `DeliveryBilling:Create` | Quita remisión o notificación antes de salir |
| GET | `/shippings/:id/sheet` | `DeliveryBilling:Read` | Hoja del chofer |

- Efectivo: PUE 01. Transferencia: PUE 03. Contado por definir y crédito: PPD 99.
- Público en general solo se factura de contado (S01, régimen 616, `InformacionGlobal` diaria).
- Tablas: `order_documents`, `order_document_series`.
