# UI — Actualización de precio

## 2026-12-29 — Fecha y hora de entrada en vigor

Por qué: publicar siempre cambiaba los precios al momento, aunque la vigencia empezara después.

- `valid_from_time` (HH:mm, hora de Tijuana) en crear, editar y publicar. Sin hora, cuenta desde que empieza el día.
- `POST /versions/:id/publish`: si la fecha y hora ya llegaron, publica; si son futuras, guarda `scheduled_at` (UTC) y el borrador queda **programado** (`display_status: 'scheduled'`, `scheduled_for`). Volver a llamarlo cambia la fecha.
- `DELETE /versions/:id/schedule` (Publish) quita la programación. Mientras está programado no se puede modificar ni descartar, y sus listas siguen apartadas.
- `PriceListScheduleService` revisa cada minuto y publica con la misma transacción de siempre. El renglón se bloquea, así dos procesos no lo publican dos veces. Si el servidor estuvo apagado, publica al volver; si falla, reintenta y `schedule_late` avisa.
- El agente de IA acepta fecha y hora al publicar.
- «Hoy» se calcula en Tijuana: el servidor corre en UTC y por la tarde marcaba vigencias vencidas un día antes.
- **Migración** `1799630000000-schedule-price-list-versions`: `valid_from_time`, `scheduled_at` y `scheduled_by` en `price_list_versions`. No cambia datos.

## 2026-12-29 — Varios borradores, solo productos de sus listas, envío fijo y formato con IA

Por qué: se trabaja una lista de 70 precios sin ver los 1300, varias personas avanzan a la vez y cada cliente pide su archivo distinto.

- **Varios borradores.** Una lista solo puede estar en uno; si ya está en otro, el error dice en cuál. `POST /versions` exige `editable_list_ids`. Se revisa con bloqueo, así dos personas no la toman a la vez.
- **Productos.** El borrador guarda la unión, sin repetir, de los que tienen precio en sus listas. Agregar o quitar una lista los ajusta. `GET /versions/:id/product-options` y `POST /versions/:id/products` agregan uno que aún no tiene precio.
- **Publicar** solo toca las listas de esa versión. Una versión pasa a historial cuando otras ya cubrieron todas sus listas; puede haber varias vigentes.
- **Envío de listas** (`/tenant/price-updates/lists`): tarjetas, descarga, destinatarios, correo y bitácora, siempre con los precios en uso. No necesita versión ni borrador.
- **Formato con IA** (`/lists/:id/formats`): `turn` recibe instrucciones y hasta 3 archivos (Excel, PDF o foto) y regresa el diseño y la vista previa. La IA solo decide el diseño; productos y precios salen de la base. Se guarda para la lista o para un cliente; el del cliente manda.
- `turn` puede pasar del minuto: el servidor manda espacios para que nginx no corte. Si falla ya empezada la respuesta, llega `{ failed: true, message }` con estado 200.
- En PDF, ninguna clave o precio se parte: crece la columna y, si no cabe, baja la letra (`fitColumns`).
- **Corrección:** el envío a clientes registrados se rechazaba porque se pedía un UUID y el id de cliente es numérico.
- **Migración** `1799620000000-price-list-files-per-list`: tabla `price_list_formats` y bitácora por lista (`price_list_id`; la versión queda opcional).

## 2026-12-29 — El impuesto es del producto

Por qué: un precio nuevo en una lista donde el producto no tenía quedaba sin IVA ni IEPS.

- Al publicar, ese precio toma el impuesto que el producto ya usa en sus otras listas (el más repetido que no sea cero). Si no tiene en ninguna, queda en cero.
- Los precios que ya existían conservan su impuesto.
- Verdulería: se igualó el IVA/IEPS de 12 productos (14 precios) en todas sus listas, porque el impuesto es del producto y no de la lista.
- Solo aplica aquí. El catálogo sigue guardando el impuesto en cada precio, porque Maderería usa 8% y 16% en un mismo producto.

## 2026-12-29 — Agente de IA de precios

Por qué: preguntar cómo está un producto, qué precio conviene y actualizarlo desde un chat.

- `POST /tenant/price-updates/agent/turn` y `/agent/confirm`. Entra quien tenga `Read`, `ViewMenu` o `Costs`; cada herramienta y tarjeta revisa su permiso.
- **Consulta:** ficha del producto, historial, cambios de costo, alertas (al costo, poca ganancia, sin precio, sin costo, por cambiar, costo en otra presentación) y estado de las listas.
- **Tarjetas:** `save_prices`, `pull_costs` y `create_draft` (Update), `save_purchase_cost` (Costs) y `publish` (Publish). Los precios entran al borrador; si no hay, se crea al confirmar. Publicar se rechaza si el borrador cambió después de la tarjeta.
- **Precio recomendado** (`utils/price-advice.util.ts`): costo de hoy por el margen del producto en esa lista o el de la lista. Sin margen guardado, conserva el que tenía el precio con el costo anterior. Se redondea como en mostrador.
- Si el costo va al alza, agrega un precio que aguanta otra subida igual a la última, con tope de 15%.
- El costo es el de Compras; si no hay, el de la última orden recibida.
- Si el costo por unidad es más de 2.5 veces el precio, se entiende que está capturado por bulto: no recomienda y lo avisa.

## 2026-12-22 — Versiones del costo de compra

- `GET costs/:productId/history` devuelve `version` y `previous_cost`, hasta 200 versiones. El número sale del orden en `price_update_purchase_cost_logs`; no hay migración.
- `PUT costs/:productId` con el mismo costo y la misma nota no crea otra versión.
- Hoja: cada renglón trae `purchase_entry` (versión, total de versiones, costo, nota, fecha y quién). Es la última versión con el costo copiado en esa lista; en lo publicado solo cuentan las anteriores a `published_at`. El producto ligado trae la de su origen.
- `price_list_version_costs.note` es solo la nota de quien pone precios: traer costos ya no la escribe.
- Nuevo `GET versions/:id/products/:productId/history` (permiso `Read` o `ViewMenu`): versiones del costo y precios en las últimas 12 listas publicadas.

## 2026-12-23 — El costo de compra se trae al borrador cuando se pide

Motivo: la lista de costos es una sola y se mueve a diario; una versión debe conservar el costo con el que se hizo.

- `PUT /costs/:productId` solo actualiza la lista viva y su historial. Se quitan `applyPurchaseCost` y `draft_name`.
- `POST /versions/:id/products/:productId/pull-cost` trae el costo de un producto y recalcula sus precios y los ligados. `POST /versions/:id/refresh` trae todos y respeta los ajustados a mano.
- `GET /versions/:id` agrega `stats.cost_pending`; `/sheet` agrega el filtro `cost_pending` y `pending_cost` `{product_id, cost, updated_at}` por renglón (el kilo apunta a su caja). En lo publicado son 0 y `null`.
- `refresh`, `pull-cost`, `PATCH` de producto y `apply-margins` bloquean la versión y vuelven a revisar que siga en borrador: nada cambia una versión recién publicada.
- `refresh` ahora también recalcula precios cuando el costo regresa al de la versión vigente.
- Sin migración.

## 2026-12-22 — Costos de compra vivos

Motivo: el último costo que da Compras debe conservarse por producto, no por borrador.

- Migración `1799330000000`: `price_update_purchase_costs` (último costo), `price_update_purchase_cost_logs` (historial), `price_list_version_costs.purchase_cost` y `purchase_cost_at` (copia por versión) y permiso `price_updates:Costs` (se da a los roles que ya tenían `Update`).
- `GET /tenant/price-updates/costs` (`search`, `filter`: `all | recent | up | down | missing`), `PUT /costs/:productId` `{cost, note?}` y `GET /costs/:productId/history`. Un producto que sale de otro no se captura aquí.
- Al guardar, `applyPurchaseCost` lo escribe en el borrador abierto y recalcula precios y productos ligados solo si el costo cambió. Las versiones publicadas conservan su copia.
- Al crear un borrador, el costo base es el de Compras; si cambió contra la versión vigente, se recalculan los precios de ese producto.
- Orden del costo automático: Compras, versión vigente, última orden recibida. `average_is_manual` = ajustado en el borrador y distinto al de Compras.
- `GET /:id/sheet` agrega `purchase_cost` y `source_cost`. `no_purchase` cuenta los que no tienen costo de Compras ni orden.
- Cambiar `source_value` (kilos por caja) ahora también mueve el costo del producto ligado, no solo su precio.

## 2026-12-22 — Reglas de precio por producto

Motivo: el Excel de la verdulería calcula con costo por caja, margen por producto y kilo derivado de la caja. Antes solo había un margen por lista sobre la unidad base.

- Tabla `price_update_product_rules` (migración `1799320000000`): `cost_unit`, `cost_divisor`, `rounding` (`none | unit | cost_unit`), `margins` `{lista: %}`, `mirrors` `{lista: lista que copia}`, `source_product_id` + `source_operation` (`divide | multiply | add`) + `source_value`. **Sin renglón, el producto se calcula igual que antes.**
- `price_list_version_costs.note`: aviso de compras de esa versión.
- `average_cost` va por presentación; `cost_1` y `cost_2` siguen por unidad base y se multiplican por `cost_divisor` para el costo automático.
- `PATCH /:id/products/:productId` acepta también `note`, `cost_unit`, `cost_divisor`, `source_value` y `margins: [{price_list_id, margin_percent | null}]`. Cambiar solo `margins` no recalcula: el front manda los precios. Al cambiar costo o presentación se recalcula, se copian las listas espejo y se actualizan los productos ligados (`PriceRuleService.cascade`).
- `GET /:id/sheet` agrega `note`, `rule` y `dependents`; `GET /:id` agrega `product_margins` por lista.
- `cost_up` y `cost_down` comparan primero el costo base contra el anterior.

## 2026-12-22 — Costo base en lugar del promedio

- `average_cost` ahora es el **costo base** que captura el equipo de precios. Ya no se promedian C1 y C2: en verdura el costo cambia demasiado entre compras.
- Sin captura, el base es el de la versión vigente (`previous_average_cost`) y, si no hay, la última compra. `average_cost: null` regresa a ese valor.
- Las listas con margen se recalculan solo si el costo base cambió. En `PATCH /:id/products/:productId` se pueden mandar base y precios juntos: primero aplica el margen y luego respeta los `prices` enviados.
- Alza/baja: última compra contra la anterior. Filtros `cost_up` y `cost_down` en `/sheet`, y los mismos conteos en `stats`.
- Sin migración. Un borrador ya abierto toma la regla nueva con «Actualizar costos».

## 2026-12-09 — Precio actual en la hoja

- `GET /versions/:id/sheet` agrega `current_prices` por producto (lo que hoy tiene `product_prices`) para mostrarlo cuando la versión no trae precio.

## 2026-12-08 — Agregar y editar listas desde el borrador

`POST versions/:id/lists` agrega al borrador una lista activa (`price_list_id`) o crea una nueva (`name`, `margin_percent`) con `PriceListService.create`; entra a `price_list_ids` y `editable_list_ids` y copia sus precios en uso (`seedItems`). `PATCH versions/:id/lists/:listId` cambia `name`/`margin_percent` con `PriceListService.update`. Ambos solo en borrador y con permiso `Update` de actualización de precio. `GET versions/:id` devuelve `available_lists` (activas fuera del borrador). `PriceUpdatesModule` importa `ProductsModule`.

## 2026-12-06 — Número de lista consecutivo

`PriceListService` mantiene `list_number` consecutivo (1..n) por organización. Al crear sin número se pone al final; con número, entra ahí y se recorren las demás. `PATCH` con `list_number` mueve la lista, y al eliminar se cierran los huecos (`placeAt`, en una transacción). Migración: `1798500000000-number-price-lists`. Con número, `priceListLabel` devuelve `L{n}`.

## 2026-12-06 — Versiones de listas de precio

Se reemplaza la hoja directa por versiones (una "semana" con todas las listas). Solo puede haber un borrador y una versión vigente. Al publicar, la anterior pasa a **Reemplazada**. La migración es `1798400000000-create-price-list-versions`.

### Tablas

- `price_list_versions`: número consecutivo por organización, nombre, estado (`draft` / `published` / `superseded`), vigencia, notas, listas incluidas (`price_list_ids`), listas editables (`editable_list_ids`) y versión base.
- `price_list_version_costs`: una fila por producto con C1, C2, PC (manual o calculado), el PC anterior y los folios de las 2 últimas compras Recibidas.
- `price_list_version_items`: el precio por producto, lista y unidad, con `previous_price`.
- `price_list_version_sends`: bitácora de envíos y descargas.

### Endpoints (`/api/tenant/price-updates/versions`)

| Método | Ruta | Permiso |
|---|---|---|
| GET | `/` | Read |
| POST | `/` (crear borrador) | Update |
| GET / PATCH / DELETE | `/:id` | Read / Update / Update |
| GET | `/:id/sheet?filter=all\|cost_changed\|price_changed\|no_purchase\|no_price` | Read |
| PATCH | `/:id/products/:productId` | Update |
| POST | `/:id/apply-margins`, `/:id/refresh` | Update |
| POST | `/:id/publish` | Publish |
| GET | `/:id/export?list_id&format=pdf\|xlsx` | Read |
| GET / POST | `/:id/recipients`, `/:id/send` | Send |
| GET | `/:id/sends` | Read |

### Reglas

- Al crear el borrador se copian los precios vivos de todas las listas activas y se toma una foto de costos.
- Al cambiar C1, C2 o PC se recalculan solo las listas editables que tienen margen: `precio = PC × (factor / factor base) × (1 + margen/100)`.
- Al publicar, en una transacción, se escriben en `product_prices` solo los precios que cambiaron (con impuestos recalculados).
- La exportación incluye solo productos activos con precio > 0. El PDF de un borrador lleva la marca BORRADOR.
- El envío por correo usa la configuración de correo activa (Resend) y solo funciona con versiones publicadas.
- Permisos nuevos: `price_updates.Publish` y `price_updates.Send`, otorgados a los roles que ya tenían Update.
- Se eliminaron el controlador y el servicio anteriores (`/api/tenant/price-updates` y `/products/:productId`).

## 2026-11-04

Hoja para revisar el costo de las últimas compras y capturar precios de lista. El módulo `price_updates` queda prendido solo para la verdulería, en el rol Admin.

Menú: **Operación → Actualización de precio**. Ruta: `/price-updates`.

### Listas de precio

En **Gestionar listas de precios** cada lista tiene:

- **Número**: libre, no tiene que ser consecutivo. En la hoja se muestra como `L1`, `L3`, etc. Al pasar el cursor se ve el nombre completo y el margen.
- **Margen %**: opcional. Si está vacío, esa lista no se recalcula sola.

`POST` y `PATCH /api/tenant/price-lists` aceptan `list_number` (entero 1–9999 o `null`) y `margin_percent` (–100 a 999.99, dos decimales, o `null`).

### Hoja

`GET /api/tenant/price-updates?page=1&limit=40&search=`

- Incluye el catálogo completo, activos e inactivos, igual que Productos. Página de 40.
- Columna izquierda: código y nombre. Abajo, la unidad base.
- **C1** y **C2**: costo de las dos últimas órdenes de compra con estatus Recibida, convertido a la unidad base.
- **PC**: promedio de C1 y C2. Si solo hay una compra, ese costo es el promedio.
- Después, una columna por lista activa. Cada producto usa hasta dos unidades: la base a la izquierda y la siguiente a la derecha. El nombre de la unidad va dentro de la celda porque cambia por producto.

Los campos se ven como texto. Al hacer clic se vuelve input y al salir se guarda. No hay un input por celda.

Al cambiar C1, C2 o PC se recalculan las listas que tienen margen:

`precio = PC × (factor de la unidad / factor base) × (1 + margen / 100)`

Ese resultado se guarda en el precio de lista del producto. Un precio capturado a mano en una celda se conserva hasta que se vuelva a cambiar el costo. Si no coincide con el margen, la celda muestra un punto.

`PATCH /api/tenant/price-updates/products/:productId`

```json
{ "average_cost": 18.5 }
```

Recalcula las listas con margen. Para un precio suelto:

```json
{
  "prices": [
    { "price_list_id": "uuid", "product_uom_id": "uuid", "price": 24.5 }
  ]
}
```

C1 y C2 no se guardan: al recargar vuelven a salir de las compras. Los precios de lista sí quedan guardados.

Permisos: `price_updates:ViewMenu`, `price_updates:Read`, `price_updates:Update`.
