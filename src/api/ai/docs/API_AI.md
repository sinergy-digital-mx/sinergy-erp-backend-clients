# API · Inteligencia artificial por organización

## 2026-12-31 — Gráficas y métricas de clientes en el asistente

- `services/assistant-metrics.service.ts` (solo lectura, por organización):
  - `sales_chart`: órdenes o importe por día, semana, mes, sucursal, estatus, vendedor, cliente o producto. Devuelve la acción `chart`; los números salen de la consulta, no de la IA. Permiso `sales_orders:Read`.
  - `customer_metrics`: registrados, compraron, repitieron, primera compra y compradores por sucursal. Permiso `customers:Read`.
  - `inactive_customers`: clientes que llevan N días sin comprar. Permiso `customers:Read`.
- Pesos y dólares no se suman: la gráfica usa una moneda y avisa de la otra.
- «Por sucursal» es dónde compraron, porque casi ningún cliente importado tiene sucursal de registro. No cuenta «Público en general».
- `find_sales_orders` también filtra por pago y fecha de entrega, y devuelve `total_found`.

## 2026-12-31 — Límite del formato de respuesta

- El proveedor acepta máximo 16 campos con tipos combinados (`anyOf`) por solicitud; compras pedía 18 y todo se rechazaba con 400. Ahora los textos sin dato llegan como `""`.
- `utils/schema-limits.spec.ts` revisa los `*_SCHEMA` de la IA.
- Un rechazo que no es por el archivo ya no dice «no aceptó la imagen».

## 2026-12-31 — Órdenes de compra con IA

Permiso `purchase_order_ai:Create` (módulo `purchase_order_ai`). Por ahora solo Maderería, en los roles Dirección y Administración.

- `POST ai/purchase-order/turn` (multipart: `message`, `history`, `draft`, `vendor_id`, `billing_branch_id`, `files`): lee el documento y devuelve proveedor, moneda, facturas, pedimento, renglones y gastos. No guarda nada.
- `GET ai/purchase-order/products`: búsqueda manual.
- `POST ai/purchase-order/review`: unidades y último costo de cada producto con el proveedor, y facturas que ya están en otra orden.
- `POST ai/purchase-order/learn`: recuerda qué producto es cada referencia. Se guarda en `ai_order_aliases` con `customer_id = vendor:<id>`.
- Lo común con ventas está en `services/order-assistant.base.ts`.
- `utils/measure-match.util.ts`: en compras las medidas cuentan. El nombre idéntico se elige solo; otra medida queda como opción. Ventas no cambia.

## 2026-12-30 — Unidades de la lista del cliente

- `POST ai/sales-order/units` (`customer_id`, `product_ids` hasta 200): unidades de cada producto, la base primero, con `in_list` si tienen precio en la lista del cliente. Permiso `sales_orders:Create`.

## 2026-12-30 — Carátula bancaria

- `POST /tenant/ai/bank-cover` (multipart `file`, permiso de crear o editar proveedores): devuelve banco, titular, RFC, cuenta y CLABE. Revisa el dígito verificador de la CLABE. No guarda nada.

## 2026-12-30 — Notas generales de la orden
- `POST ai/sales-order/turn` recibe `notes` (las del borrador) y la `note` de cada renglón, y devuelve `notes` completas (máx. 500) o null. Antes las notas generales se perdían y las de renglón se borraban en el siguiente mensaje.

## 2026-12-30 — Herramientas sin permiso propio

Una `AgentTool` con la lista de permisos vacía siempre se ofrece a la IA. Es para agentes que revisan el acceso por su cuenta antes de cada vuelta, como `access-assistant`.

## 2026-12-29 — Clientes y productos parecidos

- `utils/customer-match.util.ts` compara nombres sin importar espacios ni errores de escritura. Las herramientas de clientes regresan los parecidos cuando no hay coincidencia; el usuario confirma cuál es.
- Las búsquedas de productos usan `products/utils/product-search-correction.util.ts` cuando no hay resultados.

## 2026-12-29 — Tiempo límite por llamada

- `AiClientService` acepta `timeoutMs` por llamada; sin él se conserva el de siempre. Lo usa el formato de listas de precio, que puede traer cientos de productos y un archivo de ejemplo.

## 2026-12-29 — Agentes de IA por pantalla

Por qué: Contabilidad y Actualización de precios necesitan su propio agente, con sus funciones y permisos.

- `services/agent-loop.service.ts` tiene el ciclo de preguntas y herramientas. Lo comparten el asistente central y los agentes de pantalla; `AiModule` lo exporta.
- Un agente nuevo define sus herramientas (`AgentTool`: nombre, descripción, permisos y `run`), su texto de instrucciones y dos rutas: `POST …/agent/turn` y `POST …/agent/confirm`.
- La IA solo ve las herramientas que el usuario puede usar. No necesita ser administrador, a diferencia del asistente central.
- Ninguna herramienta guarda. Un cambio regresa como tarjeta (`AgentConfirmCard`); al confirmarla, el servidor valida otra vez los datos, el permiso y el estado.
- Los errores propios (400, 403, 404) llegan a la IA para que corrija; los internos no se muestran.
- Las instrucciones y herramientas se guardan en caché de la IA para gastar menos. En la última vuelta ya no consulta: contesta con lo que tiene.
- Requiere el submódulo `ai_assistant` y la IA configurada en la empresa.

## 2026-12-23 — Hora de entrega en órdenes

`turn` devuelve `delivery_time` (`HH:mm` o `null`) y acepta cantidad 0 cuando el pedido no la trae.

## 2026-12-17 — WhatsApp desde el asistente

- Herramienta `prepare_whatsapp` (permiso `whatsapp:Create`): busca clientes (nombre, razón social, RFC o teléfono) y regresa la tarjeta `send_whatsapp` con sus teléfonos, el texto sugerido y qué adjunto mandar.
- `POST /tenant/ai/assistant/whatsapp` (multipart: `phone`, `customer_id?`, `save_phone?`, `message?`, `file?` imagen o PDF): solo administradores con el submódulo activo; con `save_phone="true"` guarda el número en el cliente (requiere `customers:Update`) y encola el envío con la sesión de WhatsApp de la empresa.

## 2026-12-17 — Herramienta prepare_product_photo

- Nueva herramienta del asistente (permiso `Product:Update`): recibe búsquedas (nombre o SKU) y regresa una tarjeta `assign_product_photo` con hasta 8 productos activos por búsqueda, con URL firmada de su foto actual y `suggested` si el SKU/nombre coincide exacto o es el único resultado.
- No sube nada: la pantalla sube la foto con el endpoint de siempre cuando el usuario confirma. `S3Service` se agregó a `AiModule`.

## 2026-12-17 — Asistente IA: solo administradores

- `assistant/turn` responde 403 si el usuario no tiene rol Admin o un rol con `is_admin = 1` (revisado en la base). El menú y la página también se ocultan a quien no es administrador.

## 2026-12-17 — Asistente IA central

- `POST tenant/ai/assistant/turn` (multipart: `message`, `history` JSON `[{role,text}]`, hasta 4 `files` foto/PDF). Respuesta `{ reply, actions[], tools_used[] }`.
- Solo con el submódulo `ai_assistant` (hijo de Configuración; migración `1799240000000`): prendido para Maderería Zona Norte y Vexia. Usa la llave de IA de la organización.
- Ciclo con herramientas (`CentralAssistantService`, máx. 8 vueltas). Herramientas en `AssistantToolsService`; cada una tiene permiso RBAC y se revisa al listarla y al ejecutarla. Toda consulta va con el `tenant_id` del JWT, nunca de la IA. Fechas en hora de Tijuana.
  - `sales_summary`, `find_sales_orders`, `get_sales_order` (sales_orders:Read) · `find_customers` (customers:Read) · `find_products` (Product:Read) · `list_drivers`, `prepare_driver` (Shipping:Read) · `start_sales_order` (sales_orders:Create).
- Las altas no se guardan desde la IA: `prepare_driver` valida y dice qué falta; si está completo regresa la acción `create_driver` y la pantalla la guarda con `POST tenant/shippings/drivers` (contraseña la pone el usuario). `start_sales_order` regresa `navigate` a Crear orden con IA.
- Para sumar una función: agregar la herramienta (definición + permiso + método) en `AssistantToolsService`.

## 2026-12-16 — Asistente de órdenes: stock y fecha de entrega

- Productos del asistente (renglón, opciones y `GET sales-order/products`) traen `stock` y `stock_uom`: suma de `available_quantity` de los lotes; con `billing_branch_id` solo en los almacenes de esa sucursal.
- `turn` acepta `billing_branch_id` y responde `delivery_date` (AAAA-MM-DD o null) cuando el pedido dice para cuándo; la IA recibe la fecha de hoy (Tijuana).

## 2026-12-16 — Asistente de órdenes: PDF, Excel y cliente por nombre

- `sales-order/turn` acepta además de fotos: **PDF** (bloque `document`, máx. 10 MB) y **Excel/CSV** (`xlsx`, `xls`, `xlsm`, `csv`, `ods`; máx. 5 MB; se convierte a CSV por hoja, hasta 60 000 caracteres). Máx. 6 archivos.
- Cliente: `{ id, name, detail }`: `name` es el nombre del cliente (nombre y apellido) y `detail` la empresa/razón social. Al buscar pesa más el nombre, también pegado («ALMAVERDE» = «alma verde»).
- `AiClientService.structured()` acepta bloques `document` (PDF).

## 2026-12-16 — Crear orden de venta con IA (chat)

**Qué cambió:** nueva función `sales_order_assistant`. Un chat recibe texto e imágenes (orden de compra del cliente) y devuelve el borrador con cada renglón buscado en el catálogo.
**Por qué:** cada cliente manda su pedido en otro formato; capturarlo a mano es lento y la IA sola puede confundir productos parecidos.

### Endpoints (`tenant/ai`, permiso `sales_orders:Create`)
- `POST sales-order/turn` (multipart): `message`, `files[]` (máx. 6 imágenes, 5 MB c/u), `history` (JSON `[{role,text}]`), `lines` (JSON del borrador con `product_id` ya elegido), `customer_id` opcional. Responde `{ reply, customer: {status, hint, selected, options}, lines: [{ref, quantity, unit, note, status: found|ambiguous|not_found, source, product, options}] }`.
- `GET sales-order/products?search=`: búsqueda manual (top 20 por parecido).
- `POST sales-order/learn` `{ customer_id, items: [{ref, product_id}] }`: recuerda el producto de cada referencia del cliente.

### Cómo decide
1. La IA (salida estructurada) lee mensaje + capturas y devuelve el pedido completo (`ref` tal como lo escribe el cliente, cantidad, unidad) y el cliente si se menciona.
2. Por renglón: primero lo elegido por el usuario, luego lo aprendido de ese cliente (`ai_order_aliases`; si no, lo general de la empresa), luego búsqueda en `products` (activos) por SKU exacto y palabras, con puntaje sin acentos ni unidades (`utils/order-match.util.ts`).
3. Si un candidato gana claro → `found`. Si no hay ninguno → `not_found`. Si hay empate, una segunda llamada corta a la IA desempata; si sigue la duda queda `ambiguous` con opciones (la sugerida primero).
4. El cliente se busca igual en `customers` (nombre, apellido, empresa, razón social).

### Tabla `ai_order_aliases` (migración `1799210000000-ai-order-aliases`)
`tenant_id`, `customer_id` ('' = general), `ref_key` (normalizado), `ref_text`, `product_id`, `uses`. Única por (tenant, cliente, ref_key).

### Cambio interno
`AiClientService.structured()` (texto + varias imágenes + `system`); `extractFromImage` ahora la usa.

## 2026-12-15 — Configuración de IA y lectura de licencia del chofer

**Qué cambió:** cada organización configura su propio proveedor de IA (por ahora Claude de Anthropic), su llave y el modelo. Primera función: leer la foto de la licencia en Logística › Agregar chofer.
**Por qué:** cada empresa paga su consumo de IA con su cuenta; las funciones con IA se irán sumando sobre esta misma configuración.

### Endpoints (`tenant/ai`)
| Método | Ruta | Permiso | Qué hace |
|---|---|---|---|
| GET | `settings` | `settings:ViewMenu` | Proveedor, modelo, activa, `key_hint` (últimos 4), proveedores y funciones disponibles |
| PUT | `settings` | `settings:ViewMenu` | Guarda `{ provider, api_key?, model?, is_enabled? }`; `api_key` vacío conserva la guardada |
| DELETE | `settings` | `settings:ViewMenu` | Quita la IA de la organización |
| POST | `settings/test` | `settings:ViewMenu` | Valida llave y modelo (`models.retrieve`, sin gastar tokens) |
| POST | `driver-license/read` | `Shipping:Read` | Multipart `file` (JPG/PNG/WEBP, ≤5 MB) → datos de la licencia; la imagen no se guarda |

### Almacenamiento
- Tabla `third_party_configs` (ya existía): una fila por organización con `metadata.category = 'ai'`, `metadata.model`, `metadata.key_hint`.
- La llave se cifra con aes-256-gcm usando `ENCRYPTION_KEY` (`AiSecretCipherService`). Si falta la variable, falla solo la IA, no el arranque.

### Proveedores
- Definidos en `ai.constants.ts` (`AI_PROVIDERS`): campos que pide, modelos y modelo por defecto (`claude-opus-5-5`).
- Llamadas en `AiClientService` (SDK `@anthropic-ai/sdk`, cargado al usarse). Opus/Sonnet 5.5 llevan respaldo del servidor (`fallbacks: "default"`).
- Para sumar un proveedor: agregarlo a `AI_PROVIDERS` y su rama en `AiClientService`.

### Lectura de licencia
- `DriverLicenseReaderService` → `extractFromImage` con structured outputs (`DRIVER_LICENSE_SCHEMA`).
- `normalizeDriverLicense` limpia nombres, número, fecha de vencimiento (`is_expired`), CURP/RFC; si no hay RFC pero sí CURP, `rfc_prefix` = primeras 10 del CURP.
- Errores del proveedor (llave inválida, sin saldo, límite) se traducen a mensajes en español.
