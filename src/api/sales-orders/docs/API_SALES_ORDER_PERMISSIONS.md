# API — Permisos de órdenes, pagos y facturas

Quién puede hacer cada cosa en `/tenant/sales-orders` y en la conversión de cotizaciones. Las listas viven en `constants/sales-order-permissions.ts`; basta con tener un permiso de la lista. La pantalla usa la misma tabla en `features/sales-orders/config/order-access.config.ts`.

## Reglas
| Acción | Permisos (cualquiera) |
|---|---|
| Consultar | Lectura de cualquier área que trabaja con órdenes (ventas, caja, cobranza, almacén, envíos, compras) |
| Crear, clonar, editar | `sales_orders:write`, `Create` o `Update` |
| Fecha de entrega y reposiciones | Los de editar, `Shipping:Update`, `Planner:Update` |
| Apartar, surtir, Mesa de Control | Los anteriores o `WarehouseControl:Update` |
| Registrar pago | Los de editar, `Payment:Crear`, `Accounting:ManageReceivables`, `PosShift:Create` o `Update` |
| Borrar pago o comprobante | `Payment:Eliminar` o `sales_orders:delete` |
| Timbrar, nota de crédito, complemento | `electronic_invoices:Stamp` |
| Autorizar una nota de crédito | `Accounting:ApproveCreditNotes` |
| Factura de anticipo | `electronic_invoices:Stamp` o los de editar |
| Cancelar factura | `electronic_invoices:Cancel` (ya no basta con `Stamp`) |
| Cancelar orden | Los de editar, `sales_orders:delete` o `reject`; además aplica «Cancelar con autorización» |

- `JwtPermissionGuard` lee los permisos del token y siempre usa la organización de la sesión.
- Sin permiso responde 403. El rol Admin pasa si su organización tiene la entidad.
- `GET creation-settings` queda abierto a cualquier sesión: lo leen Punto de venta y Clientes.

## 2026-12-30 — Creación
- Por qué: estas rutas solo pedían sesión iniciada; cualquier usuario podía crear órdenes, borrar pagos o cancelar facturas aunque su rol no lo incluyera.
