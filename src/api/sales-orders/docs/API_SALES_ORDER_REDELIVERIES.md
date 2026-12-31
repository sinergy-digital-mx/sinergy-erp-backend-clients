# API — Reposiciones de una orden de venta

Otra entrega de la **misma** orden con lo que faltó (`OSV-000126-R1`). No es otra orden: se cobra una sola vez.

## Reglas
- «Se repone»: el total no cambia; la orden vuelve a Mesa de Control solo con lo que falta. Si vuelve a fallar, R2.
- «Ya no lo quiere»: baja la cantidad (se conserva `quantity_ordered`) y el total. Si ya lo pagó, la diferencia queda a su favor.
- Con factura de ingreso vigente el total no se toca: queda pendiente la nota de crédito en Cobranza (`credit_note_invoice_id` dice sobre qué factura). No se timbra sola.
- Lo ya entregado se marca en `inv_s_sales_order_batch_allocations.delivered_at` y deja de contar como apartado.
- Con una entrega hecha no se editan productos ni se cancela la orden; se cancela la reposición.

## Endpoints
| Método | Ruta | Uso |
|---|---|---|
| GET | `/sales-orders/:id` | `redeliveries`: entregas, producto rechazado, nota de crédito pendiente (null si no aplica) |
| POST | `/sales-orders/:id/redelivery/cancel` | El cliente ya no quiere la reposición |
| POST | `/sales-orders/:id/delivery-drops/apply` | Baja del total lo pendiente cuando la factura ya no está vigente |
| PATCH | `/sales-orders/:id/delivery-date` | Fecha de la reposición |

## Tablas (migración `1799380000000`)
`sales_order_redeliveries`, `sales_order_redelivery_lines`, `sales_order_delivery_drops`.

## 2026-12-23 — Creación
- Por qué: una entrega parcial a veces se cobra por lo entregado y a veces se completa después. Interruptor `redelivery_on_return` por organización, apagado por defecto.
