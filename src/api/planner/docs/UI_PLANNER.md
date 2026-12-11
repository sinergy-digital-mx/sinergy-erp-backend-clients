# UI — Planificador

## 2026-12-10 — Hora de entrega y órdenes sin inventario

- Cada orden trae `delivery_time` («HH:mm», de `inv_s_sales_orders.expected_delivery_time`) y `stock_short` (estatus Creada).
- `GET /tenant/planner/week`: una orden en Creada que estaba en un envío se saca de él (`planner_placements.planner_shipment_id = NULL`) y de su viaje. `PATCH /tenant/planner/placements` rechaza meter una orden Creada en un envío.

## 2026-12-10 — Factura en la tarjeta y nombres cortos del envío

- `GET /tenant/planner/week`: cada orden trae `invoice` (factura timbrada más reciente, sin notas de crédito: serie, folio, UUID, total, moneda, fecha, receptor y cuántas) o `null`.
- Cada envío trae `truck_label` (código de la unidad o su nombre sin placas) y `driver_short` (nombre y primer apellido) para el encabezado corto.

## 2026-12-09 — El envío planeado es el viaje

- Con unidad y chofer, `planner_shipments` crea el viaje (`shippings`, Creado, sin órdenes al nacer) y guarda `shipping_id`. `GET /week` crea los que faltan de envíos viejos.
- `PATCH /placements` deja las paradas del viaje igual al acomodo (`ShippingsService.syncPlannedStops`). La orden no cambia de estatus; Mesa la pasa a En camión al cargarla (`markPlannedStopLoaded`).
- Cambiar día, unidad o chofer del envío lo cambia en el viaje mientras está Creado. Borrar el envío cancela el viaje si nada se ha cargado.
- La tarjeta trae `shipping_folio`.

## 2026-12-04 — Planificador por sucursal

- `GET /week?billing_branch_id=` filtra órdenes (`so.billing_branch_id`) y envíos de esa sucursal (los envíos sin sucursal se siguen viendo).
- `POST /shipments` guarda `billing_branch_id`; el consecutivo es por día y sucursal.
- `PATCH /placements` rechaza meter una orden en un envío de otra sucursal.

## 2026-12-04 — Envíos planeados

Con `planner_shipments` (Configuración → Proceso de Mesa de Control) cada día agrupa sus órdenes en envíos planeados (`planner_shipments`: día, nombre, unidad y chofer opcionales).
- `POST /tenant/planner/shipments`, `PATCH /tenant/planner/shipments/:id` (cambiar el día mueve sus órdenes), `DELETE /tenant/planner/shipments/:id` (las órdenes quedan en el día; no se borra si ya salió a logística).
- `PATCH /placements` acepta `planner_shipment_id`; el día de la orden es el del envío.
- `GET /week` agrega `shipments_enabled`, `days[].shipments` y `planner_shipment_id` por orden.
- El envío logístico (`shippings`) se crea cuando Mesa sube la primera orden armada (`planner_shipments.shipping_id`).

## 2026-11-29

Módulo opcional. Nace apagado. La migración lo prende solo en Verdulería (`tenant_modules.is_enabled`). Otro cliente se prende en ese mismo registro, sin código nuevo.

Semana de lunes a domingo. Las órdenes con envío y estatus Creada, Creada PEPS, En Selección, Lista para entrega, Lista para envío, En cola, En Camino o En camión quedan en el día de su fecha de entrega. Si todavía no tienen fecha, o si se arrastraron de vuelta, quedan en Sin acomodar. Arrastrar fija el día y el orden de armado. La fecha de la orden no cambia.

```
GET /tenant/planner/week?from=2026-11-23
PATCH /tenant/planner/placements
{ "placements": [{ "sales_order_id": "...", "planned_date": "2026-11-25", "sort_order": 0 }] }
```

`planned_date` null regresa la orden a la bandeja. Permisos: ViewMenu, Read, Update.

## 2026-11-29

La semana es una sola franja a todo el alto. Sin acomodar y los días tienen el mismo ancho. El encabezado es de una línea (`LUN 23`) y la orden va en dos renglones. El número de orden del día va en una bolita, separado del nombre. La tarjeta muestra el folio (`OSV-000123`), el nombre de la ruta y el estatus. No muestra la ciudad ni el código de la ruta. Un clic abre ir al cliente, el detalle de la orden, o moverla a la semana siguiente. Ese modal trae el calendario de esa semana para elegir el día.
