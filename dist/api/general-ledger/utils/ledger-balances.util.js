"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PRIOR_RESULT_LABEL = void 0;
exports.buildTrialBalance = buildTrialBalance;
exports.buildBalanceSheet = buildBalanceSheet;
exports.buildVatMonths = buildVatMonths;
const ledger_postings_util_1 = require("./ledger-postings.util");
const RESULT_TYPES = ['income', 'cost', 'expense'];
exports.PRIOR_RESULT_LABEL = 'Resultado de ejercicios anteriores por traspasar';
const byCode = (a, b) => a.code.localeCompare(b.code, 'es', { numeric: true });
const bySign = (nature, value) => (0, ledger_postings_util_1.round2)(nature === 'debit' ? value : -value);
const sumOf = (rows, pick) => (0, ledger_postings_util_1.round2)(rows.reduce((sum, row) => sum + pick(row), 0));
function buildTrialBalance(accounts, balances) {
    const byId = new Map(accounts.map((account) => [account.id, account]));
    const sums = new Map();
    for (const row of balances) {
        let current = byId.get(row.account_id);
        for (let depth = 0; current && depth < 10; depth++) {
            const total = sums.get(current.id) ?? { opening: 0, debit: 0, credit: 0 };
            total.opening += row.opening;
            total.debit += row.debit;
            total.credit += row.credit;
            sums.set(current.id, total);
            current = current.parent_id ? byId.get(current.parent_id) : undefined;
        }
    }
    const children = new Map();
    for (const account of accounts) {
        const parent = account.parent_id && byId.has(account.parent_id) ? account.parent_id : null;
        children.set(parent, [...(children.get(parent) ?? []), account]);
    }
    const rows = [];
    const visit = (parent, level) => {
        for (const account of [...(children.get(parent) ?? [])].sort(byCode)) {
            const total = sums.get(account.id);
            if (!total || (!(0, ledger_postings_util_1.round2)(total.opening) && !(0, ledger_postings_util_1.round2)(total.debit) && !(0, ledger_postings_util_1.round2)(total.credit)))
                continue;
            const row = {
                account_id: account.id,
                code: account.code,
                name: account.name,
                type: account.type,
                nature: account.nature,
                level,
                has_children: false,
                opening: bySign(account.nature, total.opening),
                debit: (0, ledger_postings_util_1.round2)(total.debit),
                credit: (0, ledger_postings_util_1.round2)(total.credit),
                closing: bySign(account.nature, total.opening + total.debit - total.credit),
            };
            rows.push(row);
            const before = rows.length;
            visit(account.id, level + 1);
            row.has_children = rows.length > before;
        }
    };
    visit(null, 0);
    const prior = sumOf(balances, (row) => row.prior_result);
    if (prior) {
        rows.push({
            account_id: null,
            code: '',
            name: exports.PRIOR_RESULT_LABEL,
            type: 'equity',
            nature: 'credit',
            level: 0,
            has_children: false,
            opening: -prior,
            debit: 0,
            credit: 0,
            closing: -prior,
        });
    }
    const net = [...balances.map((row) => (0, ledger_postings_util_1.round2)(row.opening + row.debit - row.credit)), prior];
    return {
        rows,
        debit: sumOf(balances, (row) => row.debit),
        credit: sumOf(balances, (row) => row.credit),
        debit_balance: sumOf(net, (value) => Math.max(0, value)),
        credit_balance: sumOf(net, (value) => Math.max(0, -value)),
    };
}
function groupOf(account) {
    const major = Number(/^\d{3}/.exec(account.code)?.[0] ?? 0);
    if (account.type === 'asset')
        return major >= 150 && major < 200 ? 'fixed_assets' : 'current_assets';
    if (account.type === 'liability')
        return major >= 250 && major < 300 ? 'long_term_liabilities' : 'current_liabilities';
    return 'equity';
}
function buildBalanceSheet(accounts, balances) {
    const trial = buildTrialBalance(accounts, balances);
    const sat = new Map(accounts.map((account) => [account.id, account.sat_code || account.code]));
    const groups = [
        { key: 'current_assets', label: 'Activo circulante', total: 0, lines: [] },
        { key: 'fixed_assets', label: 'Activo no circulante', total: 0, lines: [] },
        { key: 'current_liabilities', label: 'Pasivo a corto plazo', total: 0, lines: [] },
        { key: 'long_term_liabilities', label: 'Pasivo a largo plazo', total: 0, lines: [] },
        { key: 'equity', label: 'Capital contable', total: 0, lines: [] },
    ];
    let current = groups[0];
    let result = 0;
    for (const row of trial.rows) {
        if (RESULT_TYPES.includes(row.type)) {
            if (row.level === 0)
                result += row.nature === 'credit' ? row.closing : -row.closing;
            continue;
        }
        if (row.level === 0) {
            const code = (row.account_id && sat.get(row.account_id)) || row.code;
            current = groups.find((group) => group.key === groupOf({ type: row.type, code }));
        }
        if (!row.closing)
            continue;
        const normal = row.type === 'asset' ? 'debit' : 'credit';
        const amount = row.nature === normal ? row.closing : -row.closing;
        if (row.level === 0)
            current.total = (0, ledger_postings_util_1.round2)(current.total + amount);
        current.lines.push({ account_id: row.account_id, code: row.code, name: row.name, level: row.level, amount });
    }
    result = (0, ledger_postings_util_1.round2)(result);
    const equity = groups[4];
    if (result) {
        const name = result < 0 ? 'Pérdida del ejercicio' : 'Utilidad del ejercicio';
        equity.lines.push({ account_id: null, code: '', name, level: 0, amount: result });
        equity.total = (0, ledger_postings_util_1.round2)(equity.total + result);
    }
    return {
        assets: (0, ledger_postings_util_1.round2)(groups[0].total + groups[1].total),
        liabilities: (0, ledger_postings_util_1.round2)(groups[2].total + groups[3].total),
        equity: equity.total,
        groups: groups.filter((group) => group.lines.length),
    };
}
function buildVatMonths(year, entries) {
    return Array.from({ length: 12 }, (_, index) => {
        const period = `${year}-${String(index + 1).padStart(2, '0')}`;
        const rows = entries.filter((row) => row.period === period &&
            !(row.collected < 0 && row.paid < 0) &&
            (row.has_pending || (row.collected >= 0 && row.paid >= 0)));
        const collected = sumOf(rows, (row) => row.collected);
        const paid = sumOf(rows, (row) => row.paid);
        return { period, collected, paid, difference: (0, ledger_postings_util_1.round2)(collected - paid) };
    });
}
//# sourceMappingURL=ledger-balances.util.js.map