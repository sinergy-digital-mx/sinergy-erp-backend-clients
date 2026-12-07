# API — Leads desde sitios públicos

## 2026-12-07 — Formulario de contacto del sitio de Vexia

Endpoint sin sesión para que el formulario de contacto de un sitio público cree leads en la empresa dueña del sitio. Primer formulario: `vexia-site` → empresa Vexia (`VEXIA_TENANT_ID`), origen "Sitio web Vexia".

### `POST /api/public/leads` → `202 { ok: true }`

| Campo | Tipo | Requerido | Notas |
|-------|------|-----------|-------|
| `form_key` | string | sí | `vexia-site`. Identifica el formulario; no es secreta. |
| `name` | string | sí | 2–120. Se separa en `name` / `lastname`. |
| `email` | string | sí | Correo válido. |
| `phone` | string | no | Se guarda como `+52 6641234567`. |
| `company` | string | no | → `company_name`. |
| `interest` | string | no | Qué necesita (apps, pollux…). |
| `message` | string | sí | 5–3000. |
| `website` | string | no | Campo trampa: el sitio lo deja vacío y oculto. |
| `started_at` | number | sí | Epoch en ms de cuando se abrió el formulario. |
| `captcha_token` | string | si hay Turnstile | Token de Cloudflare Turnstile. |
| `page` | string | no | Ruta desde la que se envió. |

Errores: `403` origen no permitido o captcha inválido, `404` formulario no existe, `429` demasiados envíos, `400` validación.

### Cómo se protege (el navegador no puede guardar secretos)

1. **La empresa la decide el servidor** (`public-leads.config.ts`). Quien envía solo manda `form_key`; no puede escoger a qué empresa entra.
2. **Solo desde los dominios del sitio**: el header `Origin` debe estar en `PUBLIC_LEADS_VEXIA_ORIGINS`. Esos dominios también entran a la lista de CORS.
3. **Límites**: 5 envíos por IP cada 10 min, 20 por IP al día y 3 por correo al día.
4. **Bots**: campo trampa lleno, formulario enviado en menos de 3 s o abierto hace más de 24 h, más de 2 ligas en el mensaje o ligas en el nombre → se responde `202` sin guardar (para no dar pistas).
5. **Captcha (recomendado)**: si existe `PUBLIC_LEADS_VEXIA_TURNSTILE_SECRET`, se exige y se valida `captcha_token` con Cloudflare.
6. Validación estricta de longitudes y formato (DTO).

### Qué se guarda

- Si el correo ya escribió en los últimos 30 días, se agrega al mismo lead; si no, se crea un lead con estado `new` y origen "Sitio web Vexia".
- El mensaje queda como actividad tipo **nota** ("Mensaje desde el sitio web") con interés, empresa, teléfono y página.

### Variables de entorno

```env
PUBLIC_LEADS_VEXIA_ORIGINS=https://vexia.com.mx,https://www.vexia.com.mx
# Opcional, recomendado:
PUBLIC_LEADS_VEXIA_TURNSTILE_SECRET=0x4AAAA...
```

Sin `PUBLIC_LEADS_VEXIA_ORIGINS` el endpoint rechaza todo (`403`).

### Agregar otro sitio

Agregar una entrada en `PUBLIC_LEAD_FORMS` con su `key`, `tenantId`, `source` y sus variables de entorno.
