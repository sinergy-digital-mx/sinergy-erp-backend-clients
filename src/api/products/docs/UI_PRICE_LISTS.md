# UI — Listas de precio

## 2026-12-29 — Orden de las listas y búsqueda con errores

- Todas las rutas entregan las listas en el mismo orden (`utils/price-list-order.util.ts`) y el punto de venta ya no recibe listas inactivas.
- Si una búsqueda de productos no da resultados, se corrigen las palabras de 4 letras o más que no existen en el catálogo («ruset» → «russet») y se busca otra vez.

## 2026-12-29 — Verdulería: un solo catálogo

- Las dos razones sociales comparten productos. Caja, docena, mazo y saco del mismo producto son unidades del mismo registro; los empacados chicos y los preparados quedan aparte.
- Se crearon 962 productos (los que venían en $0 quedaron sin precio) y dos listas de Central de Verduras Tijuana: «Mr. Tienda» y «Mr. Tienda mayoreo».
- 39 productos repetidos se unieron: precios, órdenes, cotizaciones y reglas pasaron al que queda; el repetido quedó desactivado.
- Los precios se cargaron sin IVA ni IEPS, como los que ya había.

## 2026-12-19 — Listas por sucursal
- Migración `1799290000000-price-lists-by-branch`: `product_price_lists.billing_branch_id` (NULL = todas) y submódulo `price_lists_by_branch` (hijo de Productos), prendido solo para La Góndola de la Venecia. Aplicada a mano en la base.
- `PriceListService`: valida que la sucursal sea de la organización y de la razón social de la lista; `findAll` acepta `billing_branch_id` y regresa `sucursal`; duplicar copia la sucursal o usa la nueva.
- Precio en POS: `InventoryService.buildPriceMap` (resumen por sucursal) y `GET tenant/products/:id/prices?billing_branch_id=` filtran listas de otra sucursal y ponen primero la de la sucursal. Sin sucursal todo queda como antes.

## 2026-12-16 — Listas por razón social y Duplicar

Cada lista puede ser de una razón social. Así una empresa con dos razones sociales maneja precios distintos para cada una.

- `product_price_lists.fiscal_configuration_id`: NULL = la lista aplica a todas las razones (lo de siempre). Migración `1799230000000-price-lists-by-fiscal`.
- Submódulo `price_lists_by_fiscal` (hijo de Productos, «Listas por razón social»). Con él prendido la razón social es obligatoria al crear, editar o duplicar. Prendido solo para La Verdulería; la maderería y las demás siguen con listas para todas.
- Al vender solo salen los precios de las listas de la razón social de la venta o de todas. Lo filtran `InventoryService.buildPriceMap` (resumen de sucursal: alta de orden, IA, punto de venta; resumen de inventario con `fiscal_configuration_id`) y `ProductService.loadActivePrices` (catálogo sin existencias y servicios).
- `GET /api/tenant/price-lists?fiscal_configuration_id=` filtra; cada lista trae `fiscal_configuration_id` y `razon_social`.
- `POST /api/tenant/price-lists/:id/duplicate` `{ name, fiscal_configuration_id }`: copia la lista con todos sus precios (producto, unidad, impuestos, moneda) al final de la numeración.
- Listas del cliente (`GET /customers/:id/price-lists`) traen `fiscal_configuration_id` de la lista.
- Actualización de precio: cada lista trae `razon_social`; el PDF/Excel de la lista sale con la razón social de la lista (nombre y logo).

## 2026-11-04

Cada lista puede llevar un número y un porcentaje de margen. Los dos son opcionales.

- El número no tiene que ir en orden ni ser consecutivo. Sirve para identificar la lista (`L1`, `L4`) en Actualización de precio.
- El margen se usa en esa hoja para proponer el precio sobre el costo promedio. Si queda vacío, la lista no se recalcula sola.

Se capturan en **Gestionar listas de precios** y al crear una lista desde el producto.

`POST /api/tenant/price-lists` y `PATCH /api/tenant/price-lists/:id`:

```json
{
  "name": "Mayoreo",
  "list_number": 1,
  "margin_percent": 18,
  "description": ""
}
```

`list_number` en `null` quita el número. `margin_percent` en `null` quita el margen.

## 2026-11-20 — Precio de los márgenes

Una lista puede marcarse como predeterminada de márgenes. Solo puede haber una.

Esa marca no cambia ventas, cotizaciones ni punto de venta. Solo dice qué precio usar en:

- Inventario totalizado: columna Precio y el margen de la fila y de cada lote.
- Margen del producto (`GET /tenant/inventory/products/:id/margin`) y el del detalle de lote.
- El valor de venta de las cards de inventario.
- El precio de venta que se guarda en movimientos de inventario nuevos.

Si el producto no tiene precio en esa lista, se usa la lista activa más antigua que sí tenga precio. Si ninguna está marcada, el comportamiento sigue igual: la lista activa más antigua.

Hoy, sin marca, el inventario no muestra la última lista creada. Muestra la primera que se creó y sigue activa.

Se marca en el detalle del producto, en Precios, y en **Gestionar listas de precios**. Al crear una lista desde el producto también se puede prender.

`is_margin_default: true` en `POST /api/tenant/price-lists` o `PATCH /api/tenant/price-lists/:id` apaga la marca de las demás. `false` la quita y los márgenes vuelven a la lista activa más antigua.
