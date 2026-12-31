# API — Formatos de documentos (`tenant/document-formats`)

Con qué formato imprime cada razón social. Pantalla: `src/app/features/settings/docs/UI_DOCUMENT_FORMATS.md` del frontend.

## 2026-12-30 — Folio completo en la remisión con pagaré
- El recuadro «FOLIO» perdía el número cuando la serie trae guion: `OSV-VTI-000035` salía «OSV VTI». Ahora el número es lo que va después del último guion.

## 2026-12-28 — Creación
- Por qué: una empresa pidió su remisión con pagaré y copias. Hacerlo solo para ella en el código obligaría a repetirlo con cada empresa.
- **Reglas**
  1. En el código no hay nombres ni identificadores de empresas. Hay un catálogo (`document-format.catalog.ts`) y cada razón social elige.
  2. Sin registro en `document_formats` se imprime el estándar. Un formato retirado, una opción inválida o un error al leer también caen en el estándar.
  3. Toda consulta lleva `tenant_id`. Guardar o ver la muestra con una razón social de otra organización responde 404. Lo cubre `document-formats.service.spec.ts`.
  4. Un cambio al dibujo de un formato lo ven todas las que lo usan. Si solo lo quiere una, se agrega como opción (apagada por defecto) o como formato nuevo.
- **Agregar un formato**: entrada en el catálogo con sus opciones y función en `formats/`, registrada en `REMISSION_BUILDERS`. La pantalla se arma sola.
- **Agregar un documento**: entrada en el catálogo y, donde se genera su PDF, preguntar a `DocumentFormatsService`.
- Formato `promissory` (Con pagaré): no lleva pagaré si la venta está pagada. Vence según los días de crédito del cliente; de contado, el mismo día.

| Método | Ruta | Permiso |
|---|---|---|
| GET | `/` catálogo y lo elegido por razón social | `FiscalConfiguration:Read` |
| PUT | `/:fiscalConfigurationId/:document` `{ format, options }` | `FiscalConfiguration:Update` |
| POST | `/:fiscalConfigurationId/:document/preview` PDF de muestra, no guarda | `FiscalConfiguration:Read` |

Tabla: `document_formats` (migración `1799500000000`).
