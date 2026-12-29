"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.periodInput = exports.monthLabel = exports.FILING_LABELS = void 0;
exports.filingsThatLock = filingsThatLock;
exports.monthLockReason = monthLockReason;
exports.resolveAccount = resolveAccount;
exports.lineProblem = lineProblem;
const agent_input_util_1 = require("../../ai/utils/agent-input.util");
const ledger_postings_util_1 = require("./ledger-postings.util");
const PERIOD = /^\d{4}-(0[1-9]|1[0-2])$/;
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
exports.FILING_LABELS = {
    monthly_taxes: 'pago mensual de impuestos',
    diot: 'declaración de proveedores',
    catalog: 'catálogo de cuentas',
    trial_balance: 'balanza',
    annual: 'declaración anual',
};
const monthLabel = (period) => `${MONTHS[Number(period.slice(5)) - 1]} ${period.slice(0, 4)}`;
exports.monthLabel = monthLabel;
const periodInput = (value, fallback) => typeof value === 'string' && PERIOD.test(value) ? value : fallback;
exports.periodInput = periodInput;
function filingsThatLock(filings, period) {
    return filings
        .filter((filing) => filing.kind !== 'catalog' &&
        (filing.kind === 'annual' ? filing.period.slice(0, 4) === period.slice(0, 4) : filing.period === period))
        .map((filing) => filing.kind);
}
function monthLockReason(period, closed, filed) {
    const month = (0, exports.monthLabel)(period);
    if (closed)
        return `${month} está cerrado. Para cambiar algo primero hay que reabrirlo en «Pólizas».`;
    if (filed.length) {
        return `${month} ya se presentó al SAT (${filed.map((kind) => exports.FILING_LABELS[kind]).join(', ')}). Un cambio obligaría a una declaración complementaria: consúltalo con el contador y, si procede, quita la presentación en «Cierre del mes».`;
    }
    return null;
}
function resolveAccount(accounts, value) {
    const search = (0, agent_input_util_1.normalizeText)(value);
    if (!search)
        return { options: [] };
    const exact = accounts.find((account) => (0, agent_input_util_1.normalizeText)(account.code) === search) ??
        single(accounts.filter((account) => (0, agent_input_util_1.normalizeText)(account.name) === search));
    if (exact)
        return { account: exact, options: [] };
    const matches = accounts.filter((account) => (0, agent_input_util_1.matchesWords)(`${account.code} ${account.name}`, value));
    return { account: single(matches), options: matches.slice(0, 10) };
}
const single = (items) => (items.length === 1 ? items[0] : undefined);
function lineProblem(lines) {
    if (lines.length < 2)
        return 'La póliza necesita al menos dos movimientos.';
    if (lines.some((line) => line.debit < 0 || line.credit < 0))
        return 'Los importes no pueden ser negativos.';
    if (lines.some((line) => line.debit > 0 === line.credit > 0))
        return 'Cada movimiento lleva un cargo o un abono, no los dos.';
    const difference = (0, ledger_postings_util_1.round2)(lines.reduce((sum, line) => sum + line.debit - line.credit, 0));
    if (difference)
        return `No cuadra: ${difference > 0 ? 'faltan abonos' : 'faltan cargos'} por ${Math.abs(difference).toFixed(2)}.`;
    return null;
}
//# sourceMappingURL=ledger-agent.util.js.map