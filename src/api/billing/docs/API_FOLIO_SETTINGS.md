# API — Folios por razón social (`tenant/folio-settings`)

Regla por organización, apagada por defecto. Tabla `folio_settings`; sin renglón, un solo consecutivo.

## 2026-12-29 — Creación
- Por qué: hay organizaciones con dos razones sociales que llevan sus documentos por separado.

| Método | Ruta | Permiso | Uso |
|--------|------|---------|-----|
| GET | `/` | `FiscalConfiguration:Read` | `{ per_company, companies: [{ id, name, code, example }] }` |
| PUT | `/` | `FiscalConfiguration:Update` | `{ per_company: boolean }` |

- Encendida, la clave de la razón social va en el folio: `OSV-VTI-000001`. Clave = su `prefix`; sin prefijo, las letras del RFC; si se repite, más la homoclave (máx. 8).
- Con clave: OSV, ODC, COT, TRF, AUD, AJI, MER, PAG, PC y FAPG. Inventario usa la razón social del almacén o, si no tiene, la de su sucursal; TRF, la del almacén que envía.
- Sin clave: RE, CN, CR y N (`RE-1`), pero cada razón social lleva su cuenta (`order_document_series.scope`, `order_documents.fiscal_configuration_id`).
- Los folios de envío (`DIC2926-MAR-1`) siguen por día: una unidad puede llevar órdenes de varias razones sociales.
- Cambiar la razón social de una orden, compra o cotización le da el folio que sigue en la nueva.
- Cambiar el prefijo de una razón social empieza otra cuenta. Los folios ya dados no cambian.
- Código: `api/billing/utils/company-folio.util.ts`. Migración `1799610000000-folios-per-company`.
