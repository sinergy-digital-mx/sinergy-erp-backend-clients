# API — Portal del chofer (`/api/tenant/driver-portal`)

El chofer (usuario asignado como `driver_id` del envío) ve su envío activo y pre-reporta cada orden. El pre-reporte **no es final**: queda pendiente hasta que un operador lo aprueba en Retorno de unidad (`/api/tenant/unit-returns`).

## 2026-12-23 — Reposiciones
- La parada con `redelivery_id` entrega solo las cantidades de su reposición; `folio` trae `-R{n}` y se agrega `redelivery_number`.

## 2026-12-23 — Iniciar entrega, motivo por producto y avisos
- `POST /shipments/:id/stops/:stopId/start` (la primera pone el viaje En Ruta con las reglas de Logística) y `/cancel-start` (dejarla para después).
- `payload.lines[]` acepta `reason` y `notes` por producto; `payload.receiver_name` guarda quién recibió. Todo producto incompleto exige motivo; el general de la orden se sigue aceptando para versiones anteriores. Motivos nuevos: `missing`, `customer_absent`.
- `GET /notices` y `POST /notices/:id/ack`: avisos pendientes del chofer. Evento `driver:notice` `{ driver_id }`; el texto no viaja en el evento.
- `GET /shipments?date=YYYY-MM-DD`: viajes de ese día, también cerrados.
- Si Logística quitó la orden, iniciar o reportar responde 404 con el aviso. Migración `1799370000000`.

## 2026-12-08 — Creación (LOG-01)

- Módulo nuevo `driver-portal` con entidad RBAC `DriverPortal` (`ViewMenu`, `Read`, `Update`). Migraciones `1798830000001` (columnas y tabla de líneas) y `1798830000002` (permisos; se dan a Admin/Direccion y a los roles de usuarios con `is_driver = 1`).
- Por qué: el chofer necesita reportar en la calle (entregada / parcial / no entregada) con evidencia, y los operadores ver el avance en vivo.

## Endpoints

| Método | Ruta | Permiso | Descripción |
|---|---|---|---|
| GET | `/shipments` | `DriverPortal:Read` | Mis envíos `Creado` / `En Ruta` con `progress`. |
| GET | `/shipments/:id` | `DriverPortal:Read` | Envío con paradas, líneas de la OV, reporte y evidencia (URLs firmadas 15 min). Solo si el envío es del chofer. |
| POST | `/shipments/:id/stops/:stopId/report` | `DriverPortal:Update` | Pre-reporte. `multipart/form-data`: `payload` (JSON), `photo` y/o `signature` (imagen ≤ 8 MB). |

### `payload`

```json
{
  "status": "delivered | partial | not_delivered",
  "reason": "customer_rejected_good | damaged | other",
  "notes": "texto opcional (obligatorio si reason = other)",
  "lines": [{ "sales_order_detail_id": "…", "delivered_quantity": 3 }]
}
```

Reglas:
- `partial` / `not_delivered` exigen `reason`; `other` exige `notes`.
- `partial` exige `lines` con algo entregado y algo devuelto; lo no entregado es `reported_returned_quantity`.
- Evidencia obligatoria: foto o firma (en el reporte o una anterior de la misma parada).
- No se puede reportar una parada ya aprobada ni un envío cerrado/cancelado.
- El primer reporte pasa el envío de `Creado` a `En Ruta`.

## Datos

- `shipping_stops.delivery_*`: resultado, motivo, notas, claves S3 de foto y firma, fecha y usuario.
- `shipping_stop_lines.reported_delivered_quantity / reported_returned_quantity` (unidad de venta de la línea).

## Tiempo real

Cada reporte emite `shipping:delivery-changed` al cuarto de la organización con `{ shipping_id, progress, stop_id, sales_order_id, delivery_status, source: 'driver' }`.
