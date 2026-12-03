# QZ Tray — firma de impresión

El POS imprime tickets con QZ Tray. Sin firma, cada impresión es "anonymous request" y QZ pide permiso siempre (solo deja recordar Block). Con la firma de Pólux, la primera vez en cada computadora se marca **Remember this decision** + **Allow** y ya no vuelve a preguntar.

## 2026-12-03 — Alta de la firma

- `GET /api/tenant/qz/digital-certificate` → certificado público (texto PEM).
- `GET /api/tenant/qz/sign?request=…` → firma RSA-SHA512 en base64.
- Solo piden sesión iniciada (`JwtAuthGuard`). Código: `src/api/qz/` (`QzService` firma con `crypto`).
- Variables del servidor (`.env`, base64 de una línea): `QZ_CERTIFICATE_B64`, `QZ_PRIVATE_KEY_B64`. La llave privada nunca va en el repositorio.
- El certificado es propio (autofirmado, vence en 2036). Se generó en la computadora del administrador, en `Documentos\Polux-QZ\` (`digital-certificate.txt`, `private-key.pem` y `variables-servidor.env` con las dos líneas listas para pegar).
- Si el servidor no tiene las variables, los endpoints responden 503 y el POS sigue imprimiendo sin firma (QZ pide permiso como antes).

### Configurar el servidor (una vez)

1. Abrir `Documentos\Polux-QZ\variables-servidor.env` y copiar sus dos líneas.
2. Pegarlas en el `.env` del backend en el servidor.
3. Reiniciar el backend (lo hace el deploy).
