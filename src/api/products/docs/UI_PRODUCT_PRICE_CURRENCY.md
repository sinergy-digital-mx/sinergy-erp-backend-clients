# UI — Moneda del precio de venta

## 2026-12-10 — Precio en USD

Pedido por la Maderería: lo de importación lo venden en dólares y capturaban el precio en USD como si fuera MXN (RSINC20, margen -770%).

- `product_prices.currency` (`MXN` | `USD`, por omisión `MXN`). Migración `1799045000000-add-currency-to-product-prices`: **correrla antes de desplegar**, la entidad la lee en cada consulta.
- `POST/PATCH /tenant/products/:id/prices` aceptan `currency`.
- Un precio en USD se vende en pesos con el tipo de cambio del día (pantalla Cambio USD/MXN; si hoy no hay, el último anterior, igual que caja). Lo convierten `buildPriceMap` (inventario/caja/OV) y `loadActivePrices` (catálogo de cotizaciones) con `utils/sale-price-currency.util.ts`.
- Cada opción de precio trae `price` y `total` ya en pesos, más `price_currency`, `original_price` y `exchange_rate`. Si no hay T.C., el precio en USD no se ofrece (no se cobra el número en dólares como pesos).
- Pendiente: reportes, valuación a precio de lista, exportaciones y versiones de listas siguen leyendo el número sin convertir.
