# UI — SKU bloqueado y "Duplicar con otro SKU"

## 2026-12-08 — PRD-03: el SKU solo cambia si el producto no tiene registros

Decisión del cliente (Verdulería): cambiar el SKU de un producto con historia rompe reportes y búsquedas. Si el producto ya tiene registros, el SKU no se cambia; se recomienda desactivarlo y crear uno nuevo con los mismos datos y otro SKU.

**Registros que bloquean** (`services/product-usage.service.ts`): cotizaciones, órdenes de venta / ventas de POS (las facturas cuelgan de ellas), órdenes de compra (incluye producto recibido como sustituto), lotes, movimientos de inventario (kardex), transferencias, auditorías y suscripciones de servicio.

- `GET /api/tenant/products/:id` agrega `has_records`, `sku_locked` y `record_usage` (`[{ key, label: "2 órdenes de compra", count }]`).
- `PATCH /api/tenant/products/:id` con otro `sku` y registros → **400** "No se puede cambiar el SKU: el producto ya tiene registros (…). Desactiva este producto y crea uno nuevo…".
- `POST /api/tenant/products/:id/duplicate` `{ sku }` · permiso `Product:Create`. Copia datos, unidades, precios, costos de proveedor, descuentos y atributos (no foto ni SKU externo, son únicos). Desactiva el original si no tiene existencia ni transferencias abiertas; si no, lo deja activo y responde `source_kept_active_reason`.

```json
{ "product_id": "…", "source_product_id": "…", "source_deactivated": true, "source_kept_active_reason": null }
```
