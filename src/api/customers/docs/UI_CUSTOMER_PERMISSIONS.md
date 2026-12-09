# Permisos de la ficha del cliente

## 2026-12-08 — Consumo estimado

Nuevo permiso `customers:ConsumptionReport` para la sección «Consumo estimado» (`GET /api/tenant/customers/:id/consumption`). La migración `1798840000041` lo crea y lo asigna a todos los roles de Verdulería que ya tienen `customers:Read`. Ver `UI_CUSTOMER_CONSUMPTION.md`.

## 2026-12-02 — Documentos de clientes para Admin de Divino

`GET /api/tenant/customers/:id/documents` respondía 403 en Divino: su rol Admin no tenía ningún permiso `CustomerDocument`, aunque el módulo `customer_documents` estaba activo (las otras organizaciones sí los tenían). Al Admin solo se le permiten acciones de entidades donde su rol ya tiene al menos un permiso.

- Datos: se asignaron al rol Admin de Divino los 6 permisos `CustomerDocument` (Create, Read, Update, Delete, Approve, Reject) y se subió `permissions_version` de sus 5 usuarios.
- Frontend: la sección Documentos ahora pide `CustomerDocument:Read` en vez de `customers:Read`.

## 2026-12-01 — Crédito, ruta, ventas y contratos

Cada bloque tiene su propio permiso. Divino no tiene crédito, ruta ni el resumen de órdenes. Donde el módulo de contratos está activo, la ficha muestra el resumen de contratos.

| Permiso | Qué abre |
| --- | --- |
| `customer_credit:Read` | Pestaña Crédito |
| `customer_credit:Update` | Guardar el crédito |
| `customer_route:Read` | Pestaña Ruta |
| `customer_route:Update` | Guardar la ruta |
| `customer_sales:Read` | Órdenes y compras de los últimos 12 meses |
| `customer_contracts:Read` | Resumen de contratos del cliente |
