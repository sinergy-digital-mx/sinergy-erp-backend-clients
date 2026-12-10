# Producto: se pesa en el punto de venta

## 2026-12-09 — Filtro `weigh` y `has_weight_uom` en el listado

- `GET /tenant/products?weigh=yes` = `sells_by_weight = 1`; `weigh=no` = no se pesa pero tiene unidad de kilo.
- Cada fila del listado trae `has_weight_uom` (unidad Kilo/Kilogramo/kg asignada).

## 2026-12-09 — Configuración por organización (`pos_settings`)

- Tabla `pos_settings` (`tenant_id` único, `weigh_enabled`). Endpoints `GET /tenant/pos-settings` (cualquier usuario con sesión) y `PUT /tenant/pos-settings` (`settings:ViewMenu`). Código en `api/pos-configuration/` (`PosSettingsService`, `PosSettingsController`).
- Migración `1799000000000-pos-settings-weigh`: crea la tabla, prende La Verdulería y borra el submódulo `pos_scale`.
- `sells_by_weight` del producto se queda: significa "se puede pesar".

## 2026-12-09 — Campo `sells_by_weight` y submódulo Báscula

- `products.sells_by_weight` (tinyint, default 0). Entra en crear/editar producto (`CreateProductDto`), se copia al duplicar y viaja en el resumen de inventario del POS (`sells_by_weight`).
- Submódulo `pos_scale` (hijo de `pos`): prendido solo en La Verdulería (`tenant_modules`). Constante `POS_SCALE_SUBMODULE`.
- Migración `1798990000000-pos-scale-submodule`: agrega la columna, crea el submódulo y marca "se pesa" los productos de La Verdulería con unidad de kilo.
- Uso: el POS abre "Pesar" solo con submódulo + producto marcado + unidad de kilo. Detalle en el frontend: `features/pos/docs/UI_POS_SCALE.md`.
- **Correr la migración antes de publicar el backend** (`migrationsRun` está apagado): sin la columna, las consultas de productos fallan.
