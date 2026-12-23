# API — Contabilidad

Catálogo de cuentas, pólizas y estado de resultados por razón social. Base: `/api/tenant/general-ledger`. Módulo `general_ledger`; permisos `general_ledger:ViewMenu | Read | Create | Post | Configure`. Vistas: `src/app/features/general-ledger/docs/UI_GENERAL_LEDGER.md` del frontend.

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
DIOT, balance general, importar el catálogo de CONTPAQi, una cuenta por cada banco.
