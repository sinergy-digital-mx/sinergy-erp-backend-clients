# Producto: se pesa en el punto de venta

## 2026-12-09 — Campo `sells_by_weight` y submódulo Báscula

- `products.sells_by_weight` (tinyint, default 0). Entra en crear/editar producto (`CreateProductDto`), se copia al duplicar y viaja en el resumen de inventario del POS (`sells_by_weight`).
- Submódulo `pos_scale` (hijo de `pos`): prendido solo en La Verdulería (`tenant_modules`). Constante `POS_SCALE_SUBMODULE`.
- Migración `1798990000000-pos-scale-submodule`: agrega la columna, crea el submódulo y marca "se pesa" los productos de La Verdulería con unidad de kilo.
- Uso: el POS abre "Pesar" solo con submódulo + producto marcado + unidad de kilo. Detalle en el frontend: `features/pos/docs/UI_POS_SCALE.md`.
- **Correr la migración antes de publicar el backend** (`migrationsRun` está apagado): sin la columna, las consultas de productos fallan.
