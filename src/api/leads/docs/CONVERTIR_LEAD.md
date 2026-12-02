# Convertir lead a cliente

## 2026-12-01 — Convertir a cliente nuevo o existente

`POST /leads/:id/convert` liga el lead con un cliente.

- `mode: "new"` crea el cliente con nombre, apellido, correo, teléfono, empresa y sitio del lead, y copia las direcciones completas.
- `mode: "existing"` pide `customer_id` y solo guarda el vínculo. No modifica al cliente.
- Si el lead ya tiene `customer_id`, responde 400.
- El detalle del lead incluye `customer_id` para mostrar el acceso al cliente.
