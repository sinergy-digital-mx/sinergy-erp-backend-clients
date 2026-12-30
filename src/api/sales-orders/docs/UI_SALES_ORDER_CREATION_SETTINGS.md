# UI — Configuración del alta de órdenes de venta

## 2026-12-29 — Fecha de entrega en la lista

Regla `list_delivery_date`, inicial `false`: columna Entrega en la lista de órdenes. Sin columnas nuevas en la base.

## 2026-12-23 — Reglas nuevas

Apagadas de inicio en todas las organizaciones: `list_ai`, `row_colors`, `customer_products`, `confirm_to_customer`, `remissions`.

## 2026-12-23 — Reglas por organización (`rules`)

`GET creation-settings` devuelve `rules`; `PUT creation-settings/rules` guarda las que se manden. Viven en `sales_order_creation_settings.fields.rules` (sin columnas nuevas).

| Regla | Inicial | Qué hace |
|---|---|---|
| `list_branch`, `list_scope` | `true` | Sucursal e Inventario/Servicios en la lista |
| `list_notes`, `list_created_time` | `false` | Notas y fecha con hora en la lista |
| `min_order_amount` | `null` | Marca las órdenes por debajo (MXN) |
| `allow_zero_quantity` | `false` | Cantidad 0 = por pesar |
| `confirm_zero_price` | `false` | Confirmar precio $0 |
| `keep_drafts` | `false` | Conservar órdenes sin terminar |
| `full_edit` | `false` | Modificar en la ventana completa, también en Mesa |
| `product_history` | `false` | Historial del producto al capturar |
| `notify_group_on_change`, `notify_group` | `false`, `null` | Avisar cambios a un grupo de WhatsApp |

Los valores iniciales dejan a cada organización como estaba. Encendidas solo en Verdulería.

## 2026-12-16 — Órdenes sin stock (por organización)

- Columna `sales_order_creation_settings.allow_out_of_stock` (migración `1799220000000`). `GET creation-settings` la devuelve; `PUT creation-settings/stock-policy { allow_out_of_stock }` (sales_orders:Update) la cambia.
- Encendido: `products-summary` incluye productos sin existencia (como Sobre pedido) y el alta deja agregarlos. La orden con Mesa de Control queda **Creada** (no Reservada) apartando lo que sí haya.
- El proceso `stock_waiting_orders` (`SalesOrderStockWaitService`) le aparta inventario al llegar: recepción de compra, cancelación de otra orden y cada 10 minutos (ajustes, traspasos, importaciones). Orden: fecha de entrega más próxima y luego la más antigua. Completa → Reservada + Mesa de Control.
- Todo queda en `background_process_logs` (en espera, apartado, completa, liberado, error).
- Verdulería: encendido. Sin Mesa de Control la orden sigue pidiendo stock completo.

## 2026-12-11 — Valores iniciales por razón social

- `fiscal_configurations.so_default_selection_assembly` y `so_default_for_shipping` (TINYINT NULL; NULL = valor general). Migración `1799110000000-fiscal-sales-order-defaults`.
- `GET creation-settings` devuelve en `manual_caja[]` también `default_selection_assembly` y `default_for_shipping`; `PUT creation-settings/manual-caja` los acepta (opcionales, `null` = general).
- Se configuró La Verdulería de Tijuana con ambos encendidos (dato, no código).

## 2026-11-18 — Fecha de entrega

El valor por defecto de la fecha de entrega y de la fecha tentativa puede ser `today` o un día `YYYY-MM-DD`. En configuración se elige Hoy o Fecha fija. Si ya había un día guardado, se muestra esa fecha.

## 2026-11-13 — Envío, fecha tentativa y ruta

`for_shipping` es la bandera de **Requiere envío** (`requires_shipping` repite el mismo valor). Si está apagada, `estimated_delivery_date` se guarda en null y no se exige. La ruta (`route_id`) solo se pide si el catálogo de rutas está activo y el campo está visible; por defecto también solo cuando hay envío.

Al elegir cliente, el alta y POS Ventas preseleccionan `default_route_id`. Se puede asignar otra ruta a la orden sin cambiar la del cliente, o guardarla como habitual desde el mismo selector.

El detalle muestra mostrador o envío, la ruta y la fecha tentativa. La ruta se puede cambiar mientras la orden no esté cancelada ni en camino.

Catálogo: `GET/POST/PUT/DELETE /tenant/logistics-routes`. Se enciende con `routes_enabled` en `PUT /tenant/sales-orders/creation-settings`. Ruta del cliente: `PUT /tenant/customers/:id/default-route`.

## 2026-11-12 — Campos por organización

Cada organización define cómo se abre **Crear orden de venta**. Sin fila guardada, el alta sigue igual: todo visible, sucursal y fecha obligatorias, mesa de control y envío apagados.

Cliente y razón social no se pueden ocultar ni dejar opcionales. La razón social se preselecciona con la de la sucursal principal del usuario. Si la sucursal está oculta, o la razón social solo tiene una, el campo no se muestra y la orden lleva esa sucursal.

Mesa de control y Para envío son interruptores. Si se ocultan, el alta usa el valor por defecto y no los muestra.

### Lectura

`GET /tenant/sales-orders/creation-settings`

```json
{
  "fields": {
    "billing_branch_id": {
      "visible": false,
      "required": false,
      "default_value": "user_primary",
      "locked": false
    },
    "requires_selection_assembly": {
      "visible": true,
      "required": false,
      "default_value": true,
      "locked": false
    }
  }
}
```

Las claves que falten se completan con el comportamiento actual.

### Escritura

`PUT /tenant/sales-orders/creation-settings` con permiso `sales_orders:Update`.

```json
{ "fields": { "for_shipping": { "visible": false, "default_value": false } } }
```

Cliente y razón social se guardan siempre visibles y obligatorios. Si la sucursal queda visible, sigue siendo obligatoria.

Pantalla: **Configuración → Órdenes de venta** (`/settings/sales-order-creation`).

### Alta

El modal lee esta configuración al abrirse. Si el cliente no manda sucursal y el campo está oculto o solo hay una sucursal de esa razón social, el backend asigna la sucursal principal del usuario (o la única). La fecha, si no viene y no es obligatoria, nace en el día de operación.
