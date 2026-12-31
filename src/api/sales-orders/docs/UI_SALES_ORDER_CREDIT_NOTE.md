# UI — Nota de crédito

## 2026-12-30 — Por producto, con topes y autorización
Por qué: la hacía cobranza a mano, con un importe libre y sin control. Reemplaza el timbrado por importe (`POST …/invoices/:id/credit-note`, eliminado).

Reglas:
- Nace de una factura y de sus productos. Los impuestos son los de cada producto. Una factura de varias órdenes da una nota por orden.
- No se acredita más de lo facturado ni dos veces lo mismo; las notas sin timbrar también ocupan.
- **Retorno**: lo que Almacén confirmó (`sales_order_delivery_drops`) llega lleno y se timbra sin autorización. No puede pasar de lo confirmado.
- **Reclamo**: hasta `credit_note_free_amount` (regla de la organización) se timbra directo; si pasa, autoriza **otra** persona con `Accounting:ApproveCreditNotes`. Los reclamos sin autorizar de la misma factura se suman: partirlo no lo evita. Vacío = nunca pide.
- Nunca se timbra sola. Si el SAT la rechaza queda en `ready` para reintentar.
- Factura a crédito (forma 99): la nota sale con forma 15, condonación.
- No aplica a facturas canceladas, registradas sin XML o con retenciones.
- Al cancelarla se revierte el saldo y la devolución vuelve a pendientes.

| Método | `/tenant/credit-notes` | Uso | Permiso |
|---|---|---|---|
| GET | `/` | Devoluciones sin nota, solicitudes y timbradas (`customer_id`, `search`, `page`, `limit`) | Ver facturas, `ViewCollections` o timbrar |
| GET | `/pending` | Cuántas esperan timbre y autorización | Igual |
| GET | `/invoices`, `/invoices/:id` | Buscar factura; productos y lo que queda por acreditar | Timbrar |
| POST | `/` | Guardar: `{ invoice_id, reason, notes, from_return, lines: [{ concept, quantity, unit_price? }] }` | Timbrar |
| POST | `/:id/stamp`, `/:id/discard` | Timbrar o quitar | Timbrar |
| POST | `/:id/resolve` | `{ approve, note }`; al rechazar la nota es obligatoria | `ApproveCreditNotes` |

Tabla `credit_note_requests`: guarda quién la pidió, quién la autorizó, quién la timbró y el motivo.

También se corrigió la lectura del XML: un producto sin impuestos se juntaba con el siguiente (afectaba el PDF de facturas mixtas).

---

**2026-10-27.** CFDI de egreso ligado al UUID de una factura de ingreso de la OV. No cancela ni sustituye esa factura.

## Cuándo

- **Diferencia.** La factura sigue vigente. La orden no cambia de líneas ni de total. Puede haber varias notas.
- **Orden pagada.** La nota por el total disponible deja el dinero cobrado como saldo a favor. Cuando la factura queda cubierta, se puede cancelar la orden aunque el CFDI de ingreso siga vigente. Los pagos se quedan. La factura no se cancela.
- **Orden ya cancelada** con factura de ingreso vigente: la nota sí se puede timbrar. Una factura de ingreso nueva sigue bloqueada.
- No aplica a complemento de pago, a otra nota, ni a un anticipo sin aplicar. La nota de aplicación de anticipo (relación 07) no genera saldo a favor.

Si la orden salió de una cotización y ya está cobrada, cancelarla sigue bloqueado: eso reabriría la cotización. La nota y el saldo a favor sí se emiten.

## Efecto en la orden

Sobre las notas vigentes con `invoice_role = credit_note`:

- `sin_cobrar = max(total de la orden - pagos, 0)`
- `aplica_a_pendiente = min(suma de notas, sin_cobrar)`
- `saldo_a_favor = suma de notas - aplica_a_pendiente`
- `pendiente = sin_cobrar - aplica_a_pendiente`

`payments_summary` trae `credit_notes_total`, `customer_credit` y `amount_pending` ya neto. `payment_status` no pasa a Pagado solo porque la nota dejó el pendiente en cero.

El libro de deuda recibe solo `aplica_a_pendiente`, y solo si la orden ya tenía cargo. El saldo a favor se guarda en `customer_credit_ledger` por cliente, razón social y moneda. En esta entrega no se usa para pagar otra orden ni para reembolsar.

Cuentas por cobrar resta `aplica_a_pendiente` del total de la orden pendiente. No resta los abonos parciales.

Si la nota deja de estar vigente (cancelada en SAT), se reversa el movimiento de deuda y el saldo a favor.

## Pantalla

Header de la orden, junto a `Facturas: N · Vigentes: M`:

- Badge **Nota de crédito** si hay un egreso vigente (incluye la del anticipo).
- Badge **Saldo a favor** con importe cuando `customer_credit` es mayor a cero.

En la tarjeta de la factura de ingreso:

- Acreditado y disponible.
- Notas ligadas: folio, UUID, importe, estatus.
- Botón **Nota de crédito** si sigue vigente y hay disponible.
- Si la orden está pagada, el texto indica que el camino es la nota y que Cancelar en SAT es para cuando la operación no existió.

La tarjeta de la nota dice **NOTA DE CRÉDITO** y a qué factura está ligada. PDF de un egreso: **NOTA DE CRÉDITO**.

En Pagos y en el bloque de estado de pago: cobrado, notas de crédito, saldo pendiente y saldo a favor.

El portal público `/facturar` no cambia.
