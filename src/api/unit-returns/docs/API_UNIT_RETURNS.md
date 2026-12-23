# API — Retorno de unidad (`/api/tenant/unit-returns`)

Cuando el camión regresa: por envío se revisa lo que vuelve contra el pre-reporte del chofer, se aprueba el resultado de cada orden y se cierra el envío (la unidad queda libre).

## 2026-12-23 — Reposiciones (`redelivery_on_return`)
- La vista trae `redelivery_enabled` y, por línea, `pending_action`. Al aprobar, cada línea con devolución lleva `pending_action`: `redeliver` o `drop` (400 si falta).
- `reason` y `reason_notes` por línea: motivo de quien revisa (`shipping_stop_lines.approved_reason` / `approved_notes`). El del chofer se conserva.
- Al cerrar, `SalesOrderRedeliveryService` (`sales-orders`) abre la reposición (`sales_order_redeliveries` + líneas) o baja el total (`sales_order_delivery_drops`). Apagado: mismo cierre de antes.

## 2026-12-23 — Inicio del retorno
- `POST /:id/start` (`UnitReturn:Update`): marca `return_started_at/by`. Desde ahí Logística no mueve órdenes ni cambia chofer, y el chofer no inicia entregas; un reporte guardado sin señal todavía entra mientras no esté aprobado. Aprobar una orden también lo marca.
- La propuesta de bueno / merma sale del motivo de cada producto (`reported_reason`).

## 2026-12-08 — Creación (LOG-02)

- Módulo nuevo `unit-returns` con entidad RBAC `UnitReturn` (`ViewMenu`, `Read`, `Update`). Permisos a Admin/Direccion y a roles con `Shipping:Update` (migración `1798830000002`).
- Al cerrar: lo devuelto en buen estado regresa a los lotes que surtieron la línea (kardex `sale_reversal`); lo de mal estado regresa al lote y sale como merma con `WasteService.registerFromBatch` (origen `return`, motivo `damage` si el chofer reportó mal estado, si no `return`).
- La OV queda en `Entregada`, `Entregada parcial` o `No entregada` (valores nuevos del enum `general_status`, migración `1798830000001`).
- Por qué: cerrar el ciclo del envío con inventario, merma y estatus de la venta correctos.

## Endpoints

| Método | Ruta | Permiso | Descripción |
|---|---|---|---|
| GET | `/` | `UnitReturn:Read` | Lista: `status=pending` (En Ruta, default) · `closed` (con `returned_at`) · `all`; `billing_branch_id`, `driver_id`, `date_from`, `date_to`, `page`, `limit`. Cada fila trae `progress`. |
| GET | `/stats` | `UnitReturn:Read` | `in_route`, `stops_total`, `stops_delivered`, `pending_approval`, `ready_to_close`, `closed_today`. |
| GET | `/:id` | `UnitReturn:Read` | Envío con paradas, reporte del chofer, evidencia y líneas. |
| POST | `/:id/stops/:stopId/approve` | `UnitReturn:Update` | Aprueba una orden. Body: `status`, `notes?`, `lines?[] { sales_order_detail_id, delivered_quantity, returned_good_quantity, returned_damaged_quantity }`. |
| POST | `/:id/stops/:stopId/reopen` | `UnitReturn:Update` | Quita la aprobación (envío abierto). |
| POST | `/:id/close` | `UnitReturn:Update` | Cierra: requiere todas las órdenes aprobadas. Body: `notes?`. Respuesta = envío + `warnings[]`. |

### Reglas de aprobación

- Por línea: `delivered + returned_good + returned_damaged = pedido`.
- `delivered`: todo entregado (se ignoran líneas). `not_delivered`: nada entregado.
- Sin `lines` se toma el pre-reporte del chofer; el motivo `damaged` manda lo devuelto a merma, otro motivo lo manda a inventario.
- Aprobar no mueve inventario; todo se aplica en `close` dentro de una transacción.

### Cierre

1. Valida transferencias recibidas (`assertReceivedBeforeClose`) y que todo esté aprobado.
2. Por línea con devolución: regresa la cantidad (UOM base) a las asignaciones de lote de la línea, de la más reciente a la más vieja; baja `quantity_allocated`.
3. Mal estado → `WasteService.registerFromBatch` por cada lote (`shipping_stop_lines.waste_status = registered`, `waste_reference_id`).
4. Si la línea no tiene lotes asignados, la cantidad no se mueve: `waste_status = pending` y aviso en `warnings`.
5. OV → estatus final; envío → `Completado` con `returned_at`, `returned_by`, `return_notes`.

`PATCH /shippings/:id/status` a `Completado` se rechaza si el chofer ya reportó entregas: se cierra aquí.

## Tiempo real

Aprobar, reabrir y cerrar emiten `shipping:delivery-changed` (`source: 'operator'`, `closed: true` al cerrar).
