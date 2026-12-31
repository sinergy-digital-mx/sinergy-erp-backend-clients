# API — Contabilidad

Catálogo de cuentas, pólizas y estado de resultados por razón social. Base: `/api/tenant/general-ledger`. Módulo `general_ledger`; permisos `general_ledger:ViewMenu | Read | Create | Post | Configure`. Vistas: `src/app/features/general-ledger/docs/UI_GENERAL_LEDGER.md` del frontend.

## 2026-12-31 — IVA: póliza que salda el mes y también mueve IVA pendiente

- `GET vat` ya no cuenta una póliza que baja a la vez el IVA cobrado y el pagado, aunque toque cuentas de IVA pendiente.
- Por qué: la póliza de impuestos de julio importada de CONTPAQi también regresaba 41,429.75 a pendiente, y el mes salía en cero y negativo.

## 2026-12-30 — Bancos, por pagar y devolución de IVA

Por qué: acuerdos de las juntas de contabilidad (conciliar el banco, saber qué se debe y juntar los papeles que pide el SAT). Migración `1799660000000-ledger-banks`.

| Método | Ruta | Permiso |
| --- | --- | --- |
| GET | `/banks`, `/banks/:id/movements?period=`, `/banks/:id/movements/export/excel` | Read |
| PUT | `/banks/:id/ledger-account` | Configure |
| POST | `/banks/:id/statement` (multipart `file`: Excel, CSV o PDF) | Create |
| DELETE | `/banks/imports/:importId` | Create |
| GET | `/bank-movements/:id/options` | Read |
| PUT | `/bank-movements/:id/entry` (`entry_id` o null) | Create |
| POST | `/bank-movements/entries` (hasta 200, misma cuenta) | Create |
| GET | `/payables`, `/payables/export/excel?vendor=` | Read |
| GET | `/vat-refund?period=` | Read |
| POST | `/vat-refund/files` (hasta 60), `/entries/:id/files` | Create |
| POST | `/vat-refund/zip` | Read |
| GET / DELETE | `/entry-files/:id` | Read / Create |
| GET | `/received/summary?period=` | Read |

- **Banco:** el Excel se lee por encabezados; el PDF, con IA. Un movimiento ya subido no se repite, aunque se suba el mes cada día. Se comprueba que cada saldo cuadre con la suma.
- **Pareja movimiento–póliza:** mismo importe y fecha cercana; se puede ligar o separar a mano y lo separado no se vuelve a ligar solo. Las pólizas creadas desde el banco nacen en borrador.
- **Por pagar:** compras recibidas sin pagar y facturas de gasto sin registrar. Vence a los días de crédito del proveedor. Vencido en 1 a 7, 8 a 14, 15 a 21 y más días.
- **Devolución:** pólizas del mes con pago e IVA. Por cada una: póliza en PDF, factura (XML y PDF), complemento si es a crédito y comprobante del banco. El ZIP lleva una carpeta por pago y `Relacion.xlsx`.
- El complemento cuenta como listo cuando un complemento recibido menciona esa factura.

## 2026-12-29 — Agente de IA

Por qué: consultar, revisar y registrar desde un chat, sin saber en qué pantalla está cada cosa.

| Método | Ruta | Permiso |
| --- | --- | --- |
| POST | `/agent/turn` (multipart: `fiscal_configuration_id`, `period`, `message`, `history`, `files`) | Read |
| POST | `/agent/confirm` (`fiscal_configuration_id`, `kind`, `payload`) | Read, y el de cada cambio |

- **Consulta (Read):** estado del mes e impuestos estimados, revisión de errores, cuentas y movimientos, cliente o proveedor, pólizas, pólizas parecidas, estado de resultados, balance, IVA y facturas recibidas. Lo que debe un cliente pide además `Accounting:Read`.
- **Cambios (tarjeta):** `save_entry`, `delete_draft` y `generate_month` piden Create; `post_entries` (hasta 200) y `cancel_entry` piden Post.
- **Candado:** no cambia nada en un mes cerrado ni en uno con pagos, declaración de proveedores o balanza ya presentados. La declaración anual bloquea todo su año. El envío del catálogo no bloquea. Se revisa al preparar y al confirmar; las pantallas de siempre conservan su regla (solo mes cerrado).
- Cerrar o reabrir un mes y registrar un acuse se hacen en su pantalla; el agente da el botón.

## 2026-12-29 — Facturas recibidas desde el SAT y pólizas en XML

Por qué: que las facturas de proveedores lleguen solas y que las pólizas estén listas si el SAT las pide.

### Endpoints (`/received`)
| Método | Ruta | Permiso |
| --- | --- | --- |
| GET | `/received` (`period`): estado de la conexión y comprobantes del mes | Read |
| GET | `/received/:uuid/xml` | Read |
| POST, PUT, DELETE | `/received/connection`: conectar (multipart `certificate`, `private_key`, `password`, `since`, `auto_draft`), cambiar la opción, borrar la e.firma | Configure |
| POST | `/received/sync`: buscar ahora y reintentar lo que falló | Create |
| POST | `/received/preview`, `/received/expenses`, `/received/dismiss` | Create |

### Descarga (`services/sat-sync.service.ts`)
- Servicio de descarga masiva del SAT, versión 1.5. Pide la **e.firma**; con el sello digital el SAT no entrega facturas. Llave y contraseña van cifradas (`ENCRYPTION_KEY`) y no salen por la API.
- Cada 10 minutos avanza lo pendiente. Pide mes por mes desde el día elegido hasta ayer y vuelve a cubrir los últimos 3 días. Al estar al día pide una vez por día la lista de canceladas de los últimos 90.
- El SAT tarda de minutos a horas y limita de por vida las solicitudes iguales: cada reintento empieza un segundo antes. Si un periodo trae demasiadas facturas se parte a la mitad.
- Si el SAT rechaza la e.firma se detiene hasta que alguien la cambie o use «Buscar ahora».
- No guarda nómina ni comprobantes a nombre de otro RFC.
- Estados: `pending`, `purchase` (el proveedor existe en Compras), `recorded`, `dismissed`, `other` (complementos y notas de crédito), `cancelled`.
- `auto_draft` (apagado de inicio): deja el borrador si ya se conoce la cuenta del proveedor y la fecha de pago. La de una factura a crédito sale de su complemento de pago si se liquidó en uno solo.

### Pólizas en XML
- `GET /closing/file` con `kind=entries`, `request_type` (`AF` revisión, `FC` revisión a un tercero, `DE` devolución, `CO` compensación) y `request_number`. Anexo 24 versión 1.3, validado contra el XSD del SAT. No se envía cada mes.
- Las facturas de una póliza van en su primer movimiento.

### Cierre
- Aviso nuevo `received`: facturas del SAT sin registrar o canceladas que siguen en una póliza.
- `vat_vendor` lista las pólizas que tienen IVA pagado sin factura.

### Tablas
Migración `1799570000000-sat-received-invoices`: `sat_connections`, `sat_downloads`, `sat_received_invoices`. También cambia las siglas por el nombre completo en las cuentas del catálogo inicial que nadie renombró.

### Pendiente
Conciliación bancaria, balanza de cierre (mes 13) y complementaria, proveedores extranjeros en la declaración de proveedores. Falta probar la descarga con una e.firma real.

## 2026-12-29 — Cierre del mes, declaraciones y gastos por XML

Por qué: declarar sin capturar dos veces y dejar solo la revisión en manos de una persona.

### Endpoints
| Método | Ruta | Permiso |
| --- | --- | --- |
| GET | `/closing` (`period`): pendientes, IVA, ISR, retenciones, DIOT y fechas límite | Read |
| GET | `/closing/file` (`period`, `kind` = `catalog`, `trial_balance`, `diot`) | Read |
| POST | `/closing/vat-entry`: borrador que salda el IVA | Create |
| PUT | `/closing/profile`: coeficiente, pérdidas e IVA a favor del año | Post |
| POST, DELETE | `/closing/filings`: anotar o quitar un acuse. No envía nada al SAT | Post |
| POST | `/expenses/preview`, `/expenses`: leer XML de gastos y guardar un borrador por factura | Create |
| PUT | `/entries/:id/repeat`: repetir cada mes | Create |

### Archivos para el SAT
- Catálogo y balanza: Anexo 24 versión 1.3, en ZIP con nombre RFC + año + mes + `CT` o `BN`. Validados contra los XSD del SAT. Solo dos niveles de cuenta.
- DIOT: 54 campos separados por `|`, sin decimales (instructivo de enero de 2025). Sale de `gl_entry_documents.tax_detail`, que llenan los pagos a proveedores y los gastos por XML. Las pólizas a mano no entran: el cierre avisa cuánto IVA quedó sin factura.
- La balanza y la DIOT no se descargan si el mes tiene borradores.

### Impuestos (estimación; los confirma el contador)
- IVA: cobrado menos pagado, con el saldo a favor arrastrado desde enero.
- ISR: solo régimen 601. Ingresos del año × coeficiente − pérdidas, al 30%, menos los pagos de la cuenta con código 114.01. Otros regímenes no se calculan.
- Fechas límite sin recorrer por días inhábiles.

### Automático
- `auto_generate` (apagado de inicio): a las 3:30 de Tijuana rehace los borradores del mes y, hasta el día 20, los del anterior. Nunca contabiliza ni toca meses cerrados.
- `repeat_monthly`: la póliza se copia una vez por mes, el mismo día, cambiando el mes en el concepto.
- Gastos: valida que la factura sea de la empresa y no esté ya en otra póliza, y propone la cuenta usada la última vez con ese RFC. Se fecha el día del pago.

### Tablas
Migración `1799510000000-ledger-closing`: tabla `gl_filings` y columnas `gl_settings.auto_generate`, `gl_settings.tax_profile`, `gl_entries.repeat_monthly`, `gl_entries.repeated_from`, `gl_entry_documents.tax_detail`.

## 2026-12-23 — Ejemplos para demostraciones

- `scripts/ledger-examples.js <razón social>` inicia la contabilidad (compras directo al costo) y captura noviembre y diciembre con nombres ficticios y el prefijo «EJEMPLO ·».
- `--reset` los borra y vuelve a salir el asistente. No borra nada si hay pólizas que no son ejemplos.
- Cargado en Central de Verduras Tijuana. La Verdulería de Tijuana sigue sin iniciar.

## 2026-12-23 — Balanza, auxiliar, balance general e IVA

- `GET /trial-balance` y `GET /balance-sheet` (`year`, `from_month`, `to_month`, `drafts`), ambos con `/export/excel`. `GET /vat` (`year`, `drafts`). Permiso `Read`.
- `GET /accounts/:id/movements` incluye saldo inicial, saldo final y saldo de cada movimiento, y suma las subcuentas de cualquier nivel.
- Los saldos salen de `gl_entry_lines`; no se guardan aparte. Las cuentas de resultados empiezan en cero cada año. Lo que un año anterior no traspasó a capital sale como «Resultado de ejercicios anteriores por traspasar».
- Corto y largo plazo se separan por el código agrupador del SAT: activo desde 150, pasivo desde 250.
- IVA en flujo de efectivo: cobrado menos pagado. La póliza que salda el IVA del mes no cuenta como IVA nuevo. No considera saldos a favor de otros meses ni retenciones.
- El catálogo inicial suma activo fijo, depreciación, sueldos, IMSS, impuestos por pagar y retenidos.
- Sigue pendiente: XML de contabilidad electrónica del SAT y DIOT.

## 2026-12-23 — Régimen en `/fiscals`

- `GET /fiscals` incluye `fiscal_regime` y `persona_type`: la pantalla inicial recomienda cómo registrar el costo según el régimen.

## 2026-12-23 — Primera versión

La migración `1799390000000-general-ledger` lo activa solo en Verdulería. Las demás organizaciones quedan con el módulo apagado; al activarlo en otra hay que dar los permisos a sus roles.

### Cómo se arma una póliza
- Una póliza **agrupa varios documentos** (como la llevan hoy en CONTPAQi). Cada documento queda ligado con su folio, factura, UUID y RFC, y solo puede estar en una póliza vigente.
- Cada cuánto sale una se configura por regla:

| Regla | Tipo | Agrupación inicial |
| --- | --- | --- |
| `sales`, `credit_notes`, `cost_of_sales` | Diario | por día |
| `purchases` | Diario | por fecha de vencimiento («PASIVO PAGO AL …») |
| `collections` | Ingresos | por día |
| `vendor_payments` | Egresos | una por pago |
| `cash_outflows` | Egresos | por día |

- Nunca se mezclan meses en una póliza.
- Ciclo: `draft` → `posted` → `cancelled`. El número se asigna al contabilizar. Cancelar conserva el número y libera los documentos.
- Volver a generar rehace los borradores del mes con los datos de hoy. No toca los editados a mano ni los contabilizados, y quita los borradores de reglas que ya no aplican.
- Si una venta contabilizada se cancela o cambia su total (producto que el cliente ya no quiso), sale en «Necesitan atención»: se cancela la póliza y se genera de nuevo. En ventas en dólares solo se avisa la cancelación.
- Un mes cerrado no admite cambios hasta reabrirlo. No se cierra con borradores pendientes.

### Criterios contables
- Costo (`cost_method`): `purchases` lleva la compra directo al costo; `inventory` la lleva al inventario y saca el costo al vender, con el mismo cálculo del reporte de costo promedio.
- La venta se fecha el día de la orden. El IVA pasa de «por cobrar» a «cobrado» (y de «por acreditar» a «acreditable pagado») con el pago.
- El anticipo de un cliente es pasivo hasta que se aplica a la venta. Su IVA se reconoce al aplicarlo: falta que lo confirme el contador.
- Pagar una compra que no se ha recibido es un anticipo, sin utilidad ni pérdida cambiaria.

### Endpoints
| Método | Ruta | Permiso |
| --- | --- | --- |
| GET | `/fiscals`, `/settings`, `/accounts`, `/accounts/:id/movements`, `/pending`, `/entries`, `/entries/:id`, `/entries/export/excel`, `/entries/:id/excel`, `/income-statement`, `/income-statement/export/excel` | Read |
| POST, PUT, DELETE | `/entries`, `/entries/generate`, `/entries/:id` | Create |
| POST | `/entries/post`, `/entries/post-period`, `/entries/:id/cancel`, `/periods/close`, `/periods/reopen` | Post |
| POST, PUT | `/settings`, `/accounts`, `/accounts/:id` | Configure |

### Tablas
`gl_accounts`, `gl_settings`, `gl_entries`, `gl_entry_lines`, `gl_entry_documents`, `gl_periods`. Migración `1799390000000-general-ledger`: también da de alta el módulo y sus permisos, y renombra el módulo `accounting` a «Cobranza y pagos».

### No incluido
DIOT, importar el catálogo de CONTPAQi, una cuenta por cada banco.
