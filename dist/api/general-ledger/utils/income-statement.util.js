"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildIncomeStatement = buildIncomeStatement;
const ledger_postings_util_1 = require("./ledger-postings.util");
const SECTIONS = [
    { section: 'revenue', label: 'Ventas', sign: 1 },
    { section: 'returns', label: 'Devoluciones y descuentos', sign: -1 },
    { subtotal: 'net_sales', label: 'Ventas netas' },
    { section: 'cost', label: 'Costo de ventas', sign: -1 },
    { subtotal: 'gross_profit', label: 'Utilidad bruta' },
    { section: 'operating_expenses', label: 'Gastos de operación', sign: -1 },
    { subtotal: 'operating_profit', label: 'Utilidad de operación' },
    { section: 'financial_income', label: 'Productos financieros', sign: 1 },
    { section: 'financial_expenses', label: 'Gastos financieros', sign: -1 },
    { section: 'other_income', label: 'Otros ingresos', sign: 1 },
    { section: 'other_expenses', label: 'Otros gastos', sign: -1 },
    { subtotal: 'profit_before_tax', label: 'Utilidad antes de impuestos' },
    { section: 'income_tax', label: 'Impuestos a la utilidad', sign: -1 },
    { subtotal: 'net_profit', label: 'Utilidad neta' },
];
const zero = () => Array(12).fill(0);
const add = (a, b) => a.map((value, index) => (0, ledger_postings_util_1.round2)(value + b[index]));
function buildIncomeStatement(rows) {
    const lines = [];
    let running = zero();
    for (const item of SECTIONS) {
        if ('subtotal' in item) {
            lines.push({ key: item.subtotal, kind: 'subtotal', label: item.label, months: [...running] });
            continue;
        }
        const accounts = rows
            .filter((row) => row.section === item.section && row.net_debit.some((value) => (0, ledger_postings_util_1.round2)(value) !== 0))
            .sort((a, b) => a.code.localeCompare(b.code, 'es', { numeric: true }))
            .map((row) => ({
            key: row.account_id,
            kind: 'account',
            label: row.name,
            code: row.code,
            account_id: row.account_id,
            months: row.net_debit.map((value) => (0, ledger_postings_util_1.round2)(item.sign === 1 ? -value : value)),
        }));
        const total = accounts.reduce((sum, account) => add(sum, account.months), zero());
        running = add(running, total.map((value) => value * item.sign));
        const always = ['revenue', 'cost', 'operating_expenses'].includes(item.section);
        if (always || accounts.length) {
            lines.push({ key: item.section, kind: 'section', label: item.label, months: total }, ...accounts);
        }
    }
    return lines;
}
//# sourceMappingURL=income-statement.util.js.map