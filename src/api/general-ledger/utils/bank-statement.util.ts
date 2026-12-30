import { createHash } from 'crypto';
import * as XLSX from 'xlsx';
import { round2 } from './ledger-postings.util';

export interface StatementRow {
  /** AAAA-MM-DD. */
  date: string;
  description: string;
  reference: string | null;
  /** Positivo = depósito; negativo = retiro. */
  amount: number;
  balance: number | null;
}

type Column = 'date' | 'description' | 'reference' | 'deposit' | 'withdrawal' | 'amount' | 'kind' | 'balance';

const HEADERS: Array<[Column, RegExp]> = [
  ['balance', /^saldo/],
  ['kind', /^(tipo|naturaleza|cargo ?\/ ?abono)/],
  ['date', /^(fecha|dia|date)/],
  ['withdrawal', /^(cargo|retiro|debito|egreso|salida)/],
  ['deposit', /^(abono|deposito|credito|ingreso|entrada)/],
  ['amount', /^(importe|monto|cantidad)/],
  ['reference', /^(referencia|ref|folio|rastreo|clave de rastreo|no\.? de? ?autorizacion)/],
  ['description', /^(descripcion|concepto|detalle|movimiento|transaccion)/],
];
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const plain = (value: unknown): string =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();

/** Importe como lo escribe el banco: 1,234.50, $1,234.50, (1,234.50) o -1,234.50. null si no es un número. */
export function parseMoney(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? round2(value) : null;
  const text = String(value ?? '').replace(/[$\s]|mxn|m\.n\./gi, '');
  if (!/^[-+(]?\d[\d,]*(\.\d+)?\)?-?$/.test(text)) return null;
  const amount = Number(text.replace(/[,()+-]/g, ''));
  return round2(/^[-(]|-$/.test(text) ? -amount : amount);
}

/** Fecha en AAAA-MM-DD. Acepta celdas de Excel, 31/12/2026, 2026-12-31 y 31-dic-26. */
export function parseBankDate(value: unknown): string | null {
  if (value instanceof Date) return iso(value.getFullYear(), value.getMonth() + 1, value.getDate());
  if (typeof value === 'number' && value > 30000 && value < 80000) {
    const parsed = XLSX.SSF.parse_date_code(value);
    return parsed ? iso(parsed.y, parsed.m, parsed.d) : null;
  }
  const text = plain(value);
  let match = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(text);
  if (match) return iso(Number(match[1]), Number(match[2]), Number(match[3]));
  match = /^(\d{1,2})[-/. ]+([a-z]{3})[a-z]*[-/. ]+(\d{4}|\d{2})/.exec(text);
  if (match) return iso(year(match[3]), MONTHS.indexOf(match[2]) + 1, Number(match[1]));
  match = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})/.exec(text);
  if (match) return iso(year(match[3]), Number(match[2]), Number(match[1]));
  match = /^(\d{4})(\d{2})(\d{2})$/.exec(text);
  return match ? iso(Number(match[1]), Number(match[2]), Number(match[3])) : null;
}

const year = (text: string): number => (text.length === 2 ? 2000 + Number(text) : Number(text));

function iso(y: number, m: number, d: number): string | null {
  const date = new Date(Date.UTC(y, m - 1, d));
  if (!(m >= 1 && m <= 12) || date.getUTCDate() !== d) return null;
  return date.toISOString().slice(0, 10);
}

/** Lee el Excel o CSV del banco buscando el renglón de encabezados. Lanza un mensaje claro si no lo encuentra. */
export function readSheet(buffer: Buffer): StatementRow[] {
  let book: XLSX.WorkBook;
  try {
    // En un CSV la fecha se deja como texto: la librería la leería como mes/día.
    const isZip = buffer.subarray(0, 2).toString('latin1') === 'PK' || buffer[0] === 0xd0;
    book = isZip
      ? XLSX.read(buffer, { type: 'buffer', cellDates: false })
      : XLSX.read(decode(buffer), { type: 'string', raw: true });
  } catch {
    throw new Error('No se pudo abrir el archivo del banco');
  }
  for (const name of book.SheetNames) {
    const cells = XLSX.utils.sheet_to_json<unknown[]>(book.Sheets[name], { header: 1, raw: true, defval: '' });
    const found = findHeader(cells);
    if (!found) continue;
    const rows = cells.slice(found.index + 1).flatMap((row) => toRow(row, found.columns) ?? []);
    if (rows.length) return oldestFirst(rows);
  }
  throw new Error('No encontré las columnas de fecha e importe. Descarga el archivo de movimientos del banco sin cambiarlo');
}

const decode = (buffer: Buffer): string => {
  const text = buffer.toString('utf8');
  return text.includes('\uFFFD') ? buffer.toString('latin1') : text.replace(/^\uFEFF/, '');
};

function findHeader(rows: unknown[][]): { index: number; columns: Partial<Record<Column, number>> } | null {
  for (let index = 0; index < Math.min(rows.length, 60); index++) {
    const columns: Partial<Record<Column, number>> = {};
    rows[index].forEach((cell, position) => {
      const text = plain(cell);
      const column = HEADERS.find(([key, pattern]) => columns[key] === undefined && pattern.test(text))?.[0];
      if (column) columns[column] = position;
    });
    const hasAmount = columns.amount !== undefined || columns.deposit !== undefined || columns.withdrawal !== undefined;
    if (columns.date !== undefined && hasAmount) return { index, columns };
  }
  return null;
}

function toRow(row: unknown[], columns: Partial<Record<Column, number>>): StatementRow | null {
  const cell = (key: Column) => (columns[key] === undefined ? '' : row[columns[key]!]);
  const date = parseBankDate(cell('date'));
  if (!date) return null;
  const deposit = Math.abs(parseMoney(cell('deposit')) ?? 0);
  const withdrawal = Math.abs(parseMoney(cell('withdrawal')) ?? 0);
  let amount = round2(deposit - withdrawal);
  if (!amount && columns.amount !== undefined) {
    amount = parseMoney(cell('amount')) ?? 0;
    if (/^(cargo|retiro|debito|egreso|salida|-)/.test(plain(cell('kind')))) amount = -Math.abs(amount);
  }
  if (!amount) return null;
  return {
    date,
    description: String(cell('description')).replace(/\s+/g, ' ').trim().slice(0, 300),
    reference: String(cell('reference')).trim().slice(0, 80) || null,
    amount,
    balance: columns.balance === undefined ? null : parseMoney(cell('balance')),
  };
}

/** Muchos bancos listan lo más nuevo primero. */
export function oldestFirst(rows: StatementRow[]): StatementRow[] {
  return rows.length > 1 && rows[0].date > rows[rows.length - 1].date ? [...rows].reverse() : rows;
}

/** Renglones cuyo saldo no sale de sumar el movimiento al saldo anterior: algo se leyó mal o falta. */
export function brokenBalances(rows: StatementRow[]): number {
  let broken = 0;
  for (let index = 1; index < rows.length; index++) {
    const previous = rows[index - 1].balance;
    const current = rows[index].balance;
    if (previous === null || current === null) continue;
    if (Math.abs(round2(previous + rows[index].amount) - current) >= 0.01) broken++;
  }
  return broken;
}

/**
 * Identifica cada renglón. Dos iguales el mismo día se distinguen por su saldo o, si el banco no lo da, por cuántas
 * veces aparecen: subir otra vez el archivo no repite nada y dos pagos iguales sí cuentan como dos.
 */
export function fingerprints(rows: StatementRow[]): string[] {
  const seen = new Map<string, number>();
  return rows.map((row) => {
    const base = [row.date, row.amount.toFixed(2), plain(row.description).replace(/\s+/g, ''), plain(row.reference), row.balance ?? ''].join('|');
    const count = (seen.get(base) ?? 0) + 1;
    seen.set(base, count);
    return createHash('sha256').update(`${base}|${count}`).digest('hex');
  });
}

/** Lo que devuelve la IA al leer un estado de cuenta en PDF. */
export const STATEMENT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['movements'],
  properties: {
    movements: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['date', 'description', 'reference', 'deposit', 'withdrawal', 'balance'],
        properties: {
          date: { type: 'string', description: 'AAAA-MM-DD' },
          description: { type: 'string' },
          reference: { type: 'string', description: 'Vacío si no trae' },
          deposit: { type: 'number', description: '0 si es retiro' },
          withdrawal: { type: 'number', description: '0 si es depósito' },
          balance: { type: ['number', 'null'], description: 'Saldo impreso en ese renglón, o null' },
        },
      },
    },
  },
};

export const STATEMENT_INSTRUCTIONS =
  'Es un estado de cuenta bancario de México. Copia cada movimiento en el orden en que aparece, sin sumar, juntar ni inventar. ' +
  'Un movimiento puede ocupar varios renglones: une su texto. No incluyas saldo inicial, totales, resúmenes ni publicidad. ' +
  'Usa el año del periodo impreso. Si un importe no se distingue, no lo incluyas.';

export interface AiStatement {
  movements: Array<{
    date: string;
    description: string;
    reference: string;
    deposit: number;
    withdrawal: number;
    balance: number | null;
  }>;
}

export function fromAi(raw: AiStatement): StatementRow[] {
  return raw.movements.flatMap((row) => {
    const date = parseBankDate(row.date);
    const amount = round2(Math.abs(row.deposit || 0) - Math.abs(row.withdrawal || 0));
    if (!date || !amount) return [];
    return [
      {
        date,
        description: row.description.replace(/\s+/g, ' ').trim().slice(0, 300),
        reference: row.reference.trim().slice(0, 80) || null,
        amount,
        balance: row.balance === null ? null : round2(row.balance),
      },
    ];
  });
}
