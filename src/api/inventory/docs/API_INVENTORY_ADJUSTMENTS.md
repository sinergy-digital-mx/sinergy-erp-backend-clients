# Ajustes de inventario (AJI) — API

## 2026-12-29 — Entrada manual y reclasificación

Antes la existencia solo entraba por compra, transferencia o importación de Excel; las auditorías no podían crear existencia de un producto sin lotes. Caso de origen (Maderería): 12 pies de BARRA BASI-K CALCUTTA (KB492501) capturados con otro código. Este módulo da de alta existencia **con autorización** y deja todo en el kardex.

### Modelo

```
Ajuste AJI-000001 (un almacén)
 └── Renglón
      ├── Reclasificación: sale X del lote origen (producto mal capturado)
      │                    → entra Y del producto correcto (lote nuevo)
      └── Entrada manual:  entra Y con costo capturado (lote nuevo), foto opcional
```

| Concepto | Regla |
|---|---|
| Estados | `draft` → `submitted` → `posted`. Rechazar regresa a `draft` con el motivo. Cancelar desde `draft` o `submitted`. |
| Reclasificación | Cantidad que sale (unidad del lote origen) y cantidad que entra (unidad del producto destino), capturadas por separado. No acepta el mismo producto y unidad. |
| Costo heredado | `costo nuevo = costo unitario origen × cantidad que sale ÷ cantidad que entra`. El valor total del inventario no cambia. Se fija al autorizar; en borrador se muestra estimado (`unit_cost_estimated: true`). |
| Entrada manual | Costo unitario MXN obligatorio (> 0). No toca proveedores ni cuentas por pagar. |
| Motivo | `capture_error`, `count_surplus`, `undocumented_return`, `other` (este exige nota). |
| Evidencia | Foto opcional por renglón: JPG/PNG/WEBP, máx. 10 MB, en S3 (`<tenant>/inventory-adjustments/<id>/evidence/`). |
| Autorizar | Una transacción: baja el lote origen, crea el lote nuevo (`source_tag_identifier = 'AJUSTE'`, hereda pedimento en reclasificación) y escribe el kardex. Si el origen ya no tiene la existencia, no aplica nada. |

### Kardex (`inv_s_stock_ledger`)

- `reclassification`: salida (−) en el lote origen y entrada (+) en el lote nuevo.
- `manual_entry`: entrada (+) en el lote nuevo.
- `reference_type = 'inventory_adjustment'`, `reference_folio = AJI-…`, `notes` = motivo y nota.
- Existencia de inventarios: estos movimientos suman en la columna **Ajustes**.
- Historial del lote: «Entrada por reclasificación», «Salida por reclasificación», «Entrada manual».

### Costo del lote sin OC

`inv_s_batches.unit_cost_mxn` (nuevo, nullable) guarda el costo de lotes creados por ajuste. Lo usan: valuación del kardex, estadísticas de inventario (costo) y el detalle del lote (`unit_cost`, `payment_currency = MXN`). El panel de margen sigue usando los costos configurados del producto para estos lotes.

### Permisos (entidad `InventoryAdjustment`, módulo Inventario)

| Permiso | Uso |
|---|---|
| `InventoryAdjustment:Read` | Lista, detalle, resumen, foto |
| `InventoryAdjustment:Create` | Crear, renglones, foto, enviar, cancelar, búsquedas |
| `InventoryAdjustment:Authorize` | Autorizar y rechazar |

La migración los asigna solo a roles administradores. Otros roles los reciben desde Roles y permisos.

### Endpoints (`/api/tenant/inventory/adjustments`)

| Método | Ruta | Permiso |
|---|---|---|
| GET | `/` (`search`, `status`, `warehouse_id`, `billing_branch_id`, `fiscal_configuration_id`, `batch_id`, `created_from`, `created_to`, `page`, `limit`) | Read |
| GET | `/summary?months=6&fiscal_configuration_id=` — por mes: ajustes, renglones y valor de entradas manuales y reclasificaciones | Read |
| GET | `/lookup/products?search=` — productos activos (aunque no tengan lotes) con sus unidades | Create |
| GET | `/lookup/source-batches?warehouse_id=&search=` — lotes con existencia y costo | Create |
| GET | `/:id` | Read |
| POST | `/` `{ warehouse_id, notes? }` | Create |
| PATCH | `/:id` `{ notes }` | Create |
| POST / PATCH | `/:id/lines`, `/:id/lines/:lineId` `{ line_type, reason, notes?, source_batch_id?, source_quantity?, product_id, uom_id?, quantity, unit_cost_mxn? }` | Create |
| DELETE | `/:id/lines/:lineId` | Create |
| POST / DELETE | `/:id/lines/:lineId/evidence` (multipart `file`) | Create |
| GET | `/:id/lines/:lineId/evidence` → `{ url }` (15 min) | Read |
| POST | `/:id/submit` | Create |
| POST | `/:id/authorize` `{ notes? }` | Authorize |
| POST | `/:id/reject` `{ reason }` | Authorize |
| POST | `/:id/cancel` `{ notes? }` | Create |

### Migración

`1799600000000-inventory-adjustments.ts` (`InventoryAdjustments1799600000000`): enum del kardex, `inv_s_batches.unit_cost_mxn`, tablas `inv_s_inventory_adjustments` / `inv_s_inventory_adjustment_lines`, entidad y permisos.
