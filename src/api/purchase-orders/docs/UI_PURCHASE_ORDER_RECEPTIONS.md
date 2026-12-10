## 2026-12-10 — Pesaje en la recepción

- `POST` de recepción: cada `received_items[]` acepta `received_weight` (kilos totales de la línea). Se convierte a la unidad base con la UOM Kilo del producto y da un factor real por unidad de la línea, que se usa para el lote (`initial_quantity`), `received_converted_quantity` y la merma. Sin UOM Kilo → 400.

