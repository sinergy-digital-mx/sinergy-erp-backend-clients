# Productos por medida

Productos que se venden en varios tamaños con un solo SKU (p. ej. covers de 2, 4, 6, 12 pies). El precio se captura por unidad base (p. ej. pie) y en el punto de venta se cobra precio × medida × piezas.

## 2026-12-03 — Alta de la función

- `products.sells_by_measure` (tinyint, default 0) y `products.measure_options` (JSON, medidas habilitadas en la unidad base). Se editan con `PATCH /api/tenant/products/:id` (`sells_by_measure`, `measure_options`); el servicio quita repetidos, negativos y ordena.
- `inv_s_sales_order_details.measure` e `inv_s_quotation_details.measure` (decimal 12,3, null en líneas normales). La línea manda `quantity = piezas × medida` en la unidad del producto y `unit_price` por unidad, así totales, impuestos, descuentos y el surtido FIFO no cambian (se descuenta la cantidad en la unidad del producto). `measure` solo sirve para mostrar "3 × 6 pie".
- Cotización → orden de venta conserva `measure`. Las líneas de ventas y cotizaciones POS en curso (`pos-shifts`) regresan `measure`.
- `GET /api/tenant/inventory/pos/summary` agrega `sells_by_measure` y `measure_options` por producto.
- Migración: `1798200000000-add-product-variable-measures.ts`.
