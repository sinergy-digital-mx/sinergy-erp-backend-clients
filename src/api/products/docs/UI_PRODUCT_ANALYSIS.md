# UI — Pestaña "Análisis" del producto

## 2026-12-08 — PRE-03: costo promedio, margen objetivo y precio recomendado

Nueva pestaña en el catálogo (aparte de "Margen", que explica lotes). Visible con el permiso de ver margen de inventario, como Proveedores y Margen.

- Campo nuevo `products.target_margin_percent DECIMAL(6,2) NULL` (migración `1798800000051-add-product-target-margin`). Se guarda con `PATCH /api/tenant/products/:id`.
- `GET /api/tenant/products/:id/analysis` · `Product:Read` (`services/product-analysis.service.ts`).
  - **Costo promedio**: promedio de las 2 últimas compras Recibidas en unidad base, el mismo de Actualización de precios (`PriceUpdateDataService.loadPurchases` + `meanCost`). Sin compras: promedio de costos de proveedor en MXN (`cost_source = vendor_costs`).
  - **Último costo**: la compra recibida más reciente (folio y fecha).
  - **Precio recomendado** por unidad: `priceFromMargin` = costo × (factor / factor base) × (1 + margen / 100), la fórmula de las listas con margen.
  - **Por lista activa**: precio actual y margen real = (precio / costo de la unidad − 1) × 100.
