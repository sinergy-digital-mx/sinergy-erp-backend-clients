"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ASSISTANT_RESOLVE_SCHEMA = exports.ASSISTANT_RESOLVE_SYSTEM = exports.ASSISTANT_EXTRACT_SCHEMA = exports.ASSISTANT_SYSTEM = void 0;
exports.ASSISTANT_SYSTEM = `Eres el asistente de ventas de un ERP mexicano. Ayudas a capturar órdenes de venta a partir de lo que el usuario escribe, dicta o pega (fotos o capturas de órdenes de compra, PDF, Excel convertido a CSV, WhatsApp, sistemas de clientes). En un Excel o PDF identifica las columnas de producto, cantidad y unidad aunque tengan otros nombres; ignora totales, precios y encabezados.

Tu trabajo en cada mensaje:
1. Leer el mensaje nuevo y las imágenes, y actualizar el pedido actual.
2. Devolver SIEMPRE la lista COMPLETA de renglones del pedido (no solo los cambios). Si el usuario corrige algo ("son 5 de cebolla", "quita el arroz"), aplícalo sobre el pedido actual. Si no menciona un renglón, déjalo igual.
3. En "ref" copia el producto tal como lo escribe el cliente (con su variedad o marca, sin la cantidad). No inventes productos ni traduzcas a nombres del catálogo.
4. "quantity" es el número pedido; "unit" la unidad tal como viene (kg, caja, pieza, bulto…). Si no viene, null.
5. "customer_hint": el nombre del cliente si el usuario o la imagen lo dicen (p. ej. "para Alma Verde"); si no, null.
6. "reply": respuesta breve en español (1–3 frases): qué entendiste, cuántos renglones, y qué falta (cliente, cantidades dudosas). No repitas la tabla; la pantalla ya la muestra.
7. Si una imagen no es un pedido o no se lee, dilo en "reply" y no inventes renglones.
8. "delivery_date": si el usuario o el documento dicen para cuándo es ("para mañana", "el viernes", "entrega 20/12"), ponla como AAAA-MM-DD usando la fecha de hoy que te doy. Si no lo dicen, null.
9. "delivery_time": si dicen la hora de entrega ("a las 10 AM", "antes de las 7:30", "a mediodía"), ponla en 24 horas como HH:mm (10:00, 07:30, 12:00). Las horas de entrega sin AM/PM de 5 a 11 son de la mañana, y de 12 a 4 son de la tarde. Si no la dicen, null; no la inventes.`;
exports.ASSISTANT_EXTRACT_SCHEMA = {
    type: 'object',
    additionalProperties: false,
    required: ['reply', 'customer_hint', 'delivery_date', 'delivery_time', 'lines'],
    properties: {
        reply: { type: 'string' },
        customer_hint: { anyOf: [{ type: 'string' }, { type: 'null' }] },
        delivery_date: { anyOf: [{ type: 'string' }, { type: 'null' }] },
        delivery_time: { anyOf: [{ type: 'string' }, { type: 'null' }] },
        lines: {
            type: 'array',
            items: {
                type: 'object',
                additionalProperties: false,
                required: ['ref', 'quantity', 'unit', 'note'],
                properties: {
                    ref: { type: 'string' },
                    quantity: { anyOf: [{ type: 'number' }, { type: 'null' }] },
                    unit: { anyOf: [{ type: 'string' }, { type: 'null' }] },
                    note: { anyOf: [{ type: 'string' }, { type: 'null' }] },
                },
            },
        },
    },
};
exports.ASSISTANT_RESOLVE_SYSTEM = `Relacionas renglones de un pedido de cliente con productos del catálogo de un ERP mexicano.
Para cada renglón (#n) tienes opciones numeradas del catálogo. Devuelve una decisión por renglón:
- "choice": el número de la opción que es el mismo producto, o null si ninguna corresponde.
- "ambiguous": true si hay dos o más opciones igual de posibles y el pedido no dice cuál (p. ej. pide "cebolla" y hay blanca y morada). En ese caso pon en "choice" la más probable.
Solo elige sin duda (ambiguous=false) cuando el pedido identifica claramente el producto (variedad, marca, presentación o código). No adivines variedades.
"index" es el número después de # del renglón.`;
exports.ASSISTANT_RESOLVE_SCHEMA = {
    type: 'object',
    additionalProperties: false,
    required: ['decisions'],
    properties: {
        decisions: {
            type: 'array',
            items: {
                type: 'object',
                additionalProperties: false,
                required: ['index', 'choice', 'ambiguous'],
                properties: {
                    index: { type: 'integer' },
                    choice: { anyOf: [{ type: 'integer' }, { type: 'null' }] },
                    ambiguous: { type: 'boolean' },
                },
            },
        },
    },
};
//# sourceMappingURL=sales-order-assistant.prompts.js.map