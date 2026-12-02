# UI — Lead del contrato

## Historial

- 2026-12-01: El contrato ya no pide un origen aparte. Se busca el lead y se elige de la lista. El origen que se muestra es el grupo o la fuente de ese lead. Si el lead no tiene cliente, se relaciona el cliente del contrato. Si ya tiene, no se cambia.

## Alta y edición

El campo es una búsqueda. Al enfocar carga la lista; al escribir filtra por nombre, correo o teléfono. Cada renglón muestra el origen.

Al guardar con `lead_id`:

- sin cliente en el lead: se guarda `customer_id` del contrato en el lead;
- con cliente en el lead: el lead se queda igual y el contrato solo indica de dónde salió.
