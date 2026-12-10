# UI — Mesa de Control

## 2026-12-10 — Pesaje real y verificación de tarima

- **Pesaje:** en la vista del almacén, los productos en kilos ya no se palomean: se pesan y se escribe el peso real (pidió 5 kg, salió 4.88). "Listo" manda esos kilos; menos kilos no cuenta como faltante. Se acepta hasta 50% arriba de lo pedido.
- **Verificación:** "Marcar como armada" ahora es **Verificar**. Se abre un cuadro con todo lo de la tarima por almacén (frío/seco): pedido, surtido y diferencia de peso. Cada producto se marca Bien, Falta, Sobra o Cantidad distinta.
- Todo bien → **Verificada · lista para envío** (igual que antes al marcarla armada). Algo no coincide → **Regresar a Frío/Seco** con nota: ese almacén la vuelve a ver por surtir, con el aviso "Regresada por verificación" y los productos marcados.

## 2026-12-08 — Checklist por almacén

- Vista de almacén: cada tarea muestra "Pon en la tarima X" y la lista de productos con cantidad; el almacenista palomea cada uno y "Listo n/m" se activa al palomear todo.
- Qué almacenes ve cada usuario se configura en Usuarios → almacenes asignados (Seco 1, Seco 2, Frío 1…, uno por almacén).
- Estatus renombrados: Reservada (antes Creada PEPS) y Armada (antes Lista para envío).

## 2026-12-04 — Proceso por envío (Verdulería)

Interruptores por organización en `control_desk_settings` (apagados en todas, prendidos en Verdulería): `planner_shipments`, `confirm_assembly_start`, `storage_positions`, `realtime`.
- **Iniciar armado:** asignar tarima guarda `assembly_started_at`. Con `confirm_assembly_start`, el jefe de almacén solo ve órdenes con tarima y no puede iniciar surtido antes.
- **Frío/seco:** `warehouses.storage_kind` (`cold`/`dry`), editable en `PUT /warehouses/:id`.
- **Posiciones:** `kind` = `assembly` (tarima) o `storage` (resguardo). "Siguiente libre" solo toma tarimas de armado.
- **Al terminar:** `POST /:jobId/dispatch` `{ action: 'load' }` sube la orden a la unidad de su envío planeado (crea el envío logístico con la primera orden o agrega parada); `{ action: 'store', position_id? }` la guarda en resguardo.
- **Posiciones libres:** al cargar a una unidad (crear envío o agregar paradas) la posición se libera; el tablero también suelta las de órdenes que ya salieron. Antes nunca se liberaban.
- **Tiempo real:** gateway Socket.IO `/api/socket.io` (JWT en `auth.token`, cuarto por organización). Evento `control-desk:changed` en cada movimiento de Mesa y del Planificador.
- Tablero: agrega `settings` y `planned_shipments`; cada job trae `planned_shipment_id`, `assembly_started_at`, `stored_at`, `position.kind`, `warehouse.storage_kind`.
- Migración `1798300000000-control-desk-process`.

## 2026-12-01 — Cola y armado

En Órdenes en cola el total va junto al cliente, y el número es el mismo 1, 2, 3 de la columna de ese día en el planificador. **Siguiente libre** y **Asignar** miden 26px y quedan a la derecha de la tarjeta. En el armado se quitó la franja de faltantes. Frío y Seco van en tarjetas separadas, con espacio entre ellas.

## 2026-12-01 — Panel de órdenes en cola

Cada orden de la cola va en su propia tarjeta: folio y estatus arriba, el cliente debajo y los almacenes en una línea aparte. **Siguiente libre** y **Asignar** quedan al pie de la tarjeta, separados del nombre. El fondo del panel es gris y las tarjetas blancas.

## 2026-12-01 — Mesa por día

La mesa sigue el día del planificador. Arriba quedan el día, **Órdenes en cola** de ese día y Configurar. La búsqueda, recargar y los estatus de arriba se quitaron. Con una sola sucursal no se muestra el selector; la sucursal queda guardada.

El mapa pinta la tarima de azul si nadie ha empezado, amarillo si se está armando y verde cuando ya se puede subir al camión. Abajo, **Armadas del día** lista las que ya quedaron verdes. Una tarima de un día anterior que no se armó se suelta y la orden vuelve a la cola.

## 2026-11-30 — Solo Creada PEPS entra

En la mesa no aparece el estatus Creada. Una orden entra solo si el inventario ya quedó seleccionado y el estatus es Creada PEPS. Si falta inventario, no se puede enviar. El mapa de piso lleva el título dentro de las tarimas, sin el texto de la sucursal. La búsqueda y la sucursal quedan a la derecha del título.

## 2026-11-30 — Modal de armado

El detalle de una tarima abre un modal al centro. Arriba va el proceso de izquierda a derecha: En tarima, Surtido (almacenes cerrados / total), Armado y Lista para envío. Abajo, Frío queda a la izquierda y Seco a la derecha. Cada columna muestra el paso (Pendiente, En surtido, Surtido o Faltante) y los números de productos y piezas surtidas. Lo que falta por surtir no cuenta como avance.

## 2026-11-30 — Día, tarimas y estatus

La sucursal de arriba se selecciona sola: la primera disponible. El calendario del día filtra las órdenes por fecha de entrega. **Hoy** es un texto chico, del mismo alto que la fecha. Las tarimas ocupan todo el ancho y se ven a color completo, aunque la entrega sea de otro día. **Seleccionadas** abre el panel de la derecha con las Creada PEPS de ese día, todavía sin tarima. El hover de cada estatus explica la orden: en tarima, lista para envío o en camión no se edita. La tarima en sí no lleva ese aviso.

| Estatus | Cuándo | Hover |
|---------|--------|--------|
| Creada | Falta seleccionar inventario de algún producto | Si se quita una selección, vuelve aquí |
| Creada PEPS | Todo quedó seleccionado por PEPS y aún no hay tarima | Primero en entrar, primero en salir |
| En selección | Ya está en una tarima y se arma | Para editarla hay que quitarla de la tarima; vuelve a Creada PEPS |
| Lista para envío | Ya está armada | No se puede regresar |
| En camión | Ya se subió a una unidad | No se puede regresar |

Al crear la orden con selección, el inventario se aparta por PEPS. Si alcanza para todo, queda Creada PEPS; si no, Creada. Ponerla en tarima la pasa a En selección. Corroborar la pasa a Lista para envío. Subirla a un viaje la pasa a En camión. Los estatus anteriores se siguen leyendo.

## 2026-10-09 — Flujo corto de Mesa de Control

Una orden entra a la mesa con el checkbox del alta o con **Enviar a Mesa de Control** en el detalle de la OV. Sin eso no aparece.

| Paso | Qué es |
|------|--------|
| Por surtir | En la cola, sin posición |
| Picking | Ya tiene posición. Sigue hasta que cada almacén surta lo suyo |
| Armando | Todos los almacenes cerraron. Se arma la caja |
| Armadas | Lista para un viaje en **Creado**. **Hoy** resume las del día |

El combo de estados se quitó: las pastillas son el filtro.

**Marcar como armada** está en la fila de la orden, en el tablero. Aparece cuando todos los almacenes ya surtieron. **Agregar a viaje** queda en la misma fila cuando ya está armada. El detalle de la orden tiene los mismos botones.

## 2026-10-09 — Barra de Mesa de Control

Título, filtros y Configurar van en la misma fila. Los conteos de estado van en grupos con líneas divisorias. El mapa de piso y los colores de posición no cambian.

## 2026-10-09 — Panel denso

El detalle de la orden es una franja: folio, estado y cliente en la misma línea. El faltante es una línea. Cada producto es una fila de una línea (nombre y SKU juntos) para que quepan unas 30 líneas sin perder el encabezado.

Picking por almacén, posiciones de piso y armado. Solo OV MANUAL con checkbox **Necesita proceso de selección y armado**.

Ruta API: `/api/tenant/warehouse-control`  
Código módulo RBAC: `warehouse_control`  
Menú: **Mesa de Control** (`WarehouseControl` + `ViewMenu`). El módulo debe estar enabled.

**No** en Divino. Es inmobiliario: sin picking ni este menú. Pollux solo pinta el ítem si `warehouse_control` viene en módulos enabled.

POS no entra. OV sin checkbox siguen `Creada` → fulfill.

---

## Flujo

```
Crear OV + checkbox ON
        ↓
Job + 1 tarea por almacén (según stock de la sucursal)
        ↓
Cada almacén surte en paralelo (start → complete)
        ↓
Posición de piso de la sucursal (dónde se arma)
        ↓
Marcar armando → Corroborar
        ↓
Lista para entrega → envío
```

La OV **no** cambia de estados finos. Mientras el job está vivo: `En Selección`. Al corroborar: `Lista para entrega`.

| Status job | UI | Tooltip (hover) |
|------------|----|-----------------|
| `released` | Por surtir | Liberada a los almacenes. Todavía nadie empezó a surtir. |
| `picking` | Picking | Al menos un almacén ya está surtiendo esta orden. |
| `waiting_assembly` | Esperando armado | Todos los almacenes cerraron. Lista para juntar en la posición. |
| `assembling` | Armando | Se está armando el pedido en el piso. |
| `assembled` | Armada | Armada. Falta corroborar para pasar a entrega. |

Tarea de almacén: `pending` → `in_progress` → `picked` o `short`.

---

## Login / usuario

`user.assigned_warehouses[]` en login, refresh, `GET /tenant/users` y `GET /tenant/users/:id`.

| `assigned_warehouses` | Vista default |
|-----------------------|---------------|
| Vacío, o rol Admin | **Admin** (tablero central) |
| Uno o más, sin Admin | **Jefe de almacén** (`view=warehouse`) |

Un Admin con almacenes puede mandar `view=warehouse` para verse como jefe.

---

## 1. Tablero admin

`GET /api/tenant/warehouse-control?billing_branch_id={sucursal}&search=&status=&page=1&limit=50`

La sucursal es **obligatoria para pintar el mapa**. Sin sucursal: cards + cola, mapa vacío.

### Cards (`stats`)

Usar `stats` del board (o `GET /stats` con los mismos filtros). **No** sumar `jobs[]`.

| Card | Campo |
|------|--------|
| En mesa | `stats.in_desk` |
| Por surtir | `stats.released` |
| Picking | `stats.picking` |
| Esperando armado | `stats.waiting_assembly` |
| Armando | `stats.assembling` |
| Armadas (pendiente corroborar) | `stats.assembled` |
| Con faltante | `stats.with_shortage` |
| Posiciones libres / ocupadas | `stats.positions_free` / `stats.positions_occupied` |

### Mapa de posiciones (`positions[]`)

Grid con `row` x `col`. Cada celda:

- `code` (A1)
- Si `occupied`: folio, chips por almacén (`{warehouse.name} {líneas cerradas}/{total}`), color por `job.status`
- Click → panel del job (`GET /:jobId`)

Sin catálogo de posiciones: empty state “Define posiciones de armado para esta sucursal”. El picking **sí** puede arrancar.

### Cola sin posición (`queue[]`)

Jobs sin `position`. Acción: **Asignar posición** o **Siguiente libre**.

**Título de la card = folio de la OV, nunca el `id` del job.**  
`id` (`5f4e6b16-…`) solo sirve para las llamadas (`assign-position`, detalle). No recortarlo ni mostrarlo.

Cada card:

| UI | Campo |
|----|--------|
| Folio (título) | `folio` o `sales_order.folio` (`OSV-000004`) |
| Cliente | `customer_name` / `customer_display_name` / `sales_order.customer.name` |
| Teléfono (opcional) | `sales_order.customer.phone` |
| Fecha de entrega | `expected_delivery_date` |
| Estado | `status` → label (Por surtir, …) |
| Progreso | `progress.warehouses_done` / `warehouses_total` |
| Faltante | chip si `has_shortage` |

Lo mismo en celdas ocupadas del mapa: folio + cliente, no UUID.

```http
POST /api/tenant/warehouse-control/:jobId/assign-position
{ "position_id": "uuid" }
```

Sin `position_id` → siguiente libre de la sucursal.

### Panel de la OV (drawer izquierda)

Click en card de cola o celda del mapa → **drawer que entra desde la izquierda** (`GET /:jobId`). No abrir modal centrado.

Agrupar `tasks[]` por almacén. Cada línea: producto, `quantity` (pedida) vs `quantity_picked` (surtida), faltante. UOM: `uom_name`.

`missing[]`: “Falta {product_name} — {warehouse_name}”.

| Estado | Acciones |
|--------|----------|
| Sin posición | Asignar posición |
| Todas las tareas `picked`/`short` | **Marcar armando** `POST /:jobId/assemble` |
| `assembling` | Otra vez assemble → `assembled` (opcional). **Corroborar** |
| `assembled` / `assembling` | `POST /:jobId/corroborate` `{ "notes": "opcional" }` |

Si la sucursal **no** tiene posiciones, se puede corroborar desde `waiting_assembly`.

Corroborar **no** vuelve a descontar inventario (ya se descontó al cerrar cada almacén). Pasa la OV a `Lista para entrega`.

---

## 2. Vista jefe de almacén

Misma ruta. Default `view=warehouse` si tiene almacenes y no es Admin.

**Header obligatorio:** qué almacén es este jefe. No adivinar por el nombre del usuario.

| UI | Campo |
|----|--------|
| Título / chip | `scope_label` (`Almacén Frio` / `Bodega Seca`) |
| Almacenes | `assigned_warehouses[].name` + `code` |
| Combo sucursal | `billing_branches[]` del **board**, no otro catálogo |

Si `billing_branches.length === 1`: combo bloqueado o oculto; el back ya manda `billing_branch_id` y pinta el mapa.  
Si Pollux pide sucursales a Billing/Read, el jefe no las ve (por eso el combo sale vacío).

`user.assigned_warehouses` del login trae lo mismo (`name`, `billing_branch`).

Cards de **su** almacén: `stats.warehouse.pending`, `in_progress`, `picked_today`.

### Lista **Surtir estas N** (cards compactas)

`jobs[]` → cada job trae `pick_tasks[]` (solo su almacén). **Una card por job**, no por producto.

**No listar productos en la card.** Una OV puede tener decenas de líneas y la lista se vuelve inusable. La card lleva el resumen y **Ver productos**, que abre un **modal centrado**. El panel admin de la OV sigue siendo drawer lateral.

Card:

| UI | Campo |
|----|--------|
| Folio | `folio` (`OSV-000004`) |
| Cliente | `customer_name` |
| Posición | `position.code` o “Sin posición” |
| Almacén | `pick_tasks[0].warehouse.name` (chip) |
| Estado job / tarea | `status` + `pick_tasks[0].status` |
| Resumen (una línea) | `{pick_tasks[0].lines_count} productos · Pedido {pick_tasks[0].quantity_requested_total}` |
| Iniciar | `POST /:jobId/tasks/:taskId/start` — `taskId` = `pick_tasks[0].id` |
| Surtir 100% | `POST /:jobId/tasks/:taskId/complete` sin `lines` |
| Ver productos | modal centrado. Ahí se agregan las cantidades y se confirma |

Click en la card o **Ajustar** → drawer desde la **izquierda** (mismo patrón que el panel admin). Ahí sí las líneas.

### Drawer de surtido (izquierda)

Datos: `pick_tasks[0].lines[]` del board, o `GET /:jobId` si quieres fresco.

| UI | Campo | No usar |
|----|--------|---------|
| Producto | `product_name` | |
| Pedido | **`quantity`** | `qty`, `requested`, `sales_order_detail.quantity` (no vienen → sale 0) |
| Surtido | `quantity_picked` | |
| UOM | `uom_name` (`KILOGRAMO`, `PIEZA`) | |
| Faltante / short | `quantity_base_missing` > 0 o `status === 'short'` | |
| id al surtir | `id` de la **línea** (`lines[].id`) | `sales_order_detail_id` |

```json
{
  "id": "uuid-linea",
  "product_name": "LECHUGA ROMANA (OREJONA)",
  "quantity": 12,
  "quantity_picked": 0,
  "uom_name": "KILOGRAMO",
  "quantity_base_requested": 12,
  "quantity_base_picked": 0,
  "quantity_base_missing": 12,
  "status": "pending"
}
```

`quantity` ya viene en la UOM de la OV y **solo de este almacén** (si el producto se partió entre almacenes, no es el total de la OV).

Surtir con ajuste:

```json
{
  "lines": [
    { "id": "uuid-linea", "quantity_base_picked": 4 }
  ]
}
```

`quantity_base_picked` es en UOM **base** (igual que `quantity_base_requested`). Si omites `lines`, se surte el 100 % pedido. Short permitido (`quantity_base_picked` < pedido) → aviso visual, job `has_shortage`.

Mapa de piso **solo lectura** (a dónde llevar el bulto).

No puede asignar posición, armar ni corroborar (403).

---

## 3. Configurar posiciones

Permiso `WarehouseControl` + `Create`. Tab o subruta **Configurar**.

```
GET    /api/tenant/warehouse-control/positions?billing_branch_id=
POST   /api/tenant/warehouse-control/positions
PUT    /api/tenant/warehouse-control/positions/:positionId
DELETE /api/tenant/warehouse-control/positions/:positionId
```

Alta:

```json
{
  "billing_branch_id": "uuid",
  "code": "A1",
  "name": "Pasillo A · 1",
  "row": 0,
  "col": 0,
  "sort_order": 0
}
```

`code` único por sucursal. No borrar si está ocupada.

---

## 4. Crear OV

Sin cambio de campos. Checkbox + `requires_selection_assembly`. **No** pedir almacén por línea.

Ayuda: “La orden se surtirá por almacén (picking y armado en Mesa de Control)”.

Detalle: `src/api/sales-orders/docs/UI_SALES_ORDER_SELECTION_ASSEMBLY.md`.

---

## 5. Lista / detalle OV

Badges: `En Selección`, `Lista para entrega` (igual).

En `GET /sales-orders/:id` → `header.control_desk`:

- `progress.warehouses_done` / `warehouses_total` (ej. `2/3 almacenes`)
- `position.code`
- `missing[]`
- Link a Mesa de Control con `:jobId`

Si `control_desk` es `null`, no mostrar el bloque.

Editar líneas solo si el picking no empezó (400 si ya hay tarea `in_progress` / `picked`).

---

## Checklist UI

- [ ] Menú **Mesa de Control**
- [ ] Tablero admin: cards + mapa + cola
- [ ] Panel OV: progreso por almacén, faltantes, armar, corroborar
- [ ] Vista jefe: cards compactas (folio + resumen, **sin** listar productos)
- [ ] Modal centrado **Ver productos** con `lines[].quantity` = Pedido
- [ ] Start / complete / ajustar desde el modal
- [ ] Admin: pestaña Avance (almacenes y pedidos)

## Cambios

### 2026-10-09
Jefe: filtros por estado de tarea y por `position.code`. Productos solo en el modal de surtido. Admin: pestaña Avance aparte de la mesa, con `stats` y el desglose de `tasks[]`.
- [ ] Configurar posiciones
- [ ] Tab almacenes en usuario (`UI_USER_WAREHOUSES.md`)
- [ ] Checkbox OV + helper
- [ ] Detalle OV: progreso / posición
