# WhatsApp por organización

## 2026-12-02 — Módulo habilitado para Divino

- Datos: se agregó la fila en `tenant_modules` (módulo `whatsapp`) para Divino y se subió `permissions_version` de sus 18 usuarios, igual que hace `ModuleService.enableModuleForTenant`. Su rol Admin ya tenía los 5 permisos `whatsapp` (ViewMenu, Read, Create, Update, Delete); solo faltaba el módulo.
- Antes: `GET /tenant/whatsapp/session` respondía 403 y la sección no aparecía en Configuración. Ahora carga ("Sin conectar", con "Generar nuevo QR").
- Organizaciones con el módulo: Vexia y Divino.
