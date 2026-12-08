# API — Productos: SAT y sobre pedido

## 2026-12-08 — Sobre pedido, descripción en factura y catálogo SAT

Migración `1798700000000-products-special-order-sat-keys`:
- `products.is_special_order` (PRD-01) y `products.invoice_description` (PRD-02). Se aceptan en crear/editar producto.
- Tabla `sat_product_keys` con el catálogo c_ClaveProdServ (52,513 claves, `catCFDI_V_4_20261204.xls` del SAT). Datos en `src/database/seeds/data/sat-product-keys.json`.
- `ProductService.assertSatClave`: al crear o cambiar la clave SAT valida 8 dígitos, que exista y que esté vigente. Si la clave no cambia no se valida (productos importados con claves viejas).
- `GET tenant/catalogs/sat-product-keys?q=` (por inicio de clave o descripción/palabras similares, máx. 30) y `GET tenant/catalogs/sat-product-keys/:code`.
- La factura usa `invoice_description` antes del nombre (`lineConceptName`, factura global y autofactura).
