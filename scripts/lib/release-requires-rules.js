/**
 * Reglas para etiquetar cambios del changelog que son de una función que no todas las
 * organizaciones tienen (submódulo o módulo propio). Se aplican a entradas sin `requires`.
 * El texto manda: si el mensaje habla de la función, solo la ven quienes la tienen activa.
 */
const RULES = [
  [/sobre pedido/i, ['special_orders']],
  [/\btama[ñn]os\b/i, ['product_sizes']],
  [/\bfletes?\b/i, ['product_freight']],
  [/anticipo/i, ['advance_payments']],
  [/venta directa/i, ['pos_direct_sale']],
  [/vender sin inventario/i, ['pos_no_inventory']],
  [/iva 0\s?%/i, ['pos_zero_iva']],
  [/botones de categor[ií]a|fila de categor[ií]as|categor[ií]as (?:del pos|por sucursal|de la sucursal)/i, ['pos_category_chips']],
  [/listas? (?:de precios? )?por sucursal|precio otay|sucursal otay|\botay\b/i, ['price_lists_by_branch']],
  [/listas? (?:de precios? )?por raz[oó]n social/i, ['price_lists_by_fiscal']],
  [/mesa de control|fr[ií]o\/seco|verificador|verificar tarima|\btarimas?\b/i, ['warehouse_control']],
  [/planificador/i, ['planner']],
  [/\bmermas?\b/i, ['waste']],
  [/actualizaci[oó]n de precio|actualizador de precios/i, ['price_updates']],
  [/costo real/i, ['purchase_order_real_cost']],
  [/rastreo gps|3d tracking/i, ['gps_tracking']],
  [/carta porte|\bviajes?\b|\bflota\b|retorno de unidad|portal del chofer|mis entregas/i, ['shippings', 'trucks']],
  [/\brutas?\b del cliente|ruta del cliente/i, ['customer_route']],
  [/\bmetas?\b de venta/i, ['goals']],
  [/importar inventario|importaci[oó]n de inventario/i, ['madereria_inventory_import']],
];

/** Cambios generales que solo mencionan de paso una función: los ven todos. */
const GENERAL = [
  /r[ée]gimen fiscal/i,
  /cada pesta[ñn]a ordenada/i,
  /ambiente de timbrado/i,
  /^descargas en pdf/i,
  /^caja del d[ií]a/i,
  /ya no flota/i,
  /^subm[oó]dulos:/i,
  /^el men[uú] avisa/i,
  /clave sat/i,
  /lista del cliente no tiene precio/i,
];

function inferRequires(message) {
  const text = String(message || '');
  if (GENERAL.some((pattern) => pattern.test(text))) return [];
  const codes = new Set();
  for (const [pattern, list] of RULES) {
    if (pattern.test(text)) list.forEach((code) => codes.add(code));
  }
  return [...codes];
}

module.exports = { inferRequires, RULES };
