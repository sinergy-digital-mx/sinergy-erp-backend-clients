interface NamedLine {
  custom_description?: string | null;
  product?: { name?: string | null; invoice_description?: string | null } | null;
}

export function lineConceptName(line: NamedLine, fallback = 'Producto'): string {
  const custom = line.custom_description?.trim();
  if (custom) return custom;
  // Descripción para factura del producto (PRD-02); si no hay, su nombre.
  return line.product?.invoice_description?.trim() || line.product?.name?.trim() || fallback;
}
