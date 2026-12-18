# UI — Anticipo, cobro al convertir y reversas

## 2026-12-18 — Centavo de redondeo y anticipo en el ticket
- El IVA del CFDI se redondea por documento: anticipo + factura de la mercancía podía quedar 1 centavo abajo del total de la orden (caja cobraba $16.37 y la factura decía $16.36). Al timbrar la mercancía, `alignOrderTotalToCfdi` ajusta total e IVA de la orden a lo facturado (solo si la diferencia es ≤ $0.05).
- Ticket de caja de una venta con anticipo: muestra Total de la venta, «Anticipo COT-…: -$X» y «A pagar», en lugar de poner como total solo lo cobrado.

## 2026-12-18 — Concepto de anticipo en mayúsculas
- El producto del concepto está guardado como `ANTICIPO_CFDI`; las comparaciones usaban `anticipo_CFDI` exacto y el concepto se colaba al carrito/venta del caso 2. Ahora `isAdvanceConceptSku` compara sin distinguir mayúsculas.
- Caja y Folios reciben `walk_in_name` del anticipo para mostrar el nombre de la persona.

## 2026-12-18 — Anticipo a público en general desde Cotizar
- `requestAdvance` ya no rechaza clientes sin RFC/razón social/CP: el receptor se resuelve al timbrar (`resolveAdvanceReceptor`) y sale a XAXX010101000 / 616 / S01 con el nombre de la persona.
- El cobro en caja (`collectAdvance`) tampoco exige datos fiscales: sin ellos timbra a público en general.
- `pos/quotations/:id/send-to-caja` acepta `walk_in_name` para corregir el nombre al reenviar.

## 2026-12-18 — Pruebas de punta a punta: correcciones
- Al registrar la venta del anticipo la orden quedaba al cliente de mostrador (`replacePosCart` sin `customer_id`). Ahora se manda el cliente de la cotización.
- La factura de la mercancía usa el uso de CFDI del anticipo (`advance_uso_cfdi`, o el del XML del anticipo); antes salía G01.

## 2026-12-18 — Cancelar anticipo desde caja sin ser el vendedor
- `POST pos/quotations/:id/cancel` hace lo mismo que `cancel-advance` pero sin filtro de vendedor (el cajero no es el vendedor; antes salía «Cotización no encontrada»). POS (caja y Folios) usa esta ruta.

## 2026-12-18 — Sin nota de crédito al aplicar el anticipo
- Al registrar la venta solo se timbra la factura real de la mercancía: descuento = base del anticipo y relación `07` al UUID del anticipo (método del remanente). Ya no se timbra el egreso «-ANT».
- Antes se hacían las dos cosas (descuento y egreso), así el anticipo se restaba dos veces.
- `summarize().applied` = hay factura de mercancía vigente. Los egresos viejos siguen ligados y se cancelan igual.

## 2026-12-18 — Anticipo a público en general y cancelación completa
- Cliente sin RFC válido, sin CP fiscal o de mostrador: el anticipo se timbra a `XAXX010101000`, régimen 616, uso S01, CP de la sucursal, con el nombre de la persona (`inv_s_quotations.walk_in_name`, migración `1799260000000`). Lógica en `electronic-invoicing/utils/advance-receptor.util.ts`.
- La factura de mercancía y la nota de crédito toman el receptor del XML del anticipo (mismo RFC y nombre). Probado en demo: anticipo, mercancía (relación 07) y nota de crédito a XAXX con nombre.
- `POST quotations/:id/cancel-advance`: cancela nota de crédito, mercancía y anticipo ante el SAT, anula el cobro del corte, cancela la venta ligada (libera existencia) y la cotización. Si la venta ya se cobró en caja se rechaza (va por devolución).
- `POST pos/sales/:id/cancel`: cancelar un ticket en la fila de caja; si viene de un anticipo cancela todo el anticipo.
- Cancelar solo la factura del anticipo ya no anula el cobro si el SAT no la canceló (pendiente de aceptación o error) y saca la cotización de la fila de caja.

## 2026-12-18 — La venta del anticipo va al mismo cliente
- Al cerrar un anticipo ya convertido, la venta regresa al cliente de la cotización antes de timbrar (antes tomaba el RFC de la venta y el régimen del cliente del anticipo: error «persona física / régimen 601»).
- `PATCH` de cliente en una venta POS con `advance_invoice_id` se rechaza si cambia el cliente.

## 2026-12-15 — Anticipos como submódulo por organización

- Nuevo submódulo `advance_payments` (Anticipos, hijo de Cotizaciones). Un anticipo nuevo (pedir, timbrar) necesita el submódulo prendido **y** la casilla de la razón social: `isAdvanceInvoicingEnabled` en `rbac/utils/tenant-submodule.util.ts`.
- Aplicar un anticipo ya facturado en una orden solo pide la casilla, para no dejar anticipos cobrados sin aplicar si se apaga el submódulo.
- Migración `1799190000000`: lo prende solo en organizaciones que ya tenían anticipos en alguna razón social (Madería Zona Norte). Nadie cambia.

## 2026-12-03 — Total de la cotización sin desvío de centavos

`recomputeTotals` sumaba IVA/IEPS como cantidad × `iva_unit`, y `iva_unit` se guarda con 2 decimales. Con cantidades grandes el total quedaba centavos abajo del carrito (20 pies tabla a $18.67 con IVA 8%: 403.20 vs 403.27) y el anticipo "por el total" se rechazaba. No dependía de la existencia. Ahora el impuesto sale de la base de la línea × porcentaje, igual que la orden de venta y el POS. Las líneas que muestra caja (`mapCajaLines`) usan el mismo cálculo. Las cotizaciones ya guardadas conservan su total.

## 2026-12-03 — Mensaje del monto de anticipo con cifras

`applyAdvanceRequest` separa los dos errores: "El anticipo debe ser mayor a 0" y "El anticipo ($X) no puede pasar el total de la cotización ($Y)". En el segundo deja en el log del servidor subtotal, IVA y descuento para ver de dónde sale la diferencia (reportado al pedir anticipo con material sin existencia).

## 2026-12-03 — Cotizar en POS con otra sucursal elegida

Al guardar una cotización POS, la validación del almacén usa la sucursal elegida en el POS (`location.billingBranchId`), igual que la venta. Antes usaba la sucursal principal del usuario y fallaba con "El almacén \"Bodega\" no pertenece a la sucursal seleccionada" cuando el vendedor trabajaba en otra sucursal (p. ej. CENTRO — Tijuana).

## 2026-12-03 — Regresar a ventas un anticipo con productos sin cobrar

Regla acordada: **anticipo sin cobrar → se puede regresar a ventas; ya cobrado → es cancelación.**

- Caso con productos: al guardar se sigue convirtiendo en venta (aparta por FIFO y la factura va en la venta). Si su anticipo no se ha cobrado, "Regresar a ventas" (caja) y "jalar" desde ventas ahora sí funcionan: se cancela la venta relacionada (libera lo apartado) y la cotización vuelve a `Creada` con `pos_stage` ventas. Regla: `getQuotationReturnToSalesBlockedReason` con `hasConvertedSale`; helper `releaseConvertedAdvanceSale` en `pos-shifts.service.ts`.
- Si la venta ya tiene cobros o pagos, `SalesOrderService.cancel` lo impide; si el anticipo ya se timbró, sigue bloqueado ("Ese anticipo ya fue cobrado y timbrado").
- Al reenviar a caja (`POST /pos/quotations/:id/send-to-caja`) una cotización con `advance_case = products`, se vuelve a convertir con `send_to_pos_caja` y `hold_available`, igual que al guardar.
- Caso sin productos: sin cambios (nunca se convierte hasta generar la venta).

## 2026-12-03 — Anticipos cobrados salen de la lista del POS

La lista Folios → Anticipos (`has_advance=true` en las cotizaciones de folios) ya no muestra cotizaciones cuya venta (`converted_to_sales_order_id`) está en `payment_status = Pagado`: ya no hay nada que continuar. Las que tienen venta pendiente de cobro siguen apareciendo. Antes COT-000399 (venta OSV-000838 pagada) seguía en la lista.

## 2026-11-25 — El anticipo se cobra en caja

Al guardar la cotización con anticipo no se timbra. La cotización entra a POS Caja, también si ya se abrió la venta de los productos. Caja cobra ese anticipo y el dinero entra al corte abierto. La venta no se cobra en ese momento: la diferencia y la factura final salen después, sobre la venta.

## 2026-11-25 — Folios, no Tickets

El vendedor sigue el anticipo en **Folios**. Abre en cotizaciones con anticipo. Busca el folio, pulsa Continuar y elige el carrito. Arriba del carrito queda la cotización, el anticipo cobrado y si caja cobra diferencia o hay que agregar producto. Copiar una orden es otra búsqueda, aparte. El botón Tickets ya no está.

## 2026-11-25 — Ventana de Cotizar

La ventana es más ancha y la cabecera ocupa la mitad. Cliente (o Público en General) y el resumen de productos van en una línea cada uno. El monto del anticipo es un solo campo, sin caja dentro de caja.

## 2026-11-25 — Cotizar, tickets y carrito

El anticipo solo se activa en **Cotizar** (Factura de anticipo, forma de pago, Demo o Producción). El CFDI se timbra al cobrar en caja, con el concepto Anticipo del bien o servicio.

Sin productos: queda la cotización. Con productos: se timbra el mismo concepto y se abre la venta con esos productos. Si hay existencia se aparta por FIFO; si no, la línea queda pendiente.

Al regresar, **Folios** lista la cotización. Se elige C1, C2 o C3. Arriba del carrito quedan el folio y el anticipo. Si falta dinero del anticipo, hay que agregar otro producto. Si la venta es mayor, caja cobra la diferencia. La factura de la mercancía relaciona el UUID del anticipo y la nota de crédito.

Si en Folios se abre la cotización del caso con productos, el sistema carga la venta relacionada en el carrito.

## 2026-11-25 — Textos del wizard

En punto de venta el diálogo pregunta **Sin productos** o **Con productos**. El monto va con IVA y se envía a caja. Al regresar, **Generar venta** pide los productos.

## 2026-11-25 — Wizard en punto de venta y en el detalle

El anticipo se pide desde POS Ventas, botón **Anticipo**, o desde el detalle de la cotización, **Pedir anticipo**. Las dos opciones mandan el monto con IVA a la caja de la sucursal. La factura se timbra al cobrar, siempre con el concepto «Anticipo del bien o servicio».

Sin productos: la cotización no lleva líneas. Con productos: guarda los del ticket, y la factura de anticipo sigue siendo el mismo concepto.

Cuando el anticipo ya está cobrado, **Generar venta** (Folios o el detalle) arma los productos, crea la orden y timbra la factura de mercancía con descuento, tipo de relación 07 y la nota de crédito. Si la venta es mayor, caja cobra la diferencia. Si es menor, no pasa.

Notas para la junta: [junta-anticipo-dos-casos-2026-11-25.pdf](junta-anticipo-dos-casos-2026-11-25.pdf).

Contrato para Pollux. La cotización sigue sin facturar la madera. Si la razón social tiene `advance_invoicing_enabled`, se puede timbrar un CFDI de anticipo. El cobro de la venta, cuando se convierte, entra al corte abierto de caja.

Interruptor: Configuración fiscal de la razón social, **Permitir factura de anticipo**.

## 2026-11-21 — Proceso para la maderería

El paso a paso para el equipo está en `proceso-factura-anticipo-madereria.pdf`, en esta misma carpeta. Cubre el anticipo desde POS Ventas, el cobro en caja, la diferencia al entregar y la aplicación del CFDI.

La diferencia se cobra en POS Caja, pestaña Por cobrar, sobre la orden. La pantalla muestra Total orden, Ya pagado y Por cobrar. El botón Confirmar cobro ya trae la diferencia. En efectivo se capturan los billetes o el monto manual. Si el anticipo cubrió el total, la orden queda pagada y no vuelve a caja.

## 2026-11-03 — El saldo fuera del anticipo usa crédito

Pedir un anticipo menor al total deja el resto en el crédito del cliente, en la razón social de la cotización. Hace falta crédito activo y disponible. Al editar la cotización, o la orden que salió de ella, ese saldo se ajusta. No se suma dos veces: abierta cuenta la cotización; convertida, la orden. En caja el anticipo muestra lo cobrado y lo pendiente. Cobranza POS y Puntos de venta traen las columnas Anticipo y Pendiente.

En el detalle de la cotización, tab **Instrucciones**, se explican los dos casos de operación.

## 2026-10-22 — RFC en caja y badge Anticipo

Si el catálogo tiene al cliente como física pero el RFC es de 12 (moral), el cobro ya no manda régimen 612. El RFC manda: 12 → 601, 13 → 612.

En POS Caja, el anticipo muestra badge **Anticipo**. En Cliente se ve RFC, razón, CP y régimen. **Editar RFC** abre la ficha fiscal. **Regresar a ventas** sigue en el header y en el aviso si los datos no cuadran. Caja puede cambiar de cliente; `collect-advance` guarda ese `customer_id` antes de timbrar.

## 2026-10-22 — Saldo en el detalle de la cotización

Cuando ya hay anticipo cobrado o CFDI vigente, el detalle (`GET /quotations/:id`) trae `amount_paid` y `amount_pending` en el header. En TOTALES se ve igual que en caja: **Total**, **Ya pagado**, **Por cobrar**. En Documentos, la tarjeta de la factura de anticipo también muestra lo pagado y lo que resta. No hay que convertir a venta para verlo.

## 2026-10-22 — Mixto al cobrar el anticipo en caja

`POST /api/tenant/pos/quotations/:id/collect-advance` admite `payment_method: "mixed"` con el mismo desglose de una venta. Crédito no. El corte guarda cada parte; solo el efectivo entra a caja. El CFDI se timbra con la forma de mayor importe (`01`/`02`/`03`/`04`), no con `99`, para poder seguir en PUE.

## 2026-10-22 — Regresar anticipo a ventas

Caja puede devolver el anticipo con el mismo botón **Regresar a ventas**. La COT sale de por cobrar (`pos_stage = ventas`) y se abre en Folios de POS Ventas. Ahí se corrige y se pulsa **Enviar a caja**.

Si ya se timbró el CFDI, 400. Editar la cotización desde ERP mientras sigue en caja también 400: hay que regresarla primero.

## 2026-10-21 — Guardar cotización: ventana ancha, cliente editable y datos del CFDI

Verificado: el anticipo ya entra a caja. La cotización con `advance_requested_total` sale en `GET /api/tenant/pos/pending-sales` con `kind: "advance"` y caja la cobra con `collect-advance`. Lo que aparece como «Cobrada manual» es un pago capturado a mano en la orden (flujo anterior); el anticipo nuevo se registra como **Anticipo** en el corte.

En POS Ventas, **Guardar cotización** ahora es una ventana ancha:

- Izquierda: total, cliente (RFC, razón social y CP fiscal), observaciones. **Editar datos** abre la edición del cliente en la pestaña fiscal y recarga los datos sin salir del diálogo. **Cambiar** abre el selector de cliente.
- Derecha: **Factura de anticipo**. Monto con IVA, atajos 30 % / 50 % / Total, resumen (total, anticipo, pendiente), **Uso CFDI**, **Método de pago** (PUE o PPD) y régimen del receptor (solo lectura, sale del cliente).
- La forma de pago la define caja al cobrar (efectivo, tarjeta, transferencia, cheque o mixto).
- Con el anticipo encendido el botón dice **Guardar y mandar anticipo a caja** y sigue bloqueado mientras falten datos fiscales.

El CFDI se timbra solo cuando caja cobra, con el Uso CFDI y el método de pago capturados aquí. Si no se capturan: `G03` y `PUE`.

`POST /api/tenant/quotations` acepta, junto a `advance_amount`:

```json
{
  "advance_amount": 1000,
  "advance_uso_cfdi": "G03",
  "advance_metodo_pago": "PUE"
}
```

`pending-sales` (`kind: "advance"`) regresa `advance_uso_cfdi` y `advance_metodo_pago`. Migración: `1793200000000-add-quotation-advance-cfdi-preferences`.

## 2026-10-19 — Anticipo desde Guardar cotización y cobro en caja

En POS Ventas, **Guardar cotización** tiene la casilla **Factura de anticipo**.

- Si está apagada, la cotización se guarda como siempre.
- Si está encendida, se muestra si el cliente ya tiene RFC, razón social y código postal fiscal. Si falta algo, **Guardar cotización** queda deshabilitado.
- El monto se escribe. Puede ser parcial o el total de la cotización, siempre con IVA, y no puede pasar el total.
- Al guardar se manda `advance_amount` en `POST /api/tenant/quotations`. La cotización guarda `advance_requested_total`.

Esa cotización aparece en POS Caja, en la lista de por cobrar, junto a las órdenes. Trae `kind: "advance"`, el folio COT y `amount_pending` igual al anticipo. **Regresar a ventas** (`POST /pos/quotations/:id/return-to-sales`) la saca de caja; Ventas la abre en Folios y la reenvía con `POST /pos/quotations/:id/send-to-caja`. Se cobra en efectivo, tarjeta, transferencia, cheque o mixto.

```
POST /api/tenant/pos/quotations/:id/collect-advance
```

El cuerpo es el mismo del cobro de una venta. Caja timbra el CFDI de anticipo (uso G03, PUE, régimen del cliente) y el dinero entra al corte abierto. Cuando el CFDI queda vigente, la COT sale de por cobrar.

## 2026-10-19 — Régimen del receptor y catálogos del diálogo

En **Factura de anticipo** y en **Aplicar anticipo**, Uso CFDI, Forma de pago y Método de pago (PUE o PPD) son listas, las mismas de la factura normal. El régimen del receptor no se elige: sale del cliente y se manda en `regimen_fiscal_receptor`.

- Público en general o mostrador sin RFC: `616`. Uso CFDI queda en `S01`.
- Persona física (`fiscal_person_type` o RFC de 13): `612`.
- Persona moral (RFC de 12) o sin RFC: `601`.

Al timbrar el anticipo, la forma de pago del CFDI sigue siendo `01`, `02`, `03`, `04` o `28`. En cobro mixto se usa la de mayor importe. `99` no se ofrece en el diálogo de timbrado; al aplicar el anticipo sí se puede elegir `99`.

## 2026-10-14 — Error 401 de Finkok al timbrar

`401: Fecha y hora de generación fuera de rango` no es sesión. Finkok rechazó el XML: la `Fecha` va adelantada respecto al código postal de la sucursal, o tiene más de 72 horas. El anticipo la arma en hora `America/Tijuana`. Si vuelve a fallar, el mensaje incluye la fecha enviada, el CP y el detalle de Finkok.

## 2026-10-14 — Dónde se ve la factura de anticipo

Queda en la cotización que la timbró. El detalle la muestra en el panel izquierdo y en Documentos: folio, UUID, total, PDF y XML.

```
GET /api/tenant/quotations/:id/invoices/:invoiceId/pdf
GET /api/tenant/quotations/:id/invoices/:invoiceId/xml
```

Al convertir a venta, la orden guarda `advance_invoice_id`. En Facturación de esa orden aparece la misma factura, marcada como Anticipo, con PDF y XML. No se vuelve a timbrar.

## 2026-10-14 — Timbrar anticipo en demo

El diálogo **Factura de anticipo** (cotización y orden) tiene el mismo selector Demo / Producción que la factura normal. En localhost arranca en Demo. El POST manda `environment`: `demo` o `production`. Sin credenciales de ese ambiente, Timbrar queda deshabilitado.

Si el POST falla (por ejemplo **400** sin corte abierto), el mensaje del API se muestra fijo arriba de Cancelar / Timbrar y en un aviso. No queda escondido al final del formulario.

## 2026-10-13 — Dos casos y monto con IVA

- Caso A: líneas reales en la cotización → factura de anticipo (monto en pesos con IVA, no porcentaje) → caja recibe el dinero ligado a la cotización → al entregar, orden + CFDI de mercancía con descuento = lo anticipado y Tipo Relación 07.
- Caso B: igual, pero la cotización nace con la línea temporal «Anticipo del bien o servicio» (84111506 / anticipo_CFDI / ACT). Cuando sepan los productos, se quita esa línea y se agregan las reales; el anticipo vigente se conserva.
- El diálogo de timbrado captura **monto que dejó (con IVA)** y el total pendiente. La API sigue recibiendo `base_amount` sin IVA.

---

## 1. Factura de anticipo

Botón **Factura de anticipo** en el detalle de la cotización (`Creada`) o en el detalle de la orden, si `can_stamp_advance`.

La captura en UI es el total con IVA (tope = total de la cotización/orden). Pollux deriva `base_amount = monto / (1 + iva/100)` antes de POST.

```
POST /api/tenant/quotations/:id/invoices/stamp-advance
POST /api/tenant/sales-orders/:id/invoices/stamp-advance
```

```json
{
  "base_amount": 10000,
  "iva_percentage": 8,
  "uso_cfdi": "G01",
  "forma_pago": "01",
  "metodo_pago": "PUE",
  "regimen_fiscal_receptor": "601",
  "environment": "demo"
}
```

`base_amount` es sin IVA. El cliente paga el total (base + IVA). Si se omite la base, sale de subtotal − descuentos. El XML lo arma el backend: clave `84111506`, identificación `anticipo_CFDI`, unidad `ACT`, cantidad 1, descripción «Anticipo del bien o servicio». Ejemplo operativo: cotización $10,000, el cliente deja $8,000 o $10,000. Lo pendiente se cobra al recoger.

`forma_pago` es el dinero que entra al corte abierto de la sucursal de la cotización:

| Código | Corte |
|--------|--------|
| `01` | Efectivo (entra al efectivo esperado) |
| `04` o `28` | Tarjeta |
| `03` | Transferencia |
| `02` | Cheque |
| Mixto en caja | CFDI con la forma de mayor importe; el corte guarda cada parte |

Sin corte abierto de hoy: **400** y no se timbra. El detalle del corte lista esos cobros en `advance_payments` y los suma en `cash_drawer`.

## 2026-10-19 — El anticipo entra al corte abierto

El cobro del anticipo (el de la cotización, antes del saldo en POS) queda en el corte abierto de esa sucursal. En la orden el origen de ese pago es **Anticipo**, no «Cobrada manual». En Caja, pestañas Cortes y Órdenes cobradas, sale en **Anticipos** con el folio de la cotización. Al cerrar el corte, «Cobrado en efectivo» incluye ese importe. El segundo cobro (el saldo en POS) sigue siendo otro movimiento del mismo corte.

Al convertir, ese importe ya está pagado en la orden. Caja, si se envía, solo cobra la diferencia. Si el anticipo cubrió el total, la orden queda `Pagado` y no se vuelve a cobrar.

Cancelar el anticipo (motivo 02) mientras el corte siga abierto saca el dinero de ese corte. Si el corte ya cerró: **400**.

Solo puede haber un anticipo vigente. El header trae `advance_invoice` (`id`, `uuid`, `series`, `folio`, `subtotal`, `total`, `stamp_status`, `sat_status`, `applied`).

Cancelar el anticipo (motivo 02) mientras no esté aplicado:

```
POST /api/tenant/quotations/:id/invoices/:invoiceId/cancel
POST /api/tenant/sales-orders/:id/invoices/:invoiceId/cancel
{ "motivo": "02" }
```

Si ya hay factura de mercancía o nota de crédito ligadas, **400**: cancelar esas primero.

Con anticipo vigente no se editan líneas ni se cancela la cotización (`cancel_blocked_reason`).

Al convertir, la orden hereda `advance_invoice_id`.

## 2. Aplicar el anticipo

En el tab Facturación de la orden, si `can_apply_advance`:

```
POST /api/tenant/sales-orders/:id/invoices/apply-advance
```

```json
{
  "uso_cfdi": "G01",
  "uso_cfdi_aplicacion": "G02",
  "forma_pago": "03",
  "metodo_pago": "PUE",
  "regimen_fiscal_receptor": "601"
}
```

Timbre en este orden:

1. Factura de la mercancía (las líneas reales), descuento = base del anticipo, relación `07` al UUID del anticipo. Si el anticipo cubrió todo, el total es 0. Si la orden es mayor, el total es la diferencia.
2. Nota de crédito (egreso) por el mismo importe del anticipo, concepto `84111506`, descripción «Aplicación de anticipo», relación `07`.

Si la nota de crédito falla después de la mercancía, el mensaje lo dice. Volver a llamar el mismo endpoint: no repite la factura que ya quedó vigente.

**Nueva factura** del tab queda bloqueada mientras el anticipo no esté aplicado.

## 3. Cobro en el corte

Al convertir, `GET /api/tenant/quotations/:id/collection-preview`:

```json
{
  "sucursal": "BUENOS AIRES",
  "open_shift": { "id": "uuid", "shift_date": "2026-09-26" }
}
```

`open_shift` null = no hay corte de hoy.

| Respuesta | Body | Resultado |
|-----------|------|-----------|
| Sí, generar cobro | `send_to_pos_caja: true` | OV `POS`, surtida, en ese corte, `Pendiente`. Caja la ve con `quotation_folio` |
| No | `send_to_pos_caja: false` | OV `MANUAL`, sin inventario y sin deuda |
| Sí, pero no hay corte | — | **400**. La cotización sigue `Creada` |

Si dijeron que no:

```
POST /api/tenant/sales-orders/:id/send-to-collection
```

Solo si `can_send_to_collection` (viene de cotización, pendiente, hay corte abierto, no está ya en ese corte).

Si dijeron que sí por error y aún no se cobra:

```
POST /api/tenant/sales-orders/:id/withdraw-from-collection
```

Solo si `can_withdraw_from_collection`. Libera lotes, vuelve a `MANUAL` / `Creada` y sale de caja. No genera deuda.

## 4. Cancelar la venta y regresar la cotización

`POST /api/tenant/sales-orders/:id/cancel` en una orden con `converted_from_quotation_id`:

- Libera lotes.
- Pasa la orden a `Cancelada`.
- La cotización vuelve a `Creada` y `converted_to_sales_order_id` queda null.
- El anticipo, si sigue vigente en la cotización, se queda. No se timbra otro hasta cancelarlo.
- Se puede convertir otra vez o cancelar la cotización (si no hay anticipo vigente) y crear otra.

No regresa la cotización si:

| Bloqueo | Mensaje |
|---------|---------|
| Factura CFDI vigente en la orden | Cancela la factura primero |
| Ya cobrada o con pagos | No se puede cancelar ni regresar la cotización |

El anticipo de la cotización no bloquea cancelar la orden. Bloquea cancelar la cotización.
