# UI — Órdenes de compra (razón → sucursal → almacén)

## Cambios

- 2026-12-10: La OC guarda su sucursal (`billing_branch_id`, migración `1799050000000`, llenada desde el almacén en las OC existentes) y el almacén pasa a opcional. Alta y edición validan que la sucursal sea de la razón social. Filtros, Excel y PDF usan la sucursal de la OC; el PDF muestra «Almacén: se asigna al recibir».
- 2026-11-24: Las cartas del resumen, incluida Deuda, muestran pesos y dólares en renglones separados. Ver `UI_PURCHASE_ORDER_STATS.md`.
- 2026-11-10: Al abrir el listado, **Razón social** y **Sucursal** quedan en la sucursal principal del usuario. Limpiar filtros muestra todas.
- 2026-11-02: El pedimento de la OC se valida con 15 dígitos y se guarda con la máscara `26  47  3807  6000123`.
- 2026-10-19: La columna **Total** usa `payable_total`. Con costo real es el total factura de la moneda de pago (lo que se le paga al proveedor). Sin costo real es el total de catálogo: recibido si la OC está Recibida, solicitado si no.
- 2026-10-15: La tabla del listado hace scroll horizontal dentro de la tarjeta. Pago y Fecha quedan a la derecha; la barra va abajo de las columnas, no en la página ni en el menú.

Contrato para Pollux. A diferencia de OV, la OC **sí tiene almacén destino**. Crear, listar y detalle muestran el árbol **razón social → sucursal → almacén**.

---

## 1. Crear OC — modal árbol

Tab **Información**. Tres combos en cascada (obligatorios), en este orden:

| # | Campo UI | Body POST | Catálogo |
|---|----------|-----------|----------|
| 1 | **Razón social** * | `fiscal_configuration_id` | Fiscales activas |
| 2 | **Sucursal** * | `billing_branch_id` | Sucursales de esa razón |
| 3 | **Almacén** * | `warehouse_id` | Almacenes de esa sucursal |

El resto no cambia: proveedor, fecha esperada, notas, tab Productos.

Moneda de la OC (`payment_currency` MXN | USD): badge, no mezclar productos, y si el producto no tiene costo de ese proveedor se crea al guardar. Ver `UI_PURCHASE_ORDER_CURRENCY.md`.

### Combos

Un solo catálogo (no requiere permiso de Configuración fiscal):

```
GET /api/tenant/purchase-orders/locations
```

```json
{
  "data": [
    {
      "id": "uuid-razon",
      "razon_social": "MADERERIA ZONA NORTE",
      "rfc": "MZN010101XXX",
      "status": "active",
      "branches": [
        {
          "id": "uuid-sucursal",
          "name": "Ensenada",
          "status": 1,
          "warehouses": [{ "id": "uuid-almacen", "name": "CEDIS Bodega Ensenada", "status": "active" }]
        }
      ]
    }
  ],
  "unassigned_warehouses": [{ "id": "uuid", "name": "Bodega sin sucursal", "status": "active" }]
}
```

**Razón social** — Label: `razon_social` · Value: `id` · solo `status === 'active'`.  
**Sucursal** — Label: `name` · Value: `id` · solo `status === 1`.  
**Almacén** — Label: `name` · Value: `id` · solo `status === 'active'` de esa sucursal.

Buscador **Buscar almacén** (ej. CEDIS Bodega Ensenada): si el almacén tiene sucursal, llena razón + sucursal + almacén. Si está en `unassigned_warehouses`, avisar: *no tiene sucursal ni razón social; asígnala en Configuración → Almacenes*.

Sucursal y almacén **deshabilitados** hasta elegir el padre. No uses `GET /fiscal-configurations` ni `GET /warehouses` en este modal.

### Cascada

1. Cambia razón → resetear sucursal y almacén; recargar sucursales.
2. Cambia sucursal → resetear almacén; recargar almacenes.
3. No listar todos los almacenes del sistema en el combo.

### POST

```
POST /api/tenant/purchase-orders
```

```json
{
  "fiscal_configuration_id": "uuid-razon",
  "billing_branch_id": "uuid-sucursal",
  "warehouse_id": "uuid-almacen",
  "vendor_id": "uuid-proveedor",
  "expected_delivery_date": "2026-08-20",
  "payment_currency": "MXN",
  "notes": "opcional",
  "pedimento_number": "26  47  3807  6000123",
  "line_items": []
}
```

`billing_branch_id` es opcional en API (si no va, se toma del almacén), **mándalo siempre** desde el modal. Si almacén ≠ sucursal o sucursal ≠ razón → **400**.

`pedimento_number` es opcional y **solo aplica si el proveedor es internacional** (`vendor.vendor_type === 'INTERNATIONAL'`). Si el proveedor es nacional y se envía pedimento → **400**. Si viene con valor, tienen que ser los 15 dígitos del Anexo 22 (`26  47  3807  6000123`). Ver `UI_PURCHASE_ORDER_PEDIMENTO.md`.

`vendor_invoice_numbers` es opcional (máx. 20) y aplica a **cualquier** proveedor. `vendor_invoice_number` sigue aceptándose como una sola factura. Ver `UI_PURCHASE_ORDER_VENDOR_INVOICE.md`.

---

## 2. Listado

```
GET /api/tenant/purchase-orders
```

### Query params

El backend **ignora** params que no existen en esta tabla. No copiar nombres de OV ni de otros módulos.

| Parámetro | Tipo | Valores | Default visual |
|-----------|------|---------|----------------|
| `search` | string | Folio, proveedor, pedimento o factura | — |
| `general_status` | enum | `Creada` \| `Recibida` \| `Cancelada` | Todos |
| `payment_status` | enum | `Pendiente` \| `Pagado` | Todos |
| `vendor_id` | uuid | Id del proveedor | Todos. El combo es buscador (nombre/RFC) y lista A–Z, igual que al crear OC |
| `fiscal_configuration_id` | uuid | Razón social | Todas |
| `billing_branch_id` | uuid | Sucursal | Todas |
| `warehouse_id` | uuid | Almacén | Todos |
| `created_from` | date ISO | Fecha creación desde | — |
| `created_to` | date ISO | Fecha creación hasta (día inclusive) | — |
| `page` | number | ≥ 1 | 1 |
| `limit` | number | 1–100 | 10 |

**Todas = no enviar el param.** No mandar `"null"`.

#### Nombres incorrectos (no aplican)

| Lo que UI no debe mandar | En su lugar |
|--------------------------|-------------|
| `status` | `general_status` |
| `start_date` / `end_date` | `created_from` / `created_to` |
| `En Proceso` | No existe en OC. Usar `Creada`, `Recibida` o `Cancelada` |

OC no tiene estado `En Proceso` (eso es de OV). Una OC recién creada está en `Creada` hasta que se recibe.

Fechas: mandar `YYYY-MM-DD`. **No** mandar el mismo instante `T00:00:00.000Z` en desde y hasta.

```
GET /api/tenant/purchase-orders?page=1&limit=15&general_status=Creada&created_from=2026-08-19&created_to=2026-08-19
GET /api/tenant/purchase-orders?fiscal_configuration_id={uuid}&billing_branch_id={uuid}&warehouse_id={uuid}
GET /api/tenant/purchase-orders?payment_status=Pendiente&vendor_id={uuid}
```

La respuesta trae `data`, `total` y, si la sesión tiene `purchase_orders:ViewStats`, **`stats`** (montos partidos MXN / USD). Las cards **Por Estado** y **Estado de Pago** usan `stats`, no suman la tabla. Sin el permiso no vienen y no se pintan. Ver `UI_PURCHASE_ORDER_STATS.md`.

Cascada de filtros igual que el modal: cambia razón → reset sucursal y almacén. Cambia sucursal → reset almacén. Catálogo: `GET /api/tenant/purchase-orders/locations`. Sin razón, el combo sucursal lista todas las sucursales del árbol; sin sucursal, el combo almacén lista los almacenes de las sucursales visibles.

### Barra vs modal

No meter todos los filtros en una sola fila. La barra queda así:

| Afuera | Modal (control central, mismos valores) |
|--------|-----------------------------------------|
| Búsqueda | Búsqueda |
| **Razón social** | Razón social |
| **Sucursal** | Sucursal |
| **Proveedor** | Proveedor |
| | Fecha, estado, pago, almacén |

El modal repite los de la barra: si eliges proveedor afuera, sale seleccionado adentro, y al revés. El badge de **Más filtros** cuenta solo los extras (fecha, estado, pago, almacén).

### Columnas

| Columna | Binding |
|---------|---------|
| Folio | `folio` |
| Proveedor | `vendor.name` / `vendor.company_name` |
| Razón social | `razon_social` |
| Sucursal | `sucursal` o `billing_branch.code` |
| Almacén | `warehouse.name` |
| Estado | `general_status` |
| Total | `payable_total` |
| Moneda | `payment_currency` (`MXN` \| `USD`) |
| Pago | `payment_status` |
| Fecha | `created_at` |

Si `sucursal` / `billing_branch` es `null`, mostrar `—`.

### Shape (campos de ubicación)

```json
{
  "id": "...",
  "folio": "ODC-000014",
  "razon_social": "Madereria Zona Norte",
  "sucursal": "SUCURSAL BUENOS AIRES",
  "fiscal_configuration_id": "...",
  "fiscal_configuration": {
    "id": "...",
    "razon_social": "Madereria Zona Norte",
    "rfc": "XXX010101XXX"
  },
  "billing_branch_id": "...",
  "billing_branch": {
    "id": "...",
    "code": "SUCURSAL BUENOS AIRES",
    "city": "Tijuana",
    "state": "Baja California"
  },
  "warehouse_id": "...",
  "warehouse": { "id": "...", "name": "Enrejado" }
}
```

---

## 3. Detalle OC

```
GET /api/tenant/purchase-orders/:id
```

Misma raíz del objeto (no hay `data.header` como en OV). Cards de ubicación:

| Card | Título UI | Texto | Id |
|------|-----------|-------|----|
| Razón social | Razón social | `razon_social` | `fiscal_configuration_id` |
| Sucursal | Sucursal | `sucursal` ?? `billing_branch.code` | `billing_branch_id` |
| Almacén | Almacén | `warehouse.name` | `warehouse_id` |

```ts
title: 'Razón social'
value: po.razon_social ?? po.fiscal_configuration?.razon_social ?? '—'
id: po.fiscal_configuration_id

title: 'Sucursal'
value: po.sucursal ?? po.billing_branch?.code ?? '—'
id: po.billing_branch_id
subtitle: [po.billing_branch?.city, po.billing_branch?.state].filter(Boolean).join(', ')

title: 'Almacén'
value: po.warehouse?.name ?? '—'
id: po.warehouse_id
```

No mostrar solo “Configuración fiscal” / “Almacén”. Las tres cards.

Proveedor internacional y pedimento: ver `UI_PURCHASE_ORDER_PEDIMENTO.md`. Badge en la card **Proveedor** si `is_international_vendor`. Campo **Pedimento** **arriba de FECHAS**.

Tab Productos: editar/eliminar línea, IVA % y badge de moneda. Ver `UI_PURCHASE_ORDER_LINE_ITEMS.md`. No uses PUT de la OC para cambiar una sola línea.

---

## 4. Excel

Mismos filtros del listado (`fiscal_configuration_id`, `billing_branch_id`, `warehouse_id`). Columnas nuevas: **Razón social**, **Sucursal** (Almacén se queda). Ver `UI_PURCHASE_ORDER_EXPORT.md`.

---

## 5. Checklist Pollux

- [ ] Modal crear: Razón social → Sucursal → Almacén (cascada, no almacén suelto)
- [ ] POST manda `fiscal_configuration_id`, `billing_branch_id`, `warehouse_id`
- [ ] Listado: columnas Razón social + Sucursal + Almacén
- [ ] Filtros cascada razón / sucursal / almacén (vacío = no enviar param)
- [ ] Estado: `general_status` = `Creada` \| `Recibida` \| `Cancelada` (nunca `status` ni `En Proceso`)
- [ ] Fechas: `created_from` / `created_to` en `YYYY-MM-DD` (nunca `start_date` / `end_date`)
- [ ] Pago: `payment_status` = `Pendiente` \| `Pagado`; proveedor: `vendor_id` uuid
- [ ] Detalle: cards Razón social, Sucursal y Almacén
- [ ] Excel reutiliza esos filtros
- [ ] Cards Por Estado / Estado de Pago: montos MXN y USD por separado (`stats`). Ver `UI_PURCHASE_ORDER_STATS.md`
- [ ] Detalle: editar/eliminar líneas en Creada, IVA % y badge MXN/USD. Ver `UI_PURCHASE_ORDER_LINE_ITEMS.md`
- [ ] Fechas GET: ver sección **Fechas GET** abajo

---

## Fechas GET

Mismo contrato en OC, OV, inventario, historiales y POS.

| Valor API | Cómo pintar |
|-----------|-------------|
| `YYYY-MM-DD` o medianoche UTC (`T00:00:00Z`) | Día de calendario. No desplazar por zona. |
| `YYYY-MM-DD HH:mm:ss` sin zona | UTC. Pintar en hora local. |
| ISO con `Z` u offset | Instante. Pintar en hora local. |

Pollux: `apiDate` / `formatApiDate`. No usar el pipe `date` de Angular ni `new Date(valor)` directo.

## 2026-12-19 — Crear orden de compra sin almacén daba error del servidor
- `resolveOrderBranch` validaba la sucursal con `billing_branches.tenant_id`, columna que no existe: toda orden creada sin almacén (pantalla actual) fallaba con 500.
- Ahora valida el dueño por la razón social (`fiscal_configurations.tenant_id`). Reportado por Maderería (Mexicali).

