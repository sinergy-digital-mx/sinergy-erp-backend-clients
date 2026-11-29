# UI — Rutas de reparto

## 2026-11-29

`/logistics/routes` lista las rutas por nombre y código, y a la derecha asigna o quita la ruta habitual del cliente. La misma asignación está en la ficha del cliente, pestaña Ruta, junto a Información fiscal.

```
GET /tenant/logistics-routes
GET /tenant/logistics-routes/assignable-customers?search=
GET /tenant/logistics-routes/:id/customers
PUT /tenant/customers/:id/default-route
{ "route_id": null }
```

`GET /tenant/sales-orders/creation-settings` incluye `routes_enabled` y `routes` cuando el catálogo está prendido. En Verdulería queda prendido.

## 2026-11-13

Catálogo por organización: nombre, código, descripción y activo. Nace apagado. Se enciende en Configuración → Órdenes de venta.

```json
{ "name": "Ruta Otay", "code": "OTAY", "description": "Zona norte", "is_active": true }
```

`GET /tenant/logistics-routes` devuelve vacío si las rutas están apagadas. El alta de la orden no pide ruta en ese caso.
