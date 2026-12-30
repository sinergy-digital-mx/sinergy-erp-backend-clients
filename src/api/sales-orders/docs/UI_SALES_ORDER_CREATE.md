# UI — Crear orden de venta (razón social → sucursal)

**2026-11-02 — para envío.** Checkbox **Para envío** → `for_shipping`. También en POS al registrar la venta. Si no se marca, `PATCH /sales-orders/:id/for-shipping`. Ver `UI_SALES_ORDER_FOR_SHIPPING.md`.

**2026-10-14 — moneda de la orden.** En el alta manual, combo **Moneda de la orden**: `MXN` (default) o `USD`. Body: `currency`. Si es `USD`, el API guarda el tipo de cambio del día en `exchange_rate`. Sin tipo de cambio responde 400. POS no manda `currency` aquí: se elige al cobrar. La factura sale en la misma moneda que la orden.

Contrato para Pollux. Igual que OC en la cascada **razón social → sucursal**. A diferencia de OC, **no hay almacén** en el alta: la OV vende inventario de **todos los almacenes de esa sucursal**.

**POS no cambia.** Sigue mandando `warehouse_id` + `fiscal_configuration_id`. Ver `src/api/pos-shifts/docs/UI_POS_FLOW.md`.

---

## 2026-12-30 — Unidades de venta en `products-summary`
- Cada producto trae `uoms`: todas sus unidades con `factor`, precios propios (`pricing_options`) y existencia en esa unidad. Aplica a órdenes y cotizaciones. Lo que se vende por medida solo trae la suya.
- El precio sugerido del catálogo sin existencia es solo de la unidad base; antes mezclaba el de todas.

## 2026-12-29 — Compras del cliente por producto
- `GET sales-orders/product-movements/:productId/customers/:customerId` regresa sus últimas 10 compras: fecha y precio sin IVA, con descuento del renglón.

## 2026-12-28 — Documento y cobro de la entrega
- Crear y modificar aceptan `delivery_document` y `delivery_payment`. `creation-settings` manda `delivery_billing`.

## 2026-12-11 — Órdenes manuales a caja, por razón social

- Columna `fiscal_configurations.manual_orders_to_caja` (migración `1799090000000`, por defecto 1 = comportamiento anterior).
- `GET /tenant/sales-orders/creation-settings` trae `manual_caja: [{ id, razon_social, manual_orders_to_caja }]`; `PUT /tenant/sales-orders/creation-settings/manual-caja` con `{ items: [{ fiscal_configuration_id, manual_orders_to_caja }] }` (solo razones sociales de la organización; requiere `sales_orders:Update`).
- Apagado: `can_send_to_collection = false` («Esta razón social no cobra órdenes manuales en caja») y la OV no sale en Contabilidad · punto de venta.

## 2026-12-11 — Fecha de entrega por definir

- Columna `delivery_date_pending` (migración `1799080000000`). `PATCH /sales-orders/:id/delivery-date` `{ expected_delivery_date: AAAA-MM-DD }` pone la fecha y la quita de pendiente (no en Cancelada/Entregada); emite `sales-order:backorder-dated`. Guardar la orden completa con fecha también la quita.
- `GET /sales-orders/backorders/waiting` agrega `delivery_date_pending` por orden y `pending_date_count` (badge de Ventas); las sin fecha van primero.

## 2026-12-11 — Órdenes por faltante

- Columnas `backorder_of_id` y `backorder_reason` (migración `1799070000000-sales-order-backorder`).
- `POST /tenant/sales-orders/:id/hold-stock` («Reservar ahora»): aparta lo que haya; si alcanza todo pasa a Reservada y entra a Mesa de Control.
- `GET /tenant/sales-orders/backorders/waiting`: órdenes por faltante en Creada. El detalle (`GET :id`) trae `backorder_links { parent, children }`.
- Al recibir una OC (`ReceiptService.receive`), con el interruptor encendido se intentan apartar las órdenes por faltante que esperan esos productos (fecha de entrega más próxima primero).

## 2026-12-10 — Hora de entrega

- Columna `inv_s_sales_orders.expected_delivery_time` (TIME, opcional; migración `1799060000000-sales-order-delivery-time`). En el alta/edición: `expected_delivery_time` «HH:mm».

## 1. Modal — tab Información

Dos combos en cascada (obligatorios), en este orden. **Quitar el dropdown Almacén.**

| # | Campo UI | Body POST | Catálogo |
|---|----------|-----------|----------|
| 1 | **Razón social** * | `fiscal_configuration_id` | Fiscales activas |
| 2 | **Sucursal** * | `billing_branch_id` | Sucursales de esa razón |
| 3 | **Cliente** * | `customer_id` | Búsqueda de clientes |
| 4 | **Fecha de entrega** * | `expected_delivery_date` | Date |
| 5 | **Tipo de orden** * | `sale_scope` | `inventory` (Inventario) · `services` (Servicios) · `combined` (Productos y servicios). Default `inventory`. POS ignora el valor. |
| 5b | **Moneda de la orden** * | `currency` | `MXN` o `USD`. Default `MXN`. Toda la orden y su factura. En USD hace falta tipo de cambio del día. |
| 6 | Checkbox selección/armado | `requires_selection_assembly` | Solo si `sale_scope` no es `services` y `warehouse_control` está enabled. **No** en Divino. Ver `UI_SALES_ORDER_SELECTION_ASSEMBLY.md` |
| 6b | Checkbox **Para envío** | `for_shipping` | Opcional. Solo la marca. No crea el envío. Ver `UI_SALES_ORDER_FOR_SHIPPING.md` |
| 7 | **Notas** | `notes` | Texto opcional |

No pintar **Almacén**. No enviar `warehouse_id` en MANUAL.

El resto del modal (tab Productos, botones Cancelar / Crear Orden) se queda.

### Combos

**Razón social**

```
GET /api/tenant/fiscal-configurations?status=active&limit=100
```

Label: `razon_social` · Value: `id`  
Placeholder: `Selecciona una razón social`  
Sucursal **deshabilitada** hasta elegir razón.

**Sucursal** (solo de la razón)

```
GET /api/tenant/fiscal-configurations/{fiscalConfigId}/branches
```

Label: `code` (ej. `SUCURSAL BUENOS AIRES`) · Value: `id`  
Placeholder: `Selecciona una sucursal`  
Tab Productos **deshabilitado** hasta elegir sucursal.

### Cascada

1. Cambia razón → resetear sucursal y vaciar líneas del tab Productos; recargar sucursales.
2. Cambia sucursal → vaciar líneas; recargar inventario de esa sucursal.
3. No listar almacenes del sistema en este modal.

---

## 2. Tab Productos

Stock agregado de **todos** los almacenes de la sucursal. Un producto puede existir en Racks y Bodega: una sola fila, `total_available_quantity` sumado. `warehouse_names` es informativo.

```
GET /api/tenant/sales-orders/products-summary?fiscal_configuration_id={razonId}&billing_branch_id={sucursalId}&limit=40&sale_scope={inventory|services|combined}
```

Query:

| Param | Obligatorio |
|-------|-------------|
| `fiscal_configuration_id` | Sí |
| `billing_branch_id` | Sí |
| `search` | No. SKU exacto primero; el resto por relevancia (SKU, luego nombre). No reordenar en cliente. |
| `page` / `limit` | No (default 40, tope 40). Si `total` > filas, pedir `page` siguiente. |

**No** usar `GET /sales-orders/warehouse/:warehouseId/products-summary` en este modal (eso es legado / un solo almacén).

Respuesta (shape POS, agregado por sucursal):

```json
{
  "billing_branch_id": "uuid-sucursal",
  "fiscal_configuration_id": "uuid-razon",
  "warehouses": [{ "id": "...", "name": "Racks", "status": "active" }],
  "data": [
    {
      "product_id": "...",
      "product_name": "...",
      "product_sku": "...",
      "product_uom_id": "...",
      "uom_id": "...",
      "uom_name": "PZA",
      "warehouse_ids": ["uuid-racks", "uuid-bodega"],
      "warehouse_names": ["Racks", "Bodega"],
      "suggested_unit_price": "120.00",
      "total_available_quantity": "48.000"
    }
  ],
  "total": 1,
  "page": 1,
  "limit": 100,
  "totalPages": 1
}
```

**2026-10-31 — producto sin unidad.** Si la fila no trae unidad de medida, el cuadro del producto lo dice: necesita una para agregarlo a la venta. El botón **Agregar unidad** abre la ficha del producto en la pestaña UOMs. Al cerrarla, el selector toma la unidad recién asignada. No hace falta salir a Catálogos.

Al agregar línea: `product_id`, `product_uom_id`, `quantity`, `unit_price`, impuestos. **No** mandar `warehouse_id` por línea.

`unit_price` admite hasta **4 decimales** (p. ej. `2.150`). No redondear a 2 en el cliente ni en el API. Los totales de cabecera siguen a 2 decimales.

Si `sale_scope=inventory` y `total_available_quantity` es 0, no dejar agregar (o avisar). Al crear, si no lleva selección/armado, el API aparta lotes FIFO de la sucursal (baja `available_quantity`) y la orden queda `Creada`. Si no hay stock, el POST falla y no se guarda la orden. Con selección/armado, los lotes se apartan en Mesa de Control.

Si `sale_scope=services`, el picker lista el catálogo `item_kind=service` (sin stock). `total_available_quantity` viene `null`. Cada fila trae `product_description` y `sat_clave`. Botón **Nuevo servicio**: `POST /tenant/products` con `item_kind=service`, `description`, `base_uom_catalog_id` y se agrega la línea (nombre, descripción, cantidad, precio, IVA).

Si `sale_scope=combined`, el picker une ambos orígenes. Cada fila trae `item_kind`. Stock solo se valida en `goods`.

Cambiar `sale_scope` vacía las líneas.

---

## 3. POST

```
POST /api/tenant/sales-orders
```

```json
{
  "fiscal_configuration_id": "uuid-razon",
  "billing_branch_id": "uuid-sucursal",
  "customer_id": 14177,
  "expected_delivery_date": "2026-09-15",
  "notes": "opcional",
  "sale_scope": "inventory",
  "requires_selection_assembly": false,
  "for_shipping": false,
  "line_items": [
    {
      "product_id": "uuid",
      "product_uom_id": "uuid",
      "quantity": 2,
      "unit_price": 2.15,
      "iva_percentage": 16,
      "ieps_percentage": 0
    }
  ]
}
```

- **No** enviar `warehouse_id` ni `sales_order_type` (queda `MANUAL`).
- Si sucursal ≠ razón → **400**.
- `billing_branch_id` es obligatorio en MANUAL.

Edición (`PUT /api/tenant/sales-orders/:id`) mismo body, mismos campos de ubicación. Solo `Creada` / `En Selección`.

---

## 4. Qué queda igual

- Checkbox **Necesita proceso de selección y armado** → `UI_SALES_ORDER_SELECTION_ASSEMBLY.md`
- Listado / detalle / Excel: razón + sucursal, sin almacén → `UI_SALES_ORDER_LIST.md`
- POS: `warehouse_id` obligatorio en el POST (cabecera). El surtido FIFO usa todos los almacenes de la sucursal, igual que el catálogo.

---

## 5. Checklist Pollux

- [ ] Quitar combo **Almacén** del modal Crear OV
- [ ] Combo **Razón social** primero
- [ ] Combo **Sucursal** filtrado por razón; disabled sin razón
- [ ] POST manda `fiscal_configuration_id` + `billing_branch_id` (sin `warehouse_id`)
- [ ] Selector **Tipo de orden**: Inventario / Servicios / Productos y servicios (`sale_scope`)
- [ ] Tab Productos usa `GET /sales-orders/products-summary` con `sale_scope`
- [ ] Servicio: descripción + producto + cantidad + IVA en el renglón y en **Nuevo servicio**
- [ ] Al cambiar razón o sucursal, resetear productos
- [ ] POS sin cambios

## 2026-12-10 — Sobre pedido en vez de Sobreventa

- `createWithSpecialOrders`: con el submódulo `special_orders`, las líneas de productos `is_special_order` van en otra OV (`is_special_order`, `special_order_parent_id`). Evento `special-order:sold`.
- `GET /tenant/sales-orders/special-orders/pending`, `POST /:id/special-order-purchased` (evento `special-order:purchased`). Se quitaron las rutas y el submódulo `oversell` (migración 1799040000000 renombra columnas).

## 2026-12-10 — Sobreventa y peso real

- `POST /tenant/sales-orders` usa `createWithOversell`: con el submódulo `oversell` (no POS) reparte cada línea entre lo disponible en la sucursal (lotes `available_quantity`, UOM base) y lo que falta. Crea la OV normal y otra con `is_oversell = 1`, `oversell_parent_id`, sin apartar inventario. Responde la normal con `oversell_order { id, folio }`. Evento realtime `oversell:created`.
- `GET /tenant/sales-orders/oversell/pending` → `{ count, data }` (sobreventas sin `oversell_resolved_at`, no canceladas). `POST /tenant/sales-orders/:id/oversell-resolve` (Compras ya compró; evento `oversell:resolved`).
- `products-summary` incluye productos sin existencia cuando la sesión trae el submódulo `oversell`.
- Peso real (Mesa de Control): `inv_s_sales_order_details.quantity_ordered` guarda lo pedido; `quantity` = entregado y se recalculan totales (sin bloquear por anticipo de crédito).
- Migraciones `1799020000000-sales-order-detail-quantity-ordered`, `1799030000000-oversell-submodule`.

