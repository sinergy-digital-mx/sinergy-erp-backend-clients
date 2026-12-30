import PDFDocument = require('pdfkit');
import { shortDate } from './ledger-postings.util';

export interface EntryPdfData {
  company: string;
  rfc: string;
  /** Egresos 12 */
  title: string;
  date: string;
  concept: string;
  status: string;
  lines: Array<{ account_code: string; account_name: string; reference: string | null; debit: number; credit: number }>;
  documents: Array<{ folio: string | null; invoice_folio: string | null; uuid: string | null; rfc: string | null; name: string | null; total: number }>;
}

const INK = '#0f172a';
const MUTED = '#64748b';
const LINE = '#e2e8f0';
const LEFT = 42;
const RIGHT = 570;
const BOTTOM = 740;

const money = (value: number): string =>
  value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Póliza en PDF carta: movimientos, totales y las facturas que la respaldan. */
export function entryPdf(data: EntryPdfData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'LETTER', margin: LEFT });
    const parts: Buffer[] = [];
    doc.on('data', (part: Buffer) => parts.push(part));
    doc.on('end', () => resolve(Buffer.concat(parts)));
    doc.on('error', reject);

    let y = LEFT;
    const text = (value: string, x: number, width: number, options: { size?: number; bold?: boolean; color?: string; right?: boolean } = {}) => {
      doc
        .font(options.bold ? 'Helvetica-Bold' : 'Helvetica')
        .fontSize(options.size ?? 9)
        .fillColor(options.color ?? INK)
        .text(value, x, y, { width, align: options.right ? 'right' : 'left' });
    };
    const height = (value: string, width: number, size = 9) => doc.font('Helvetica').fontSize(size).heightOfString(value, { width });
    const rule = () => doc.moveTo(LEFT, y).lineTo(RIGHT, y).lineWidth(0.7).strokeColor(LINE).stroke();
    const space = (needed: number, header?: () => void) => {
      if (y + needed <= BOTTOM) return;
      doc.addPage();
      y = LEFT;
      header?.();
    };

    text(data.company, LEFT, 340, { size: 13, bold: true });
    text(`Póliza de ${data.title}`, 380, 190, { size: 13, bold: true, right: true });
    y += Math.max(18, height(data.company, 340, 13) + 4);
    text(`RFC ${data.rfc}`, LEFT, 340, { color: MUTED });
    text(`${shortDate(data.date)} · ${data.status}`, 380, 190, { color: MUTED, right: true });
    y += 18;
    text(data.concept, LEFT, RIGHT - LEFT, { size: 10 });
    y += height(data.concept, RIGHT - LEFT, 10) + 12;

    const lineHeader = () => {
      text('Cuenta', LEFT, 90, { bold: true, color: MUTED });
      text('Nombre', 132, 190, { bold: true, color: MUTED });
      text('Referencia', 328, 82, { bold: true, color: MUTED });
      text('Cargo', 412, 76, { bold: true, color: MUTED, right: true });
      text('Abono', 492, 78, { bold: true, color: MUTED, right: true });
      y += 14;
      rule();
      y += 6;
    };
    lineHeader();
    for (const line of data.lines) {
      const rowHeight = Math.max(height(line.account_name, 190), height(line.reference ?? '', 82), height(line.account_code, 86)) + 7;
      space(rowHeight, lineHeader);
      text(line.account_code, LEFT, 86);
      text(line.account_name, 132, 190);
      text(line.reference ?? '', 328, 82, { color: MUTED });
      text(line.debit ? money(line.debit) : '', 412, 76, { right: true });
      text(line.credit ? money(line.credit) : '', 492, 78, { right: true });
      y += rowHeight;
    }
    space(26);
    rule();
    y += 6;
    text('Sumas iguales', 132, 190, { bold: true });
    text(money(data.lines.reduce((sum, line) => sum + line.debit, 0)), 412, 76, { bold: true, right: true });
    text(money(data.lines.reduce((sum, line) => sum + line.credit, 0)), 492, 78, { bold: true, right: true });
    y += 30;

    if (data.documents.length) {
      space(50);
      text('Facturas y documentos', LEFT, 300, { size: 10, bold: true });
      y += 18;
      for (const document of data.documents) {
        const name = [document.name, document.rfc].filter(Boolean).join(' · ');
        const reference = [document.invoice_folio || document.folio, document.uuid].filter(Boolean).join(' · ');
        const rowHeight = height(name, 430) + height(reference, 430, 8) + 9;
        space(rowHeight);
        text(name, LEFT, 430);
        text(money(document.total), 492, 78, { right: true });
        y += height(name, 430) + 1;
        text(reference, LEFT, 430, { size: 8, color: MUTED });
        y += height(reference, 430, 8) + 8;
      }
    }
    doc.end();
  });
}
