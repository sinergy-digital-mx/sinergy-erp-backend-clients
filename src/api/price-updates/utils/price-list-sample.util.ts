import { BadRequestException } from '@nestjs/common';
import * as ExcelJS from 'exceljs';
import * as XLSX from 'xlsx';
import type { AiContentBlock, AiImageMediaType } from '../../ai/services/ai-client.service';

export interface SampleFile {
  name: string;
  mime: string;
  buffer: Buffer;
}

const IMAGES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_IMAGE = 5 * 1024 * 1024;
const MAX_FILE = 10 * 1024 * 1024;
const MAX_ROWS = 400;
const STYLED_ROWS = 14;
const MAX_CHARS = 60_000;

/** Archivo de ejemplo → lo que puede leer la IA: foto y PDF tal cual; Excel como texto con su estructura. */
export async function sampleToContent(file: SampleFile): Promise<AiContentBlock> {
  const mime = file.mime.toLowerCase();
  if (IMAGES.includes(mime)) {
    if (file.buffer.length > MAX_IMAGE) throw new BadRequestException(`La imagen «${file.name}» pesa más de 5 MB.`);
    return { type: 'image', mediaType: mime as AiImageMediaType, data: file.buffer.toString('base64') };
  }
  if (file.buffer.length > MAX_FILE) throw new BadRequestException(`«${file.name}» pesa más de 10 MB.`);
  if (mime === 'application/pdf' || /\.pdf$/i.test(file.name)) {
    return { type: 'document', data: file.buffer.toString('base64'), title: file.name.slice(0, 120) };
  }
  if (/\.(xlsx|xlsm)$/i.test(file.name)) {
    const text = await styledSheet(file).catch(() => null);
    if (text) return { type: 'text', text };
  }
  if (/\.(xlsx|xlsm|xls|csv|ods)$/i.test(file.name)) return { type: 'text', text: plainSheet(file) };
  throw new BadRequestException(`«${file.name}» no se puede leer. Adjunta un PDF, un Excel o una foto.`);
}

/** Celdas, anchos, uniones y colores: con eso la IA copia la estructura, no solo los datos. */
async function styledSheet(file: SampleFile): Promise<string> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(file.buffer as unknown as ExcelJS.Buffer);
  const parts = [`Excel de ejemplo «${file.name}».`];
  for (const sheet of workbook.worksheets.slice(0, 3)) {
    if (sheet.state !== 'visible') continue;
    const widths = Array.from({ length: Math.min(sheet.columnCount, 26) }, (_, index) => {
      const column = sheet.getColumn(index + 1);
      return `${column.letter}=${Math.round(column.width ?? 9)}${column.hidden ? ' (oculta)' : ''}`;
    });
    parts.push(
      `--- Hoja «${sheet.name}» · ${sheet.pageSetup.orientation === 'landscape' ? 'horizontal' : 'vertical'} · anchos: ${widths.join(', ')}`,
    );
    let count = 0;
    sheet.eachRow((row, number) => {
      if (row.hidden || count >= MAX_ROWS) return;
      count += 1;
      const cells: string[] = [];
      row.eachCell((cell, column) => {
        // En una unión solo cuenta la primera celda.
        if (column > 26 || (cell.isMerged && cell.master.address !== cell.address)) return;
        const text = cell.text?.trim();
        if (!text) return;
        const marks = count <= STYLED_ROWS ? styleOf(cell) : '';
        cells.push(`${cell.address}: ${text.slice(0, 120)}${marks}`);
      });
      if (cells.length) parts.push(`${number}| ${cells.join(' | ')}`);
    });
  }
  return parts.join('\n').slice(0, MAX_CHARS);
}

function styleOf(cell: ExcelJS.Cell): string {
  const fill = cell.fill?.type === 'pattern' ? cell.fill.fgColor?.argb : undefined;
  const marks = [
    cell.isMerged ? 'unida' : '',
    cell.font?.bold ? 'negrita' : '',
    cell.font?.color?.argb ? `letra #${cell.font.color.argb.slice(-6)}` : '',
    fill ? `fondo #${fill.slice(-6)}` : '',
    cell.border?.left?.style ? 'con cuadrícula' : '',
    cell.numFmt && cell.numFmt !== 'General' ? `formato ${cell.numFmt}` : '',
  ].filter(Boolean);
  return marks.length ? ` {${marks.join(', ')}}` : '';
}

function plainSheet(file: SampleFile): string {
  let workbook: XLSX.WorkBook;
  try {
    workbook = XLSX.read(file.buffer, { type: 'buffer', cellDates: true });
  } catch {
    throw new BadRequestException(`No se pudo abrir «${file.name}». Revisa que sea un Excel o CSV válido.`);
  }
  const parts = [`Hoja de cálculo de ejemplo «${file.name}» (como CSV):`];
  for (const name of workbook.SheetNames.slice(0, 3)) {
    parts.push(`--- Hoja «${name}» ---\n${XLSX.utils.sheet_to_csv(workbook.Sheets[name], { blankrows: false })}`);
  }
  return parts.join('\n').slice(0, MAX_CHARS);
}
