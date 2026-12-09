# Mermas (módulo `waste`)

## 2026-12-08 — Creación del módulo

Módulo nuevo para registrar mercancía que no se puede vender (INV-02) y la merma que llega en una recepción de compra (INV-01). Toda merma de un lote descuenta existencia y deja la salida `waste` ("Salida por merma") en el kardex, así el inventario cuadra.

---

## Estructura

| Pieza | Ruta |
|---|---|
| Entidad | `src/entities/waste/waste-record.entity.ts` (tabla `inv_s_waste_records`) |
| Enums | `src/entities/waste/waste.enums.ts` (origen, motivo, seguimiento) |
| Servicio | `src/api/waste/waste.service.ts` |
| Controlador | `src/api/waste/waste.controller.ts` (`/tenant/waste`) |
| DTOs | `src/api/waste/dto/waste.dto.ts` |
| Migración | `src/database/migrations/1798820000001-create-waste-module.ts` |

## Datos

| Campo | Notas |
|---|---|
| `folio` | `MER-000001`, consecutivo por organización |
| `source` | `purchase_receipt` (recepción de compra) · `inventory` · `return` (devolución) |
| `product_id`, `inventory_batch_id`, `warehouse_id` | Del lote |
| `quantity`, `uom_id` | En la UOM base del lote (la del kardex) |
| `unit_cost`, `total_cost` | MXN congelado al registrar (mismo costo que usa el kardex) |
| `reason` | `quality` Calidad · `expiration` Caducidad · `damage` Maltrato · `return` Devolución · `other` Otro |
| `notes`, `evidence_url` | Opcionales |
| `purchase_order_id`, `vendor_id`, `purchase_order_reception_id` | Si el lote viene de una OC |
| `resolution_status` | Solo mermas de compra: `pending` · `replaced` (repuesto por proveedor) · `credit_note` (nota de crédito) · `absorbed` (absorbido) |
| `resolution_date`, `resolution_notes`, `resolved_by` | Seguimiento |

El seguimiento con proveedor se abre solo (`pending`) en mermas de recepción. En mermas de inventario se abre si el lote viene de una OC y se marca `claim_vendor`.

## Endpoints

| Método | Ruta | Permiso |
|---|---|---|
| GET | `/tenant/waste?from&to&source&reason&resolution_status&warehouse_id&product_id&search&page&limit` | `waste:Read` o `waste:ViewMenu` |
| GET | `/tenant/waste/report?from&to&warehouse_id` | `waste:Read` |
| GET | `/tenant/waste/batches?search=` | `waste:Create` (lotes con existencia) |
| GET | `/tenant/waste/:id` | `waste:Read` |
| POST | `/tenant/waste` | `waste:Create` |
| PATCH | `/tenant/waste/:id/resolution` | `waste:Update` |

`GET /tenant/waste` regresa `data`, `total` y `stats` (`total_cost`, `pending_count`, `pending_cost`, `recovered_cost`, `by_reason[]`, `by_source[]`) del periodo filtrado.

`GET /tenant/waste/report` regresa `by_product[]` (cantidad, costo total y costo por motivo) y `by_period[]` (por mes).

### POST `/tenant/waste`

```json
{
  "inventory_batch_id": "uuid",
  "quantity": 2.5,
  "reason": "expiration",
  "source": "inventory",
  "notes": "Se maduró",
  "evidence_url": null,
  "claim_vendor": false
}
```

En una transacción: bloquea el lote, valida que haya existencia, descuenta `available_quantity`, guarda la merma y escribe la salida `waste` en el kardex (`reference_type = waste_record`).

## Permisos y activación

- Módulo `waste` (categoría `inventory`), entidad `Waste`, permisos `waste:ViewMenu/Read/Create/Update`.
- La migración lo deja apagado para todas las organizaciones y **encendido en Verdulería**. El rol Admin recibe todos los permisos.

## Pendiente

- No hay cancelación de una merma (requeriría reingresar al lote).
- `evidence_url` es texto; falta subir foto directo.
