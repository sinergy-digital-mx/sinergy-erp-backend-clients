# API — Correos masivos

Campañas de correo con la cuenta de Resend que cada organización ya tiene configurada. Base: `/api/tenant/bulk-emails`. Módulo `bulk_emails`; permisos `bulk_emails:ViewMenu | Read | Create | Send | Configure`. Vistas: `src/app/features/marketing/docs/UI_BULK_EMAILS.md` del frontend.

## 2026-12-31 — Diseño con IA

Por qué: que la persona describa el correo y el sistema lo arme.

- **`POST /design/turn`** (Create): recibe el mensaje, la conversación y el diseño actual; responde `reply` y, si hubo cambios, `design`, asunto y nombre. No guarda: lo hace el editor con `PUT /campaigns/:id`.
- **Llave:** usa la de IA de la organización. `GET /settings` dice en `ai` si existe. No pide el submódulo `ai_assistant`.
- **La IA no escribe HTML:** regresa bloques (`campaign-design.types.ts`); `normalizeDesign` los limpia y `renderDesignRows` los convierte en HTML para correo. Solo acepta imágenes de la organización y ligas seguras.
- **`content.mode`** agrega `design`. Es JSON: no hay migración. `simple` y `html` siguen funcionando.
- **`gap`** en `POST /preview` dice qué falta (por ejemplo, la liga de un botón); con eso pendiente no se puede enviar.

## 2026-12-31 — Módulo nuevo

Por qué: mandar un mismo correo a clientes, prospectos o una lista, sin salir del sistema. Migración `1799680000000-bulk-emails`: nace apagado para todas las organizaciones y encendido solo para la que lo pidió, con los cinco permisos en su rol Admin.

| Método | Ruta | Permiso |
| --- | --- | --- |
| GET / PUT | `/settings` | Read / Configure |
| POST / DELETE | `/settings/tracking` (`secret` si se da de alta a mano) | Configure |
| POST | `/images` (JPG, PNG o GIF, 2 MB) | Create |
| GET | `/audience` · POST `/audience/count` | Read |
| POST | `/preview` | Read |
| GET / POST / DELETE | `/suppressions`, `/suppressions/:id` | Read / Send / Send |
| GET / POST / PUT / DELETE | `/campaigns`, `/campaigns/:id` | Read / Create |
| GET | `/campaigns/:id/recipients?status=` | Read |
| POST | `/campaigns/:id/duplicate` | Create |
| POST | `/campaigns/:id/test`, `launch`, `pause`, `resume`, `cancel` | Send |

Públicas, en `/api/public/bulk-emails`: `baja/:id`, `images/:id` y `events/:organizationId` (avisos de Resend, con firma verificada).

- **Lista congelada:** `launch` guarda a quién va en ese momento. Pide `expected` (el número que vio la persona) y `consent`; si la lista cambió responde 409 con el conteo nuevo.
- **Quién queda fuera:** sin correo, mal escrito, repetido y todo lo que esté en la lista de bajas. La lista se revisa otra vez antes de cada lote.
- **Envío:** un proceso cada 10 segundos (solo en producción) manda lotes de 100. Cada lote lleva una llave fija: si se cae a la mitad, Resend no lo duplica.
- **Tope por día:** 500 al empezar, por organización. Lo que falta sigue solo cuando se libera espacio.
- **Freno automático:** se detiene con 4% de correos que no existen (desde 50 enviados) o con quejas, porque Resend suspende la cuenta, y por ella salen también recibos y facturas.
- **Pie obligatorio:** nombre y dirección de la empresa y liga de baja, también con HTML propio. Sin dirección no se puede enviar.
- **Tablas:** `email_campaigns`, `email_campaign_recipients`, `email_suppressions`, `email_campaign_settings`, `email_campaign_images`.
- **Variable opcional:** `PUBLIC_API_BASE_URL`, la dirección pública de la API.
