# Cancelaciones con autorización

## 2026-12-29 — Primera versión
- Por qué: en Caja y Ventas cualquiera podía cancelar. Ahora se solicita y un gerente lo autoriza en Caja › Cancelar.
- Regla por empresa: `pos_settings.cancel_needs_approval` (apagada por defecto; apagada, nada cambia).
- Autoriza quien tiene `sales_orders:delete`.

| Endpoint (`tenant/pos`) | Uso |
|---|---|
| `GET cancellation-requests` | Pendientes de la sucursal y `can_authorize` |
| `GET cancellation-requests/policy` | Si el usuario puede cancelar y si ya hay solicitud |
| `POST cancellation-requests` | Solicitar: `sales_order_id` o `quotation_id`, y `reason` |
| `POST cancellation-requests/:id/approve` | Autoriza y cancela |
| `POST cancellation-requests/:id/reject` | Rechaza; la venta sigue igual |

- Una sola solicitud pendiente por venta. Si el gerente cancela directo, se cierra la pendiente o se deja el registro.
- Al cancelar se liga al corte abierto de la sucursal y sale en sus movimientos con efectivo 0. Si ya estaba cobrada, el cobro sigue en el corte: el dinero que se regresa se captura en «Salida de dinero».
- Migración: `1799640000000-pos-cancellation-requests` (columna y tabla nuevas; correr antes de publicar).
