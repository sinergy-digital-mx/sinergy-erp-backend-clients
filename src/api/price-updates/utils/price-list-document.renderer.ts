import * as ExcelJS from 'exceljs';
import { DocumentCell, PriceListDocument, pairRows } from './price-list-layout.util';

const LINE = '#CBD5E1';
const INK = '#0F172A';
const MUTED = '#64748B';
const SOFT = '#F8FAFC';

type Column = PriceListDocument['columns'][number];

/** Definición de pdfmake de una lista con formato propio. */
export function documentToPdf(doc: PriceListDocument, logo: string | null, footer: string): Record<string, unknown> {
  const { style, columns } = doc;
  const double = doc.tables_per_row === 2;
  const available = doc.orientation === 'landscape' ? 720 : 540;
  // Margen interior de cada celda (4 + 4) y, con dos bloques, la columna que los separa.
  const count = columns.length * (double ? 2 : 1) + (double ? 1 : 0);
  const room = available - count * 8 - (double ? 6 : 0);
  const { size, widths: block } = fitColumns(doc, double ? room / 2 : room);
  const widths = double ? [...block, 6, ...block] : block;

  // Una celda nueva por bloque: pdfmake no dibuja dos veces el mismo objeto.
  const head = () =>
    columns.map((item) => ({
      text: item.title,
      bold: true,
      alignment: item.align,
      color: style.header_text,
      fillColor: style.header_fill,
    }));
  const gap = () => ({ text: '', border: [false, false, false, false] });
  const cells = (row: DocumentCell[] | null, fill: string | null) =>
    columns.map((item, index) =>
      row
        ? { text: row[index].text, alignment: item.align, bold: item.bold, fillColor: fill }
        : { text: '', border: [false, false, false, false] },
    );

  const body: unknown[][] = [double ? [...head(), gap(), ...head()] : head()];
  for (const group of doc.groups) {
    if (group.title) {
      body.push([
        { text: group.title, colSpan: widths.length, bold: true, color: style.group_text, fillColor: style.group_fill },
        ...Array(widths.length - 1).fill({}),
      ]);
    }
    const fill = (index: number) => (style.zebra && index % 2 === 1 ? SOFT : null);
    if (double) {
      pairRows(group.rows).forEach(([left, right], index) =>
        body.push([...cells(left, fill(index)), gap(), ...cells(right, fill(index))]),
      );
    } else {
      group.rows.forEach((row, index) => body.push(cells(row, fill(index))));
    }
  }
  if (!doc.product_count) {
    body.push([
      { text: 'Esta lista no tiene productos activos con precio.', colSpan: widths.length, color: MUTED },
      ...Array(widths.length - 1).fill({}),
    ]);
  }

  const heading = {
    width: '*',
    stack: [
      ...(doc.title ? [{ text: doc.title, fontSize: 15, bold: true, color: INK }] : []),
      ...doc.header_lines.map((text) => ({ text, fontSize: 9.5, color: MUTED, margin: [0, 2, 0, 0] })),
    ],
  };
  return {
    pageSize: 'LETTER',
    pageOrientation: doc.orientation,
    pageMargins: [36, 36, 36, 42],
    defaultStyle: { font: 'Roboto', fontSize: size, color: INK },
    info: { title: doc.title },
    content: [
      logo && doc.show_logo
        ? { columns: [heading, { image: logo, fit: [120, 50], width: 120, alignment: 'right' }], columnGap: 12 }
        : heading,
      {
        margin: [0, 10, 0, 0],
        table: { headerRows: 1, widths, body, dontBreakRows: true },
        layout: {
          hLineWidth: () => (style.borders === 'none' ? 0 : 0.5),
          vLineWidth: () => (style.borders === 'all' ? 0.5 : 0),
          hLineColor: () => LINE,
          vLineColor: () => LINE,
          paddingLeft: () => 4,
          paddingRight: () => 4,
          paddingTop: () => 3,
          paddingBottom: () => 3,
        },
      },
      ...doc.notes.map((text, index) => ({ text, fontSize: 8, color: MUTED, margin: [0, index ? 2 : 10, 0, 0] })),
    ],
    footer: (current: number, pages: number) => ({
      margin: [36, 12, 36, 0],
      columns: [
        { text: footer, fontSize: 7, color: MUTED },
        { text: `${current} / ${pages}`, fontSize: 7, color: MUTED, alignment: 'right', width: 50 },
      ],
    }),
  };
}

const MIN_FONT = 6;

/**
 * Ancho de cada columna y tamaño de letra del PDF. Respeta la proporción pedida, pero ninguna palabra, clave
 * o precio se parte: la columna crece y, si no alcanza la hoja, baja la letra.
 */
export function fitColumns(doc: PriceListDocument, room: number): { size: number; widths: number[] } {
  const words = doc.columns.map((_, index) => Math.max(0, ...columnWords(doc, index).map(textWidth)) + 0.2);
  const needed = words.reduce((sum, width) => sum + width, 0);
  const size = Math.max(MIN_FONT, Math.min(doc.style.font_size, Math.floor((room / needed) * 2) / 2));
  const scale = Math.min(size, room / needed);
  const widths = words.map((width) => width * scale);

  // Lo que sobra va a las columnas que quedaron abajo de su proporción.
  let open = doc.columns.map((_, index) => index);
  let free = room;
  for (;;) {
    const weight = open.reduce((sum, index) => sum + doc.columns[index].width, 0);
    const tight = open.filter((index) => (doc.columns[index].width / weight) * free < widths[index]);
    if (!tight.length) {
      for (const index of open) widths[index] = (doc.columns[index].width / weight) * free;
      break;
    }
    free -= tight.reduce((sum, index) => sum + widths[index], 0);
    open = open.filter((index) => !tight.includes(index));
    if (!open.length) break;
  }
  return { size, widths };
}

/** Palabras del título y de los renglones de una columna. */
function columnWords(doc: PriceListDocument, index: number): string[] {
  const texts = [doc.columns[index].title, ...doc.groups.flatMap((group) => group.rows.map((row) => row[index].text))];
  return texts.flatMap((text) => text.split(/\s+/));
}

/** Ancho aproximado en negrita para letra de tamaño 1 (Roboto). */
function textWidth(text: string): number {
  let width = 0;
  for (const char of text) {
    if (/[MWÑ@%&]/.test(char)) width += 0.89;
    else if (/[A-ZÁÉÍÓÚ]/.test(char)) width += 0.66;
    else if (/[0-9$#]/.test(char)) width += 0.58;
    else if (/[.,:;'!|()/ -]/.test(char)) width += 0.36;
    else width += 0.57;
  }
  return width;
}

/** Escribe en la hoja una lista con formato propio. */
export function documentToSheet(doc: PriceListDocument, workbook: ExcelJS.Workbook, sheet: ExcelJS.Worksheet, logo: string | null): void {
  const { style, columns } = doc;
  const double = doc.tables_per_row === 2;
  const span = double ? columns.length * 2 + 1 : columns.length;
  const starts = double ? [1, columns.length + 2] : [1];
  sheet.pageSetup = { orientation: doc.orientation, fitToPage: true, fitToWidth: 1, fitToHeight: 0 };
  // Un precio más ancho que su columna saldría como ####.
  const sheetWidths = columns.map((item, index) =>
    Math.max(6, item.width * 1.15, ...columnWords(doc, index).map((word) => word.length + 2)),
  );
  for (const start of starts) {
    sheetWidths.forEach((width, index) => {
      sheet.getColumn(start + index).width = width;
    });
  }
  if (double) sheet.getColumn(columns.length + 1).width = 2;

  let line = 1;
  const wide = (text: string, font: Partial<ExcelJS.Font>, fill?: string) => {
    if (span > 1) sheet.mergeCells(line, 1, line, span);
    const cell = sheet.getCell(line, 1);
    cell.value = text;
    cell.font = font;
    if (fill) cell.fill = solid(fill);
    line += 1;
  };
  if (logo && doc.show_logo) {
    const match = /^data:image\/(png|jpe?g);base64,(.+)$/i.exec(logo);
    if (match) {
      const id = workbook.addImage({ base64: match[2], extension: /png/i.test(match[1]) ? 'png' : 'jpeg' });
      sheet.addImage(id, { tl: { col: 0, row: 0 }, ext: { width: 130, height: 52 }, editAs: 'oneCell' });
      sheet.getRow(1).height = 44;
      line = 2;
    }
  }
  if (doc.title) wide(doc.title, { size: 14, bold: true, color: argb(INK) });
  for (const text of doc.header_lines) wide(text, { size: 10, color: argb(MUTED) });
  if (line > 1) line += 1;

  const header = line;
  for (const start of starts) {
    columns.forEach((item, index) => {
      const cell = sheet.getCell(header, start + index);
      cell.value = item.title;
      cell.font = { bold: true, size: 10, color: argb(style.header_text) };
      cell.fill = solid(style.header_fill);
      cell.alignment = { horizontal: item.align, vertical: 'middle', wrapText: true };
      cell.border = borders(style.borders);
    });
  }
  line += 1;

  const write = (row: DocumentCell[], start: number, zebra: boolean) =>
    row.forEach((value, index) => {
      const item: Column = columns[index];
      const cell = sheet.getCell(line, start + index);
      cell.value = value.value ?? value.text;
      if (value.value != null && item.number_format) cell.numFmt = item.number_format;
      cell.font = { size: 10, bold: item.bold };
      cell.alignment = { horizontal: item.align };
      cell.border = borders(style.borders);
      if (zebra) cell.fill = solid(SOFT);
    });
  for (const group of doc.groups) {
    if (group.title) wide(group.title, { size: 10, bold: true, color: argb(style.group_text) }, style.group_fill);
    const rows: Array<Array<DocumentCell[] | null>> = double ? pairRows(group.rows) : group.rows.map((row) => [row]);
    rows.forEach((blocks, index) => {
      blocks.forEach((row, position) => row && write(row, starts[position], style.zebra && index % 2 === 1));
      line += 1;
    });
  }
  if (doc.notes.length) line += 1;
  for (const text of doc.notes) wide(text, { size: 9, color: argb(MUTED) });
  sheet.views = [{ state: 'frozen', ySplit: header }];
  sheet.pageSetup.printTitlesRow = `${header}:${header}`;
}

const argb = (color: string): { argb: string } => ({ argb: `FF${color.slice(1)}` });
const solid = (color: string): ExcelJS.Fill => ({ type: 'pattern', pattern: 'solid', fgColor: argb(color) });

function borders(mode: PriceListDocument['style']['borders']): Partial<ExcelJS.Borders> {
  if (mode === 'none') return {};
  const line: ExcelJS.Border = { style: 'thin', color: argb(LINE) };
  return mode === 'all' ? { top: line, bottom: line, left: line, right: line } : { top: line, bottom: line };
}
