# API — Mesa de Control (`/api/tenant/warehouse-control`)

Picking por almacén y armado de OV en **En Selección**. Mensajes al cliente hablan de **organización**, nunca de tenant.

## 2026-12-23 — Renglones sin cantidad y órdenes modificadas

- Las líneas devuelven `open_quantity` (se pidió en 0) y `uom_factor` (unidades base por unidad de la orden).
- `complete`: en líneas abiertas `quantity_base_picked` puede ser cualquier cantidad; la línea de la orden y sus totales quedan con lo surtido.
- Al modificar la orden, `return_note` empieza con «Cambió la orden: » y la tarea terminada vuelve a abrirse solo si le toca algún cambio.

## 2026-12-23 — Reposiciones
- Con reposición abierta, el pedido se arma con sus cantidades y el folio sale con `-R{n}` (`redelivery_number`). El peso real cambia la reposición, no la línea de la orden ni el total. El faltante queda en `missing_quantity` y pasa a la siguiente.
- Nuevo ajuste `redelivery_on_return` (falso por defecto).

## 2026-12-11 — Cuánto falta o sobra · Subir a unidad solo Logística

- `control_desk_pick_lines.verify_qty` (migración 1799100000000): cuánto falta/sobra según el verificador. `POST :jobId/tasks/:taskId/return` acepta `lines[].qty`; se limpia al volver a surtir. La línea expone `verify_qty`.
- `POST :jobId/dispatch` con `action: 'load'` exige admin o `Shipping:Update` (Logística); si no, 403 «Subir a la unidad lo hace Logística.». `store` sigue con `WarehouseControl:Update`.

## 2026-12-11 — Faltante sin fecha

- `corroborate` ya no pide `backorder_date` (se ignora si llega). La OV por faltante nace con `delivery_date_pending = 1` (la columna de fecha queda con hoy por ser obligatoria) y se emite `sales-order:backorder` `{ id, folio, parent_folio, products }` al cuarto de la organización.

## 2026-12-11 — Corroborar con faltante (orden por faltante)

- `POST /tenant/warehouse-control/:id/corroborate` acepta `shortages: [{ sales_order_detail_id, move_all }]` y `backorder_date`. Solo con `backorder_on_shortage` encendido; faltante = surtido < pedido (con peso: nada surtido).
- Crea la OV por faltante (`SalesOrderService.create`, queda Creada si no hay inventario) con `backorder_of_id` y `backorder_reason = 'shortage'` y nota «Faltante de OSV-x: …». La original queda con lo surtido: lo que no estaba se da de baja del apartado (kardex `sale_reversal` + `audit_adjustment` negativo); con «todo a la otra», lo surtido regresa al disponible. Si no queda nada, la original se cancela.
- Respuesta: el pedido de Mesa + `backorder: { id, folio }` y `original_cancelled`.

## 2026-12-10 — Pesaje real y verificación de tarima

- `POST /tenant/warehouse-control/:jobId/tasks/:taskId/complete`: en líneas con unidad de peso (kg) `quantity_base_picked` puede ser mayor a lo pedido (hasta 1.5×) y menos kilos no marca faltante (solo 0).
- `POST /tenant/warehouse-control/:jobId/tasks/:taskId/return` `{ notes?, lines: [{ id, issue: missing|excess|qty }] }`: el verificador regresa la tarea a `in_progress`; solo si la OV sigue En selección y la tarea ya estaba cerrada.
- Cada línea trae `weighed` y `verify_issue`; cada tarea `return_note`, `returned_at`, `return_count`.
- Migración `1799010000000-control-desk-weigh-verify`.

## 2026-12-04 — Proceso por envío

| Método | Ruta | Permiso | Qué hace |
|--------|------|---------|----------|
| GET | `/settings` | Read | Interruptores del proceso |
| PUT | `/settings` | Create | Guardar interruptores |
| GET | `/warehouses?billing_branch_id=` | Read | Almacenes con `storage_kind` |
| PUT | `/warehouses/:id` | Create | `{ storage_kind: 'cold' \| 'dry' \| null }` |
| POST | `/:jobId/dispatch` | Update | `{ action: 'load' \| 'store', position_id?, truck_id?, driver_id? }` |

Posiciones aceptan `kind` (`assembly` / `storage`). Ver `UI_WAREHOUSE_CONTROL.md`.

## Permisos

| Acción | Permiso |
|--------|---------|
| Tablero / detalle / posiciones (lectura) | `WarehouseControl` + `Read` |
| Picking, posición, armar, corroborar | `WarehouseControl` + `Update` |
| CRUD posiciones | `WarehouseControl` + `Create` |
| Menú | `WarehouseControl` + `ViewMenu` |

Módulo RBAC: `warehouse_control` (enabled en la organización). **No** habilitar en Divino.

Alcance de datos: si el usuario tiene `assigned_warehouses` y **no** es Admin, solo ve/actúa tareas de esos almacenes. Armar y corroborar son de supervisor (Admin o sin almacén asignado).

`:jobId` acepta el id del job **o** el id de la OV.

## Endpoints

| Método | Path | Notas |
|--------|------|-------|
| `GET` | `/` | Tablero: `stats`, `positions`, `queue`, `jobs` |
| `GET` | `/stats` | Solo conteos |
| `GET` | `/:jobId` | Detalle |
| `POST` | `/:jobId/assign-position` | `{ position_id? }` |
| `POST` | `/:jobId/tasks/:taskId/start` | Picking |
| `POST` | `/:jobId/tasks/:taskId/complete` | FIFO de **ese** almacén |
| `POST` | `/:jobId/assemble` | `assembling` → `assembled` |
| `POST` | `/:jobId/corroborate` | `Lista para entrega` (sin re-FIFO) |
| `GET` | `/positions?billing_branch_id=` | Catálogo + ocupación |
| `POST` | `/positions` | Alta |
| `PUT` | `/positions/:positionId` | Edición |
| `DELETE` | `/positions/:positionId` | Solo si no está ocupada |

## Board — query

```http
GET /api/tenant/warehouse-control?search=&billing_branch_id=&warehouse_id=&status=&view=admin&page=1&limit=50
```

- `view`: `admin` \| `warehouse`
- `status`: status del job (`released`, `picking`, …)

Cada item de `queue[]` / `jobs[]`:

```json
{
  "id": "5f4e6b16-f761-417b-8fa4-d5add4dbf65c",
  "folio": "OSV-000004",
  "customer_name": "58RESTAURANT",
  "customer_display_name": "58RESTAURANT",
  "expected_delivery_date": "2026-09-05",
  "status": "released",
  "has_shortage": false,
  "progress": { "warehouses_done": 0, "warehouses_total": 2 },
  "sales_order": {
    "id": "…",
    "folio": "OSV-000004",
    "customer_display_name": "58RESTAURANT",
    "expected_delivery_date": "2026-09-05",
    "customer": {
      "id": 15047,
      "name": "58RESTAURANT",
      "lastname": null,
      "display_name": "58RESTAURANT",
      "phone": "6641234567",
      "company_name": "CESAR JAVIER ESCANDON OJEDA"
    }
  }
}
```

`id` = job (para POST). Título UI = `folio`.

Cada `pick_tasks[]` (vista jefe) incluye resumen + líneas. **No** pintar `lines[]` en la card de la lista; van en el drawer.

```json
{
  "id": "uuid-task",
  "status": "pending",
  "warehouse": { "id": "…", "name": "Almacén Frio", "code": "FRIO" },
  "lines_count": 12,
  "quantity_requested_total": 48,
  "lines": [
    {
      "id": "uuid-linea",
      "product_name": "LECHUGA ROMANA (OREJONA)",
      "product_sku": "LEC-001",
      "quantity": 12,
      "quantity_picked": 0,
      "uom_name": "KILOGRAMO",
      "quantity_base_requested": 12,
      "quantity_base_picked": 0,
      "quantity_base_missing": 12,
      "status": "pending"
    }
  ]
}
```

- `quantity` / `quantity_picked`: UOM de la OV (lo que pinta **Pedido**).
- `quantity_base_*`: UOM base (lo que manda `complete`).

## Complete picking

```json
{ "lines": [{ "id": "uuid", "quantity_base_picked": 2 }] }
```

Sin `lines` = surte lo pedido. Menor a lo pedido = `short`.

## Relacionado — crear OV

```http
POST /api/tenant/sales-orders
{ "requires_selection_assembly": true, ... }
```

Crea el job y las tareas en la misma transacción. Ignorado en POS.

## Usuarios — almacenes

```http
GET  /api/tenant/users/:userId/warehouses
PUT  /api/tenant/users/:userId/warehouses
{ "warehouse_ids": ["uuid"] }
```

También `warehouse_ids` en POST/PUT de usuario. Login expone `assigned_warehouses`.
