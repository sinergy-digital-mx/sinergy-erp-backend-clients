# UI — Pagos en órdenes de venta

Registro de pagos (parciales o totales) desde el **detalle de la orden** o desde **POS Caja**. Misma idea que pagos en órdenes de compra.

## 2026-12-22 — Pago en pesos o dólares al tipo de cambio del día del pago
- `POST /sales-orders/:id/payments`: con el submódulo `pos_credit_payments`, `amount` es lo que entregó el cliente en `currency`. Se guarda en `received_currency`, `received_amount` y `exchange_rate`; `amount` del pago queda en pesos y es lo que baja del saldo. Sin el submódulo no cambia nada.
- Ejemplo: orden en dólares a 17.90, hoy 19.10. Recibir $1,910.00 son USD 100.00 y baja $1,790.00.
- `GET /sales-orders/:id/payments/quote?date=`: `enabled`, `usd_debt`, `debt_rate`, `exchange_rate`, `pending_mxn` y `pending_usd`.
- Migración `1799360000000-sales-order-payment-received` (tres columnas nulas). La diferencia de tipo de cambio no se manda a Contabilidad.

## Historial

- **2026-11-25** — Un cobro mixto puede traer varias transferencias. Cada una es un pago de la orden, con su referencia. El nombre o la razón social del ordenante se guarda una vez.
- **2026-11-23** — En el detalle de la orden, **COBRO POS** agrupa cada medio (monto, voucher o referencia, quién pagó). La fecha de `collected_at` se lee corta y sin hora: `ago 3 26`.
- **2026-11-23** — Un cobro mixto de POS ya no se guarda como un solo pago Mixto. Cada tarjeta, efectivo, transferencia o cheque es un pago de la orden, con su referencia. Los cobros mixtos que ya estaban totalizados se separan; la suma no cambia.

---

## Flujo de negocio

1. En POS Ventas se crea la orden. Si el cliente es autorizado, puede quedar `payment_status = Pendiente`.
2. La orden aparece en **POS Caja** (pendientes de cobro).
3. Se puede pagar:
   - En **POS Caja** (`POST /pos/sales/:id/collect`), o
   - En el **detalle de la orden de venta** (sección Pagos).
4. Cada pago registra: monto, método (`cash` | `card` | `transfer` | `check`), referencia, notas. Un cobro **mixto** de POS Caja crea un pago por cada medio (cada tarjeta por separado, con su voucher). El crédito POS **no** crea un pago: deja `is_credit: true` y `payment_status: Pendiente`.
5. Opcional: subir comprobante (PDF/imagen) al pago.
6. Cuando la suma de pagos ≥ total de la orden → `payment_status = Pagado` y sale de pendientes de cobranza.

---

## Endpoints

Base: `/api/tenant/sales-orders/:id`

| Acción | Método | Ruta |
|--------|--------|------|
| Listar pagos + resumen | `GET` | `/:id/payments` |
| Registrar pago | `POST` | `/:id/payments` |
| Eliminar pago manual | `DELETE` | `/:id/payments/:paymentId` |
| Listar comprobantes | `GET` | `/:id/payments/:paymentId/documents` |
| Subir comprobante | `POST` | `/:id/payments/:paymentId/documents` (multipart) |
| Eliminar comprobante | `DELETE` | `/:id/payments/:paymentId/documents/:documentId` |

También vienen en el detalle:

```
GET /api/tenant/sales-orders/:id
→ data.header.payment_method
→ data.header.payment_method_label
→ data.header.payment_breakdown_label
→ data.header.payment_display
→ data.header.collection_channel
→ data.header.collection_channel_label
→ data.header.payments
→ data.header.payments_summary
→ data.payments
→ data.payments_summary
→ data.payment_display
→ data.pos_collection
```

`payment_status` es **Pagado / Pendiente**. No es cómo se pagó ni **dónde** se cobró.

`collection_channel` es **dónde** se cobró: POS Caja vs detalle de la OV.

---

## Cómo se pagó (detalle y listado)

En **FECHAS** del detalle, debajo de Estado de pago, pintar la forma de pago. No basta con `Pagado`.

```
Estado de pago:  Pagado
Origen cobro:    POS Caja
Forma de pago:   Mixto
                 Efectivo + Tarjeta
  · Efectivo     $500.00
  · Tarjeta      $300.50
```

| UI | Campo | Ejemplo |
|----|--------|---------|
| Origen cobro | `header.collection_channel_label` | `POS Caja`, `Cobrada manual`, `POS Caja + Manual` |
| Código origen | `header.collection_channel` | `pos_cobranza` \| `manual` \| `mixed` \| `null` |
| Forma de pago | `header.payment_method_label` | `Efectivo`, `Tarjeta`, `Transferencia`, `Mixto`, `Crédito` |
| Código | `header.payment_method` | `cash` \| `card` \| `transfer` \| `mixed` \| `credit` \| `null` |
| Detalle mixto | `header.payment_breakdown_label` | `Efectivo + Tarjeta` |
| Líneas con montos | `header.payment_display.lines[]` | `{ method, label, amount_mxn, amount_usd }` |

Si `payment_method_label` es `null` → `Sin cobro`.
Si `collection_channel` es `null` → no pintar chip de origen (aún no hay cobro).

Mismo binding en el listado: cada fila trae `payment_method`, `payment_method_label`, `payment_breakdown_label`, `collection_channel`, `collection_channel_label`.

No uses `sales_order_type` para este chip. Layout del listado: `UI_SALES_ORDER_LIST.md` § 2.1.

`pos_collection` sigue ahí para el desglose de recibido/cambio. Para el chip del header usa `payment_display`, no armes el label en Pollux.

En el sidebar del detalle, la tarjeta **COBRO POS** pinta `pos_collection` así:

- Fecha arriba a la derecha, reloj de la operación, sin hora: `nov 9 26`.
- Si el método es mixto, una línea “Mixto”. En un solo medio no se repite el nombre.
- Cada medio es un bloque: título, monto a la derecha, y debajo voucher, referencia, tipo de cambio o “recibió” cuando no coincide con lo aplicado.
- Varias tarjetas van en el mismo bloque. Nombre y teléfono del tarjetahabiente, una sola vez al pie.
- El cambio, si hubo, queda al final en su propio bloque.

---

## Registrar pago (detalle OV)

```http
POST /api/tenant/sales-orders/{id}/payments
Content-Type: application/json
```

```json
{
  "amount": 500.00,
  "payment_date": "2026-07-03",
  "payment_method": "transfer",
  "currency": "MXN",
  "reference_number": "SPEI-998877",
  "notes": "Anticipo cliente autorizado"
}
```

| Campo | Obligatorio | Notas |
|-------|-------------|-------|
| `amount` | Sí | > 0 y ≤ saldo pendiente |
| `payment_date` | Sí | ISO date |
| `payment_method` | Sí | `cash`, `card`, `transfer`, `mixed` |
| `currency` | No | Default `MXN` |
| `reference_number` | Si `transfer` | Referencia SPEI / folio |
| `notes` | No | Texto libre |

### Respuesta (201)

```json
{
  "payment": {
    "id": "uuid",
    "amount": 500,
    "payment_method": "transfer",
    "reference_number": "SPEI-998877",
    "source": "manual",
    "source_label": "Cobrada manual",
    "documents": [],
    "created_by_name": "Admin User"
  },
  "summary": {
    "order_total": 1500,
    "amount_paid": 500,
    "amount_pending": 1000,
    "payment_status": "Pendiente",
    "currency": "MXN"
  }
}
```

Cuando `amount_pending = 0` → `payment_status = "Pagado"`.

---

## Subir comprobante

```http
POST /api/tenant/sales-orders/{id}/payments/{paymentId}/documents
Content-Type: multipart/form-data
```

| Campo form | Tipo | Notas |
|------------|------|-------|
| `file` | File | PDF, JPEG, PNG, HEIC (máx 10MB) |
| `notes` | string | Opcional |

Respuesta incluye `url` firmada (15 min) para previsualizar/descargar.

---

## UI — Sección PAGOS en detalle de orden

```
┌─────────────────────────────────────────────────────────┐
│ PAGOS                              Total: $1,500.00     │
│ Pagado: $500.00   Pendiente: $1,000.00   [Pendiente]    │
├─────────────────────────────────────────────────────────┤
│ Fecha       Método        Monto     Origen           Ref        Acciones │
│ 03/07/2026  Transferencia $500.00   Cobrada manual   SPEI-99…  📎 🗑     │
│ 03/07/2026  Efectivo      $1,000.00 POS Caja     —         📎        │
├─────────────────────────────────────────────────────────┤
│ [ + Registrar pago ]                                    │
└─────────────────────────────────────────────────────────┘
```

### Formulario “Registrar pago”

| Campo UI | Campo API |
|----------|-----------|
| Monto | `amount` |
| Fecha | `payment_date` |
| Método | select: Efectivo / Tarjeta / Transferencia / Mixto → `cash`/`card`/`transfer`/`mixed` |
| Referencia | `reference_number` (mostrar obligatorio si Transferencia) |
| Notas | `notes` |
| Comprobante | opcional: tras crear el pago, `POST .../documents` con el archivo |

### Reglas UX

| Regla | Comportamiento |
|-------|----------------|
| Orden `Cancelada` | Ocultar / deshabilitar registro de pagos |
| Orden `Pagado` | Solo lectura del historial |
| Pago `source = pos_cobranza` | No permitir eliminar (solo lectura) |
| Pago `source = manual` | Permitir eliminar y recalcular saldo |
| Chip estatus | `payments_summary.payment_status` |
| Origen por pago | `source_label` (`POS Caja` / `Anticipo` / `Cobrada manual`) |

### Función Pollux

```typescript
async function registerSalesOrderPayment(
  salesOrderId: string,
  payload: {
    amount: number;
    payment_date: string;
    payment_method: 'cash' | 'card' | 'transfer' | 'mixed';
    reference_number?: string;
    notes?: string;
  },
  file?: File,
) {
  const { payment, summary } = await api.post(
    `/tenant/sales-orders/${salesOrderId}/payments`,
    payload,
  );

  if (file) {
    const form = new FormData();
    form.append('file', file);
    await api.post(
      `/tenant/sales-orders/${salesOrderId}/payments/${payment.id}/documents`,
      form,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
  }

  return { payment, summary };
}
```

Tras guardar: refrescar detalle (`GET /sales-orders/:id`) o actualizar `payments` / `payments_summary` / `header.payment_status` en estado local.

---

## POS Caja

Sin cambios de contrato mayores:

- Lista pendientes: `GET /api/tenant/pos/pending-sales`  
  Ahora cada fila incluye `amount_pending` (saldo real si hubo anticipos en el detalle OV).
- Cobrar: `POST /api/tenant/pos/sales/:salesOrderId/collect`  
  Debe cubrir **exactamente** `amount_pending` (no necesariamente el total original).  
  Internamente crea el registro de cobranza y los pagos con `source = pos_cobranza`.
  Si el método es `mixed`, hay **un pago por medio**: cada tarjeta con su `reference`, cada transferencia con su referencia, el efectivo y el cheque. No queda un pago `mixed` con el total. La suma de esos pagos es `amount_pending`. `transfer_payments` trae el desglose; `amount_transfer_mxn` es la suma.

En la pestaña **Pagos** del detalle se listan esos pagos. La referencia de cada tarjeta es su voucher. Débito o crédito, y el dólar convertido, van en la nota del pago.

En el modal de cobro mostrar:

```
Total orden:     $1,500.00
Ya pagado:       $500.00
Por cobrar:      $1,000.00   ← amount_pending
```

---

## Métodos de pago (labels UI)

| Valor API | Label |
|-----------|-------|
| `cash` | Efectivo |
| `card` | Tarjeta |
| `transfer` | Transferencia |
| `mixed` | Mixto |
| `credit` | Crédito (solo POS collect; no usar en `POST .../payments`) |

---

## Errores

| HTTP | Cuándo | Mensaje UI |
|------|--------|------------|
| 400 | Monto > pendiente | "El monto excede el saldo pendiente" |
| 400 | Transferencia sin referencia | "Indica la referencia de transferencia" |
| 400 | Referencia de transferencia repetida | "La referencia … está repetida en esta venta" o "La referencia … ya está registrada" |
| 400 | Orden cancelada / ya pagada | Toast con mensaje del backend |
| 400 | Borrar pago de cobranza | "No se puede eliminar un pago de cobranza POS" |
| 404 | ID inválido | "Orden o pago no encontrado" |

---

## Checklist Pollux

- [ ] Sección **Pagos** en detalle de orden de venta
- [ ] En FECHAS: **Forma de pago** con `payment_method_label` (no solo Pagado/Pendiente)
- [ ] En FECHAS y listado: **Origen cobro** con `collection_channel_label` (`POS Caja` / `Cobrada manual`)
- [ ] Mixto: mostrar `payment_breakdown_label` y `payment_display.lines`
- [ ] Listado: columna Pago con `payment_method_label` + chip de origen
- [ ] Tabla de pagos: columna Origen con `source_label`
- [ ] Mostrar `payments_summary` (pagado / pendiente / estatus)
- [ ] Formulario registrar pago (método + monto + referencia + notas)
- [ ] Subida opcional de comprobante tras crear pago
- [ ] Listar documentos con link `url`
- [ ] Eliminar solo pagos `source === 'manual'`
- [ ] En POS Caja usar `amount_pending` como monto a cobrar
- [ ] Refrescar estatus de pago en header tras registrar
