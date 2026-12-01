# UI — Planificador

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
