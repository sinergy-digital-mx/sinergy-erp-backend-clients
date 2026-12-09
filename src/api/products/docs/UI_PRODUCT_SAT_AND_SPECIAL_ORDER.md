# API — Productos: SAT y sobre pedido

## 2026-12-08 — Tamaños como submódulo

- Nuevo submódulo `product_sizes` (hijo de Productos), prendido solo en Maderia Zona Norte. Sin él no aparece la pestaña Tamaños y el backend no deja activar la venta por tamaño.
- Migración `1798920000000-product-sizes-submodule.ts`.

## 2026-12-08 — Sobre pedido pasa a submódulo de Productos

- Ya no tiene permisos propios. Visible si el submódulo está prendido para la organización; marcarlo pide `products:Update`.
- Migración `1798910000000-submodules-parent-and-special-orders.ts`.

## 2026-12-08 — Sobre pedido se prende por organización

- Nuevo módulo `special_orders` ("Sobre pedido") con permisos `special_orders:Read` (ver casilla, etiqueta, avisos y lista en Compras) y `special_orders:Update` (marcar el producto).
- Encendido solo en Verdulería; en las demás organizaciones (ej. Madereria) queda apagado y no se ve nada de Sobre pedido. Se prende o apaga desde los módulos de la organización, y por rol desde sus permisos.
- Migración `1798900000000-create-special-orders-module.ts`. `GET tenant/purchase-orders/special-orders` pide `special_orders:Read`; el aviso `special-order:quoted` solo sale si el módulo está prendido.

## 2026-12-08 — Sobre pedido, descripción en factura y catálogo SAT

Migración `1798700000000-products-special-order-sat-keys`:
- `products.is_special_order` (PRD-01) y `products.invoice_description` (PRD-02). Se aceptan en crear/editar producto.
- Tabla `sat_product_keys` con el catálogo c_ClaveProdServ (52,513 claves, `catCFDI_V_4_20261204.xls` del SAT). Datos en `src/database/seeds/data/sat-product-keys.json`.
- `ProductService.assertSatClave`: al crear o cambiar la clave SAT valida 8 dígitos, que exista y que esté vigente. Si la clave no cambia no se valida (productos importados con claves viejas).
- `GET tenant/catalogs/sat-product-keys?q=` (por inicio de clave o descripción/palabras similares, máx. 30) y `GET tenant/catalogs/sat-product-keys/:code`.
- La factura usa `invoice_description` antes del nombre (`lineConceptName`, factura global y autofactura).
