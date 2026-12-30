interface OrderedPriceList {
  created_at?: Date | string | null;
  list_number?: number | null;
}

/**
 * Orden de las listas al vender: la más antigua primero. Si se crearon en el mismo segundo (carga de
 * Excel) va la de número menor; sin este desempate, cada producto tomaba una lista distinta.
 */
export function comparePriceLists(a?: OrderedPriceList | null, b?: OrderedPriceList | null): number {
  const time = (list?: OrderedPriceList | null) => (list?.created_at ? new Date(list.created_at).getTime() : 0);
  const number = (list?: OrderedPriceList | null) => Number(list?.list_number ?? Number.MAX_SAFE_INTEGER);
  return time(a) - time(b) || number(a) - number(b);
}
