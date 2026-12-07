# Login y organizaciones

## 2026-12-07 — Correo único y selección de organización

Antes el login buscaba al usuario solo por correo, en todas las organizaciones, y si el correo se repetía tomaba cualquiera. Ahora:

- **El correo es único en todo el sistema.** Índice `uq_users_email`, migración `1798600000000-unique-user-email`. Se guarda sin espacios y en minúsculas (`normalizeLoginEmail`); si viene vacío queda `NULL`. `UsersService.create/update` responde 409 si el correo ya existe. En Divino, tres empleados que usaban el correo de Tanya Castro quedaron sin correo.
- **Una persona, varias organizaciones.** Las organizaciones de un usuario son la suya más las de sus roles en `rbac_user_roles` (solo organizaciones activas).
  - `POST /auth/login` con varias organizaciones y sin `organization_id` responde `{ requires_organization: true, organizations: [{ id, name }] }`.
  - El cliente repite el login con `organization_id`; si no tiene acceso, responde 401 "No tienes acceso a esa organización".
- La sesión (`user.organizations`) trae la lista de organizaciones. `POST /auth/switch-organization { organization_id }` cambia de organización sin volver a iniciar sesión, y `refresh` acepta cualquiera de sus organizaciones.
