# API · Asistente de accesos

## 2026-12-30 — Agente de IA para roles y permisos

Por qué: Dirección necesita preguntar y cambiar accesos con sus palabras, sin que el asistente abra una puerta a otras personas u otras empresas.

### Rutas (`tenant/access-assistant`)

| Ruta | Qué hace |
|---|---|
| `POST session` | Recibe la contraseña y abre la sesión. Regresa la llave y cuándo vence. |
| `POST session/close` | Cierra la sesión. |
| `POST turn` | Una vuelta de conversación. |
| `POST confirm` | Aplica un cambio preparado. Solo recibe `change_id`. |

### Quién puede

- Rol administrador (`is_admin`) en su propia empresa, usuario activo y submódulo `access_assistant` encendido. Se lee de la base en cada llamada, no del token.
- La empresa sale siempre del token. Si `X-Tenant-ID` trae otra, responde 403.
- El submódulo nace apagado. La migración lo enciende solo en Maderería; en las demás se enciende desde Admin.

### Sesión

- Vence a los 10 minutos sin uso, a los 20 en total o a las 80 vueltas. Terminada, responde 410 con el motivo.
- Una por persona: abrir otra cierra la anterior. En la base solo se guarda el hash de la llave.
- 5 contraseñas malas bloquean 15 minutos.

### Cambios

- La IA no guarda nada. Prepara un plan que se queda en `access_assistant_changes`; la tarjeta solo lleva su número, así que no se puede alterar desde el navegador.
- Al confirmar se revisan otra vez las reglas y que nadie haya movido esos accesos. Se aplica en una transacción, queda en `audit_logs` y sube `permissions_version` para que el cambio llegue sin volver a entrar.

### Lo que no puede hacer

- Cambiar el acceso de quien lo usa, ni el de otra persona de Dirección.
- Dar, editar, crear o eliminar un rol administrador o de sistema, ni usar el nombre «Admin» o parecidos: la sesión del ERP trata como administrador a cualquier rol llamado «Admin».
- Repartir permisos para administrar usuarios, contraseñas o roles.
- Eliminar un rol que también tienen personas de otra empresa.
- Ver o tocar personas y roles de otra empresa.

### Dónde

`services/access-session` (sesión), `access-data` (lectura), `access-change` (planes), `access-agent` (herramientas e instrucciones) y `utils/access-plan.util.ts` (reglas, con pruebas).
