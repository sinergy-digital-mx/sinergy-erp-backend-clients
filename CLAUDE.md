# Reglas del proyecto (backend · sinergy-erp-backend-clients)

## Mensajes del API
- Nunca usar la palabra "tenant" en mensajes que ve el cliente (errores, validaciones, respuestas). Usar "organización", "empresa" o "razón social" según el caso.

## Documentación
- Nunca en la raíz del repo ni suelta en la carpeta del módulo/entidad.
- Siempre en `docs/` dentro del módulo o entidad:
  - `src/api/<modulo>/docs/`
  - `src/entities/<entidad>/docs/`
- Antes de crear o modificar documentación, revisar `.kiro/specs/MODULE_STANDARD.md` y seguir ese estándar.
- Versionar con fecha cada cambio: sección `## AAAA-MM-DD — título`, la más reciente arriba.
- Cada solicitud se documenta con su fecha y un cambio sencillo (qué cambió y por qué, en pocas líneas).

## Respuestas
- Concisas, sin relleno ni resúmenes largos innecesarios.
- Priorizar hechos, rutas y cambios concretos.

## Código
- Variables, funciones, clases, interfaces, enums, DTOs, tablas y archivos en inglés.
- Comentarios y documentación en español.

## Fechas
- En UI las fechas van con el formato `Aug 3 26` (mes corto, día, año a 2 dígitos).

## Base de datos
- El `.env` apunta a `sinergy_erp_prod`: es el sistema en pruebas con clientes (aún no es producción formal). Pedir confirmación antes de escribir datos.
