import { extractSatCsfTextItems } from '../../api/customers/utils/sat-csf-pdf.util';

/** Renglones de un PDF, de arriba a abajo. Vacío si es una foto, un escaneo o no abre. */
export async function pdfLines(buffer: Buffer): Promise<string[]> {
  let items: Awaited<ReturnType<typeof extractSatCsfTextItems>>;
  try {
    items = await extractSatCsfTextItems(buffer);
  } catch {
    return [];
  }
  const rows: Array<{ page: number; y: number; cells: Array<{ x: number; str: string }> }> = [];
  for (const item of items) {
    const row = rows.find((candidate) => candidate.page === item.page && Math.abs(candidate.y - item.y) < 2.5);
    if (row) row.cells.push(item);
    else rows.push({ page: item.page, y: item.y, cells: [item] });
  }
  return rows
    .sort((a, b) => a.page - b.page || b.y - a.y)
    .map((row) =>
      row.cells
        .sort((a, b) => a.x - b.x)
        .map((cell) => cell.str)
        .join(' '),
    );
}
