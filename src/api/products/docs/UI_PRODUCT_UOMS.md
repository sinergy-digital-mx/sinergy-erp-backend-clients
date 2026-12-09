# UI — Unidades del producto (product_uoms)

## 2026-12-08 — PRD-05: flujo de unidades arreglado

Problemas en Verdulería: "no puedo borrar una unidad", "la crea y luego no la deja editar".

**Causas encontradas**
- La UI guardaba un POST/PATCH por fila en paralelo. Al cambiar la base chocaban ("Ya existe una UoM base") y quedaban filas creadas en el servidor que la pantalla seguía viendo como nuevas → al volver a guardar: "ya está asignada".
- El select de "UOM padre" usaba el id de fila, pero en BD se guarda el id de catálogo: tras recargar se veía vacío y al guardar se borraba el padre. La opción "Ninguno" mandaba el texto `"null"`.
- Al borrar, la fila no desaparecía (app sin zone.js) y el segundo intento daba 404; el error real nunca se mostraba. Además `DELETE` pedía `Product:Delete`.
- `resolveProductUomForLine` (cotizaciones/ventas) ligaba sola cualquier unidad del catálogo con factor 1 aunque el producto ya tuviera base: unidades "sueltas" con conversión falsa.

**Cambios**
- `PUT /api/tenant/products/:productId/uoms` `{ uoms: [{ id?, uom_catalog_id, factor, is_base, parent_uom_id? }] }`: guarda todas las filas en una transacción. Exactamente una base (factor 1, sin padre), sin unidades repetidas, padre = otra unidad del producto (`uom_catalog.id`). No borra filas omitidas. El `PATCH` por fila usa la misma lógica.
- Una unidad ya usada (cotizaciones, ventas/POS, compras, lotes, kardex, transferencias, suscripciones) no cambia de unidad ni de factor; la base no se cambia si la base actual ya se usó. El 400 dice dónde se usa.
- `DELETE …/uoms/:id`: permiso `Product:Update`. 400 claro si es la base o si ya se usó ("ya se usa en 1 orden de compra"). Si se puede, borra también sus descuentos (antes quedaban como "todas las unidades") y renglones de borradores de actualización de precios; precios y costos se van por cascada.
- `POST …/uoms` valida que la unidad sea del catálogo de la organización; sin base, la primera queda como base.
- `resolveProductUomForLine`: solo liga sola una unidad cuando el producto no tiene ninguna (queda como base). Si ya tiene base → 400 "La unidad "Caja" no está asignada a SKU · Nombre. Agrégala…".

**Datos Verdulería (2026-12-08, solo lectura):** 377 productos, 379 filas, una base por producto, sin unidades de otra organización ni padres huérfanos. No hace falta reparar datos.
