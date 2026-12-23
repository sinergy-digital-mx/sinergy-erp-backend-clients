# Listas de flete

Submódulo `product_freight` (Flete, hijo de Productos). Flete por pieza según cuántas piezas se piden; el vendedor decide en el punto de venta si lo cobra.

## 2026-12-22 — Alta de la función

- `product_freight_lists`: nombre, activa y `tiers` (`[{ pieces, price }]`, precio por pieza **con IVA**). Empieza en 1 pieza y no repite piezas; con más piezas que el último escalón se cobra el último.
- `products.freight_list_id`: lista activada en el producto (una por producto).
- Servicio **FLETE** (clave SAT 78101801, unidad Servicio): se crea solo la primera vez. El flete se vende y factura como renglón aparte.
- `freight_list_id` en líneas de OV y cotización: en el producto = lleva flete; en FLETE = lista de donde salió el precio. Pasa de cotización a OV.
- Una venta POS con flete se guarda con `sale_scope` combinado (producto + servicio); sin flete sigue igual.
- Endpoints `tenant/freight-lists`: `GET`, `POST`, `PATCH :id`, `DELETE :id`, `PATCH assign` (`{ product_ids, freight_list_id | null }`) con permisos de Productos; `GET pos` con `inventory:read`.
- Vender sin existencia no cambia: con o sin flete solo se puede cotizar.
- Migración `1799340000000-product-freight-lists.ts`: prendido solo en Maderia Zona Norte, con la lista «Cubiertas B.C.N. 2026» (1 a 10 piezas) sin productos asignados.
