# UI — Consumo estimado por producto

## 2026-12-08 — Creación

Reporte en la ficha del cliente: por cada producto que compra, promedio semanal y mensual, frecuencia, última compra y siguiente pedido estimado. Se pidió para planear surtido (Verdulería).

---

## Endpoint

```http
GET /api/tenant/customers/:id/consumption?weeks=12
Permiso: customers:ConsumptionReport
```

| Param | Default | Valores |
|-------|---------|---------|
| `weeks` | `12` | `8`, `12`, `26` |

## Qué órdenes cuentan

Órdenes de venta del cliente (manuales y POS, misma tabla) **no canceladas** y que cumplan al menos una:

- `general_status = 'Surtida'` (entregada)
- `payment_status = 'Pagado'` o `is_credit = 1` (cobrada en POS a crédito)
- factura vigente en `electronic_invoices` (timbrada y no cancelada ante SAT)

Órdenes recién creadas sin pago, entrega ni factura no cuentan. La fecha es `created_at`.

## Cálculo

- Cantidad en unidad base: `quantity_base_uom`; si es 0 (líneas viejas) se usa `quantity`.
- **Semanal** = cantidad del periodo / semanas. **Mensual** = semanal × 52/12.
- **Días con compra** = días distintos con orden en el periodo (varias órdenes el mismo día cuentan una vez).
- **Frecuencia** (`avg_days_between`) = días entre la primera y la última compra del periodo / (días con compra − 1). Null con una sola compra.
- **Siguiente pedido** = última compra del periodo + frecuencia. **Cantidad esperada** = cantidad del periodo / días con compra.
- `due_status`: `overdue` (ya pasó), `soon` (hoy a 2 días), `scheduled` (después); null sin frecuencia.
- Solo productos con compra en el periodo; máximo 100, ordenados por cantidad.

Lógica pura en `utils/customer-consumption.util.ts` (con pruebas en `utils/__tests__/`).

## Respuesta

```json
{
  "customer_id": 15043,
  "weeks": 12,
  "from": "2026-09-15T06:00:00.000Z",
  "to": "2026-12-08T18:00:00.000Z",
  "products_count": 14,
  "overdue_count": 2,
  "soon_count": 3,
  "items": [
    {
      "product_id": "uuid",
      "name": "Jitomate saladet",
      "sku": "JIT-01",
      "unit": "kg",
      "period_quantity": 120,
      "period_amount": 2400,
      "period_orders": 5,
      "purchase_days": 4,
      "last_purchased_at": "2026-12-01T15:00:00.000Z",
      "weekly_avg": 10,
      "monthly_avg": 43.333,
      "avg_quantity_per_purchase": 30,
      "avg_days_between": 7,
      "purchases_per_week": 0.33,
      "next_order_at": "2026-12-08T06:00:00.000Z",
      "expected_quantity": 30,
      "days_until_next": 0,
      "due_status": "soon"
    }
  ]
}
```

## Permiso

Migración `1798840000041-add-customers-consumption-report-permission.ts`: crea `customers:ConsumptionReport` y lo asigna a los roles de Verdulería (`a9c67ebf-…`) con `customers:Read`. Otras organizaciones lo asignan desde Roles.
