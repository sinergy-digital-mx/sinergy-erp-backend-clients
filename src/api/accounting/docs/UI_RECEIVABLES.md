# UI — Cuentas por cobrar

Antigüedad de saldos, estado de cuenta, pagos de clientes, agentes de cobranza y cuentas de depósito. API: `/api/tenant/receivables`.

## 2026-12-30 — Permiso por sección
- `/tenant/receivables` pide `Accounting:ViewCollections`. En `/tenant/accounting`, además de `Read`: caja `ViewCashier`, proveedores `ViewPayables`, cobranza `ViewCollections`. La migración los dio a todo rol que ya podía ver.

## 2026-12-29 — Candados de cobranza
- Con folios por serie, `POST payments` rechaza ventas sin factura: primero se factura la remisión.
- No se borra un pago ni se cancela una factura con complemento vigente; el error dice qué complemento cancelar primero.
- El vencimiento se calcula con la fecha del negocio (Tijuana), no con la del servidor.

## 2026-12-28 — Toda remisión lleva folio RE
- Por qué: las remisiones que nadie pasó por Facturación solo mostraban el folio de la orden.
- Al consultar remisiones o abrir su PDF, las ventas sin factura ya entregadas o en ruta reciben su RE, de la más vieja a la más nueva (`OrderDocumentService.numberRemissions`). Solo con la regla `billing_before_departure`.
- Las que siguen preparándose no lo toman: Facturación todavía elige. No se listan; el detalle dice cuántas son en `not_out`.
- El PDF lleva el RE como folio y la orden como referencia.

## 2026-12-28 — Solo facturas en Aplicar pagos y programación por cliente
- `GET tenant/receivables/application` y `/:customerId` reciben `kind=invoice|remission` (por defecto `invoice`). Las remisiones ya no se mezclan con lo que se cobra.
- Cada documento trae `document_kind` (CN, CR, RE) y `document_folio`.
- `tenant/customer-schedules` (tabla `acc_customer_schedules`): por razón social, cada cuándo enviar el estado de cuenta (`statement`) o facturar sus remisiones (`invoicing`). Solo recuerda; nada se envía ni se factura solo.
- El estado de cuenta lo programa su agente de cobranza o quien tenga `accounting:ManageStatements`; la facturación, quien puede timbrar.
- Al facturar remisiones de un cliente al que ya le tocaba, pasa a su siguiente fecha.

## 2026-12-28 — Los Excel de cobranza, como los originales
- Cobranza pidió el mismo acomodo de los reportes que ya usaba: encabezado azul, «SALDOS VENCIDOS» y «SALDOS POR VENCER» en rojo, el total antes de sus tramos y renglones con borde.
- Una columna angosta en blanco separa lo vencido de lo por vencer.
- `detail=branch` es el reporte original: un renglón por código, en orden alfabético. Agente, días de crédito y documentos van ocultos (se abren con el «+»). `document` agrega «Días por Vencer».
- Estado de cuenta: bloque Cliente/Nombre, saldo inicial, movimientos, suma y Resumen. No lleva «Tipo de Cambio» ni «Estado del Documento»; en su lugar van la factura y los días vencidos.
- Código: `receivables-export.service.ts`.

## 2026-12-28 — Complementos de pago (CEP)
- `GET /tenant/receivables/complements?date_from&date_to&fiscal_configuration_id&search&state=live|cancelled`: `{ has_more, complements }`, tope 1,000. Fecha, importe y facturas salen del XML; si un CEP mezcla monedas, `amount` va en pesos.
- `POST /tenant/receivables/complements/download`: mismos filtros más `content` (`all`, `pdf`, `xml`, `excel`) e `ids` opcional. Responde el ZIP o el Excel. Más de 1,000 → 400.
- ZIP: carpetas `PDF` y `XML`; `Cancelados/` aparte y una carpeta por RFC emisor si hay varios. Un PDF que no se pueda leer se anota en `PDF que faltaron.txt`.
- Permisos: `Accounting:Read` y `electronic_invoices:Read`.
- Código: `payment-complements.service.ts`, `payment-complements.util.ts`.

## 2026-12-28 — Aplicar pagos
- `GET /tenant/receivables/application?search=`: razones sociales con algo abierto (pendiente, vencido, facturas, remisiones). La búsqueda no recorta el saldo.
- `GET /tenant/receivables/application/:customerId`: facturas y remisiones de todas las sucursales con el mismo RFC, con `to_weigh`.
- `POST /tenant/receivables/payments` acepta `amounts` (en el orden de `order_ids`): lo aplicado a cada venta; debe sumar `amount`. Sin él reparte por vencimiento, como antes. Responde `complement.invoice_ids`.
- Los pagos recibidos traen `complement_id`.
- Código: `payment-application.service.ts`, `payment-application.util.ts`.

## 2026-12-28 — Proceso de cobranza

Sustituye en pantalla a «Cuentas por cobrar» y «Flujo de deuda», que daban dos versiones de lo mismo. Los endpoints viejos siguen.

**Permisos.** Consultar: `Accounting:Read`. Registrar pagos, asignar agentes y editar cuentas: `Accounting:ManageReceivables`.

**Qué entra.** Toda venta entregada o facturada con saldo, a crédito o de contado. Saldo = total − anticipo − abonos − notas de crédito. Vence a los días de crédito del cliente; de contado, el mismo día. Las sucursales con el mismo RFC son un solo cliente (los RFC genéricos no se juntan).

| Endpoint | Para qué |
|---|---|
| `GET /` | Antigüedad a una fecha de corte: 4 tramos vencidos y 4 por vencer de `bucket_days` días |
| `GET export/excel?detail=company\|branch\|document` | El mismo reporte en Excel |
| `GET statement` y `statement/export/excel\|pdf` | Estado de cuenta por razón social o sucursal; el Excel sin `customer_id` trae a todos |
| `GET payments` | Pagos recibidos del periodo, de cualquier origen |
| `POST payments` | Un pago para una o varias ventas |
| `POST agents/assign`, `GET agents/excel`, `POST agents/import` | Agente de cobranza por cliente. En el Excel, lo vacío no cambia |
| `GET/POST bank-accounts`, `PATCH bank-accounts/:id` | Cuentas de depósito por razón social (CLABE de 18 o cuenta de 10) |

**Pago.**
- Folio `PAG-00001` por organización. Se aplica primero a lo que vence antes.
- Solo ventas en pesos, de un cliente y de una razón social nuestra. Las facturadas en dólares se cobran desde la orden, que convierte con el tipo de cambio del día.
- `expected_pending` es el saldo que vio el usuario; si cambió, se rechaza. Se registra un pago a la vez por organización.
- Las facturas PPD llevan un solo complemento con todas; PUE y ventas sin factura no llevan. Si el timbrado falla, el pago queda registrado y se avisa (`complement.status = failed`).
- La cuenta de depósito va en el complemento (`RfcEmisorCtaBen`, `CtaBeneficiario`) solo con cheque, transferencia y tarjeta.

**Tablas.** `acc_bank_accounts`, `acc_receivable_payments`; `customers.collection_agent_user_id`; `inv_s_sales_order_payments.receivable_payment_id`.
