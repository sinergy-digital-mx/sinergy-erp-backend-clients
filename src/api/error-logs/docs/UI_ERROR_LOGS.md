# Errores del sistema (por organización)

Errores 500 del servidor guardados por organización para revisarlos desde Configuración.

## 2026-12-19 — Vista en Synergy ERP Admin
- El Admin (menú «Errores») lee `tenant_error_logs` directo de la base: todas las organizaciones, filtro por organización y texto, resumen hoy/7 días y detalle con stack. Solo lectura; si la tabla no existe regresa vacío.

## 2026-12-19 — Creación
- Tabla `tenant_error_logs` (migración `1799300000000-tenant-error-logs`): organización, usuario, método, ruta, código, nombre y mensaje del error y stack (máx. 6000). Se guardan 90 días (limpieza ocasional al insertar).
- `ErrorLogInterceptor` (global, `APP_INTERCEPTOR`): guarda cada error 500 con `req.user.tenant_id`. No guarda 4xx ni el cuerpo/query de la petición. Los errores en guards no pasan por aquí.
- `GET /api/tenant/error-logs?page&limit&search&from&to&route` y `GET /api/tenant/error-logs/stats`: siempre con la organización del token. Acceso: Admin, rol marcado administrador, `error_logs:Read`, `settings:Update` o `roles:Update`.
- Módulo `error_logs` («Errores del sistema», categoría settings) prendido para todas las organizaciones.

