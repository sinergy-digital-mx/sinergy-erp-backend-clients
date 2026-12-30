"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.STATEMENT_INSTRUCTIONS = exports.STATEMENT_SCHEMA = void 0;
exports.parseMoney = parseMoney;
exports.parseBankDate = parseBankDate;
exports.readSheet = readSheet;
exports.oldestFirst = oldestFirst;
exports.brokenBalances = brokenBalances;
exports.fingerprints = fingerprints;
exports.fromAi = fromAi;
const crypto_1 = require("crypto");
const XLSX = __importStar(require("xlsx"));
const ledger_postings_util_1 = require("./ledger-postings.util");
const HEADERS = [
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
const plain = (value) => String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
function parseMoney(value) {
    if (typeof value === 'number')
        return Number.isFinite(value) ? (0, ledger_postings_util_1.round2)(value) : null;
    const text = String(value ?? '').replace(/[$\s]|mxn|m\.n\./gi, '');
    if (!/^[-+(]?\d[\d,]*(\.\d+)?\)?-?$/.test(text))
        return null;
    const amount = Number(text.replace(/[,()+-]/g, ''));
    return (0, ledger_postings_util_1.round2)(/^[-(]|-$/.test(text) ? -amount : amount);
}
function parseBankDate(value) {
    if (value instanceof Date)
        return iso(value.getFullYear(), value.getMonth() + 1, value.getDate());
    if (typeof value === 'number' && value > 30000 && value < 80000) {
        const parsed = XLSX.SSF.parse_date_code(value);
        return parsed ? iso(parsed.y, parsed.m, parsed.d) : null;
    }
    const text = plain(value);
    let match = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(text);
    if (match)
        return iso(Number(match[1]), Number(match[2]), Number(match[3]));
    match = /^(\d{1,2})[-/. ]+([a-z]{3})[a-z]*[-/. ]+(\d{4}|\d{2})/.exec(text);
    if (match)
        return iso(year(match[3]), MONTHS.indexOf(match[2]) + 1, Number(match[1]));
    match = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})/.exec(text);
    if (match)
        return iso(year(match[3]), Number(match[2]), Number(match[1]));
    match = /^(\d{4})(\d{2})(\d{2})$/.exec(text);
    return match ? iso(Number(match[1]), Number(match[2]), Number(match[3])) : null;
}
const year = (text) => (text.length === 2 ? 2000 + Number(text) : Number(text));
function iso(y, m, d) {
    const date = new Date(Date.UTC(y, m - 1, d));
    if (!(m >= 1 && m <= 12) || date.getUTCDate() !== d)
        return null;
    return date.toISOString().slice(0, 10);
}
function readSheet(buffer) {
    let book;
    try {
        const isZip = buffer.subarray(0, 2).toString('latin1') === 'PK' || buffer[0] === 0xd0;
        book = isZip
            ? XLSX.read(buffer, { type: 'buffer', cellDates: false })
            : XLSX.read(decode(buffer), { type: 'string', raw: true });
    }
    catch {
        throw new Error('No se pudo abrir el archivo del banco');
    }
    for (const name of book.SheetNames) {
        const cells = XLSX.utils.sheet_to_json(book.Sheets[name], { header: 1, raw: true, defval: '' });
        const found = findHeader(cells);
        if (!found)
            continue;
        const rows = cells.slice(found.index + 1).flatMap((row) => toRow(row, found.columns) ?? []);
        if (rows.length)
            return oldestFirst(rows);
    }
    throw new Error('No encontré las columnas de fecha e importe. Descarga el archivo de movimientos del banco sin cambiarlo');
}
const decode = (buffer) => {
    const text = buffer.toString('utf8');
    return text.includes('\uFFFD') ? buffer.toString('latin1') : text.replace(/^\uFEFF/, '');
};
function findHeader(rows) {
    for (let index = 0; index < Math.min(rows.length, 60); index++) {
        const columns = {};
        rows[index].forEach((cell, position) => {
            const text = plain(cell);
            const column = HEADERS.find(([key, pattern]) => columns[key] === undefined && pattern.test(text))?.[0];
            if (column)
                columns[column] = position;
        });
        const hasAmount = columns.amount !== undefined || columns.deposit !== undefined || columns.withdrawal !== undefined;
        if (columns.date !== undefined && hasAmount)
            return { index, columns };
    }
    return null;
}
function toRow(row, columns) {
    const cell = (key) => (columns[key] === undefined ? '' : row[columns[key]]);
    const date = parseBankDate(cell('date'));
    if (!date)
        return null;
    const deposit = Math.abs(parseMoney(cell('deposit')) ?? 0);
    const withdrawal = Math.abs(parseMoney(cell('withdrawal')) ?? 0);
    let amount = (0, ledger_postings_util_1.round2)(deposit - withdrawal);
    if (!amount && columns.amount !== undefined) {
        amount = parseMoney(cell('amount')) ?? 0;
        if (/^(cargo|retiro|debito|egreso|salida|-)/.test(plain(cell('kind'))))
            amount = -Math.abs(amount);
    }
    if (!amount)
        return null;
    return {
        date,
        description: String(cell('description')).replace(/\s+/g, ' ').trim().slice(0, 300),
        reference: String(cell('reference')).trim().slice(0, 80) || null,
        amount,
        balance: columns.balance === undefined ? null : parseMoney(cell('balance')),
    };
}
function oldestFirst(rows) {
    return rows.length > 1 && rows[0].date > rows[rows.length - 1].date ? [...rows].reverse() : rows;
}
function brokenBalances(rows) {
    let broken = 0;
    for (let index = 1; index < rows.length; index++) {
        const previous = rows[index - 1].balance;
        const current = rows[index].balance;
        if (previous === null || current === null)
            continue;
        if (Math.abs((0, ledger_postings_util_1.round2)(previous + rows[index].amount) - current) >= 0.01)
            broken++;
    }
    return broken;
}
function fingerprints(rows) {
    const seen = new Map();
    return rows.map((row) => {
        const base = [row.date, row.amount.toFixed(2), plain(row.description).replace(/\s+/g, ''), plain(row.reference), row.balance ?? ''].join('|');
        const count = (seen.get(base) ?? 0) + 1;
        seen.set(base, count);
        return (0, crypto_1.createHash)('sha256').update(`${base}|${count}`).digest('hex');
    });
}
exports.STATEMENT_SCHEMA = {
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
exports.STATEMENT_INSTRUCTIONS = 'Es un estado de cuenta bancario de México. Copia cada movimiento en el orden en que aparece, sin sumar, juntar ni inventar. ' +
    'Un movimiento puede ocupar varios renglones: une su texto. No incluyas saldo inicial, totales, resúmenes ni publicidad. ' +
    'Usa el año del periodo impreso. Si un importe no se distingue, no lo incluyas.';
function fromAi(raw) {
    return raw.movements.flatMap((row) => {
        const date = parseBankDate(row.date);
        const amount = (0, ledger_postings_util_1.round2)(Math.abs(row.deposit || 0) - Math.abs(row.withdrawal || 0));
        if (!date || !amount)
            return [];
        return [
            {
                date,
                description: row.description.replace(/\s+/g, ' ').trim().slice(0, 300),
                reference: row.reference.trim().slice(0, 80) || null,
                amount,
                balance: row.balance === null ? null : (0, ledger_postings_util_1.round2)(row.balance),
            },
        ];
    });
}
//# sourceMappingURL=bank-statement.util.js.map