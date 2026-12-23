# API — Envíos / Logística (`/api/tenant/shippings`)

## 2026-12-23 — Reposiciones
- `shipping_stops.redelivery_id` / `redelivery_number`: qué entrega de la orden lleva la parada. Una orden puede estar en varios viajes, uno por entrega; solo la entrega en curso bloquea asignarla otra vez.
- Carta porte: solo la mercancía de esa entrega.

## 2026-12-23 — Mover una orden entre viajes
- `POST /:id/stops/:salesOrderId/move` (`Shipping:Update`) `{ target_shipping_id | null }`: la pasa a otro viaje Creado o En Ruta de la misma sucursal, o la deja libre (vuelve a Lista para envío si ya estaba cargada). Renumera paradas, recalcula distancias y actualiza el Planificador.
- Se rechaza si el chofer la inició o reportó, si el viaje está en retorno o cerrado, si tiene carta porte real, o si no está cargada y el destino ya va en ruta. La carta porte de demo se limpia.
- Avisa a los choferes (`shipping_driver_notices`); también al cambiar chofer o cancelar un viaje en ruta.

## 2026-12-15 — Alta de choferes desde Logística

- `POST tenant/shippings/drivers` (permiso `Shipping:Read`, igual que la lista de choferes) con `CreateDriverDto`: crea el usuario activo con `is_driver` y nada más (`ShippingDriversService`), en la sucursal elegida si el usuario tiene acceso a ella.
- Rol **Chofer** por organización (`ensureDriverRole`): `is_admin = 0` y solo permisos del módulo `driver_portal`. Si existe un "Chofer" administrador se rechaza.
- Migración `1799180000000`: crea el rol y lo asigna a los choferes que no tenían ningún rol (no podían entrar al portal). Los que ya tenían rol no se tocan.

Rutas de entrega del día: origen (sucursal con GPS) → órdenes surtidas → camión + chofer (usuario) → distancia Haversine.

Scoped por organización vía JWT. No enviar `organization_id` en el body.

## 2026-12-12 — Permiso Shipping:ViewAllBranches y varias sucursales

- Migración `1799120000000-add-shipping-view-all-branches-permission`: permiso `Shipping:ViewAllBranches`, dado a roles `is_admin`. `GET /shippings` y `GET /shippings/drivers` no recortan por sucursal con ese permiso o con rol Admin.
- `GET /shippings?involved_billing_branch_ids=a,b` filtra por varias sucursales (recortadas a las asignadas si no tiene el permiso).

## 2026-12-12 — «Ya va en ruta» dice sucursal y fecha

Al iniciar ruta, si el chofer o la unidad ya están en otro viaje En Ruta, el mensaje incluye la sucursal de origen y el día (p. ej. `NOV526-JUE-1 · sucursal ROSARITO, Nov 5 26`). La revisión es de toda la organización, pero el calendario solo muestra la sucursal del usuario; por eso no se veía.

## 2026-12-09 — Folio al cambiar la fecha del viaje planeado

- `setPlannedDate`: si el viaje (Creado) cambia de día, toma el siguiente folio del día nuevo (`DIC826-MAR-1` → `DIC926-MIE-1`), salvo que tenga carta porte timbrada.

## 2026-12-09 — Varios viajes Creado por unidad o chofer

- Crear o cambiar unidad ya no exige que la unidad esté libre: puede tener varios viajes Creado (incluso el mismo día).
- Al iniciar (En Ruta) se valida que la unidad y el chofer no vayan en otro viaje En Ruta y que todas las órdenes ya estén cargadas.
- Cancelar regresa estatus solo a órdenes que iban en la unidad y suelta el envío del Planificador.

## 2026-12-08 — Folio de viaje legible

- Antes se mostraba el id corto (#d6dbc226). Ahora cada viaje tiene folio por día: MES + día + año corto, día de la semana y consecutivo, ej. **NOV926-LUN-1**.
- Se genera al crear el viaje (por organización y fecha de salida). La migración `1798940000000` renumeró todos los viajes existentes de todas las organizaciones.
- Columna `shippings.folio` (único por organización). `active_shipping_folio` en camiones, choferes y Rastreo GPS. Carta porte usa el folio.

## Historial

- 2026-12-08: `GET /` y `GET /:id` traen `delivery_progress` (`total`, `reported`, `delivered`, `partial`, `not_delivered`, `approved`, `pending_approval`) para el avance por ruta (LOG-03). `GET /sales-orders/:id` → `shipping.delivery` con el resultado de la entrega. `PATCH /:id/status` a `Completado` se rechaza si el chofer ya reportó: se cierra en Retorno de unidad (`/tenant/unit-returns`). Ver `src/api/driver-portal/docs/` y `src/api/unit-returns/docs/`.
- 2026-11-27: `GET /drivers` incluye `active_shipping_id`, `active_shipping_status`, `active_shipping_date` y `active_shipping_truck_name` si el chofer está en un viaje Creado o En Ruta. Si hay varios, se devuelve el de fecha más reciente.
- 2026-11-27: `GET /` acepta `involved_billing_branch_id`. El viaje entra si esa sucursal es origen o destino (orden, almacén o bodega de la transferencia). `GET /drivers?billing_branch_id=` devuelve choferes asignados a esa sucursal. Si el usuario tiene sucursales asignadas, no puede pedir otra.
- 2026-11-27: Cada transferencia del envío trae sucursal, almacén, dirección y GPS del destino (si el almacén no tiene dirección o coordenadas, se usan las de su sucursal).
- 2026-10-09: Al crear un envío, la unidad no puede estar en otro envío `Creado` o `En Ruta`. Se libera al completarlo o cancelarlo.

## Permisos

| Acción | Permiso |
|--------|---------|
| Preview / listar / detalle / resolve | `Shipping` + `Read` |
| Crear / agregar paradas | `Shipping` + `Create` |
| Status / recalcular km | `Shipping` + `Update` |

## Flujo UI

1. Elegir **razón social → sucursal**, fecha, camión, chofer, OV `Surtida` o `Lista para entrega`.
2. `POST /preview` → ruta A/B/C + km + alertas sin GPS (origen y paradas).
3. Completar GPS faltante:
   - Sucursal: `PUT /tenant/fiscal-configurations/:id/branches/:branchId` (`latitude` / `longitude` + dirección).
   - Cliente: `POST/PUT /tenant/customers/:id/addresses` con `type: "shipping"`.
4. Re-preview. El back **ordena por distancia** desde la sucursal.
5. `POST /` → crea envío (misma orden por distancia); OV → `En Camino`.
6. `PATCH /:id/status` → `En Ruta` → `Completado` (o `Cancelado`).

Detalle de pantallas / layout: `UI_LOGISTICS.md`.

## Estados

```
Creado → En Ruta | Cancelado
En Ruta → Completado | Cancelado
Completado / Cancelado → terminal
```

Al cancelar, las OV vuelven a `Lista para entrega` (si tuvieron corroboración / selección) o `Surtida`, y pueden reasignarse (historial de paradas se conserva).

## Endpoints

| Método | Path | Acción |
|--------|------|--------|
| `POST` | `/preview` | Estima km sin guardar |
| `POST` | `/resolve-orders` | `{ sales_order_ids }` → GPS |
| `POST` | `/` | Crear |
| `GET` | `/` | Filtros: status, driver_id, truck_id, billing_branch_id (solo origen), involved_billing_branch_id (origen o destino), date_from/to |
| `GET` | `/drivers` | Choferes activos. `billing_branch_id` opcional: asignados a esa sucursal |
| `GET` | `/available-orders` | OV `Surtida` \| `Lista para entrega` de la sucursal (sin envío activo) |
| `GET` | `/:id` | Detalle + stops |
| `POST` | `/:id/stops` | Agregar OV (solo `Creado`) |
| `POST` | `/:id/recalculate-distance` | Tras cargar GPS |
| `PATCH` | `/:id/status` | `{ status }` |

## Create body

```json
{
  "shipping_date": "2026-07-29",
  "driver_id": "uuid-user",
  "truck_id": "uuid-truck",
  "billing_branch_id": "uuid-sucursal",
  "notes": "Ruta matutina",
  "orders": [
    { "sales_order_id": "uuid-ov-1", "stop_sequence": 1 },
    { "sales_order_id": "uuid-ov-2", "stop_sequence": 2, "customer_address_id": 7 }
  ]
}
```

## Elegibilidad OV

1. Misma organización.
2. Misma sucursal (`warehouse.billing_branch_id` = `billing_branch_id`). **No** se filtra por almacén.
3. `general_status` ∈ `Surtida` | `Lista para entrega`.
4. No está en otro envío activo (≠ Cancelado).

Listado para el wizard:

```http
GET /api/tenant/shippings/available-orders?billing_branch_id={uuid}&fiscal_configuration_id={uuid}&search=&page=1&limit=50
```

`billing_branch_id` obligatorio. `fiscal_configuration_id` opcional (valida que la sucursal sea de esa razón).

Respuesta: `{ data, total, page, limit, ... }` con `folio`, `general_status`, `customer_name`, `razon_social`, `sucursal`, `total`, etc.

## Embebido en OV

`GET /tenant/sales-orders/:id` incluye:

```json
{
  "shipping": {
    "has_shipping": true,
    "shipping_id": "...",
    "status": "En Ruta",
    "driver_name": "Juan Pérez",
    "truck_name": "Rabón 01",
    "stop_sequence": 2,
    "route_summary": { "distance_km": 45.2, "stops_count": 5 }
  }
}
```

## Distancia

Haversine (`src/common/utils/geo.helper.ts`): línea recta, no Google Directions. Snapshot de lat/lng en cada parada al asignar.

En `POST /preview` y `POST /` las paradas se **ordenan por distancia desde la sucursal** (más cerca primero). Sin GPS del origen o de la parada → van al final.

Respuesta de preview incluye `origin` (label `A`), `orders` (labels `B`…), `route_points`, `distance_from_previous_km`, `origin_missing_location`.

Preferencia de dirección de cliente: `type = "shipping"` (Entrega), luego cualquier dirección con GPS.

## Seeds / migración de permisos

- Migración: `1784900000004-seed-logistics-module-permissions.ts`
  - Módulos `trucks` + `shippings` (el índice RBAC es único por `module_id` + `action`)
  - Habilita en todas las organizaciones + rol Admin
- Script: `npm run seed:logistics` (opcional `[organizationId]`)
