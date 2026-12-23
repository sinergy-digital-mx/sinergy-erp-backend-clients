# WhatsApp por organización

## 2026-12-23 — Módulo habilitado para Maderería y Verdulería

- Datos: fila en `tenant_modules` (módulo `whatsapp`) para ambas y `permissions_version` + 1 a sus usuarios con rol (61 y 14).
- Los permisos `whatsapp` los tienen solo los roles Direccion (Maderería) y Admin (Verdulería). Falta que cada una escanee su QR.
- Organizaciones con el módulo: Vexia, Divino, Inmobiliaria Demo, Maderería y Verdulería.

## 2026-12-02 — Módulo habilitado para Divino

- Datos: se agregó la fila en `tenant_modules` (módulo `whatsapp`) para Divino y se subió `permissions_version` de sus 18 usuarios, igual que hace `ModuleService.enableModuleForTenant`. Su rol Admin ya tenía los 5 permisos `whatsapp` (ViewMenu, Read, Create, Update, Delete); solo faltaba el módulo.
- Antes: `GET /tenant/whatsapp/session` respondía 403 y la sección no aparecía en Configuración. Ahora carga ("Sin conectar", con "Generar nuevo QR").
- Organizaciones con el módulo: Vexia y Divino.
