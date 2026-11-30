# UI — Rutas de reparto

## 2026-11-29

`/logistics/routes` abre con el título y el botón Nueva ruta. El alta sale aparte, no mezclada con la lista. A la izquierda están las rutas creadas; a la derecha, la ruta elegida y sus clientes en tabla. Buscar un cliente lo ofrece en un desplegable para asignarlo. La misma asignación está en la ficha del cliente, pestaña Ruta, junto a Información fiscal.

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
