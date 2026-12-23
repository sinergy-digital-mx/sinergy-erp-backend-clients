# Ticket POS de la orden de venta

Armado del ticket ESC/POS (`SalesOrderPosReceiptService`, `utils/escpos.util.ts`) y su PDF.

## 2026-12-23 — Renglones de 42 caracteres
- La impresora de Rosarito imprime 42 caracteres por renglón y los tickets se armaban a 48: los últimos 6 de cada monto bajaban al renglón siguiente. `ESCPOS_CHARS_PER_LINE` pasa a 42 para todos los tickets (venta, cortes y abonos).
- En impresoras de 48 solo queda un margen a la derecha. Los nombres largos se parten un poco antes.

## 2026-12-19 — PDF centrado, observaciones y «¡Gracias!»
- PDF: se arma desde el ESC/POS guardado con `extractStyledTextFromEscPos` (sigue ESC a / ESC E / ESC M / ESC ! / GS !) y respeta lo centrado: encabezado grande, dirección chica, pie y «Factura tu compra». Los separadores van como raya a todo el ancho.
- Observaciones: solo la nota del vendedor; se quitan «POS Ventas - …» y «Convertida desde COT-…».
- Pie por defecto: «¡GRACIAS POR SU PREFERENCIA!». `¡`/`¿` se mandan como bytes PC850 (0xAD/0xA8; el ticket usa ESC t 2).

## 2026-12-19 — Ticket POS: renglones de 48 columnas y PDF sin basura del QR
- `productLine`: si cantidad, precio o total no caben en su columna, la columna crece y el nombre cede espacio; ningún renglón pasa de 48 caracteres (antes se recortaba o la impresora lo partía).
- Autofactura: se quitó el link escrito; queda «Escanea el QR para facturar» y el QR.
- PDF del ticket: `extractPlainTextFromEscPos` salta los comandos del QR (GS ( k) y de imagen (GS v 0) que salían como «k1A2k1C…https://…»; `stripInvoiceUrlLines` quita el link de tickets viejos; renglones con importes van en columnas (Roboto no es monoespaciada) y el QR va tras «Escanea el QR».

