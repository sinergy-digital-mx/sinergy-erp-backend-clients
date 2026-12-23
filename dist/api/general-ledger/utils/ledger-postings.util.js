"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.outflowPostings = exports.advancePostings = exports.taxShare = exports.costPostings = exports.round2 = void 0;
exports.balance = balance;
exports.splitBase = splitBase;
exports.salePostings = salePostings;
exports.creditNotePostings = creditNotePostings;
exports.purchasePostings = purchasePostings;
exports.collectionPostings = collectionPostings;
exports.vendorPaymentPostings = vendorPaymentPostings;
exports.shortDate = shortDate;
exports.addDays = addDays;
exports.planEntries = planEntries;
exports.buildLines = buildLines;
exports.totals = totals;
const round2 = (value) => {
    const rounded = Math.round((Math.abs(value) + Number.EPSILON) * 100) / 100;
    return rounded === 0 ? 0 : Math.sign(value) * rounded;
};
exports.round2 = round2;
const debit = (concept, amount) => ({ concept, debit: (0, exports.round2)(amount), credit: 0 });
const credit = (concept, amount) => ({ concept, debit: 0, credit: (0, exports.round2)(amount) });
function balance(postings) {
    const lines = postings
        .map((line) => {
        const net = (0, exports.round2)(line.debit - line.credit);
        return { concept: line.concept, debit: net > 0 ? net : 0, credit: net < 0 ? -net : 0 };
    })
        .filter((line) => line.debit || line.credit);
    const difference = (0, exports.round2)(lines.reduce((sum, line) => sum + line.debit - line.credit, 0));
    if (difference && Math.abs(difference) <= 1) {
        lines.push(difference > 0 ? credit('rounding', difference) : debit('rounding', -difference));
    }
    return lines;
}
function splitBase(net, rates) {
    const weights = { '16': 0, '8': 0, '0': 0 };
    for (const row of rates) {
        const key = row.rate >= 12 ? '16' : row.rate >= 4 ? '8' : '0';
        weights[key] += Math.max(0, row.base);
    }
    const total = weights['16'] + weights['8'] + weights['0'];
    const result = { '16': 0, '8': 0, '0': 0 };
    if (!total) {
        result['0'] = (0, exports.round2)(net);
        return result;
    }
    const keys = ['16', '8', '0'].filter((key) => weights[key] > 0);
    let left = (0, exports.round2)(net);
    keys.forEach((key, index) => {
        const part = index === keys.length - 1 ? left : (0, exports.round2)((net * weights[key]) / total);
        result[key] = part;
        left = (0, exports.round2)(left - part);
    });
    return result;
}
function salePostings(input) {
    const base = splitBase((0, exports.round2)(input.total - input.vat - input.ieps), input.rates);
    return balance([
        debit('customers', input.total),
        credit('sales_16', base['16']),
        credit('sales_8', base['8']),
        credit('sales_0', base['0']),
        credit('output_vat_pending', input.vat),
        credit('output_ieps_pending', input.ieps),
    ]);
}
function creditNotePostings(input) {
    return balance([
        debit('sales_returns', input.subtotal),
        debit('output_vat_pending', input.total - input.subtotal),
        credit('customers', input.total),
    ]);
}
const costPostings = (cost) => balance([debit('cost_of_sales', cost), credit('inventory', cost)]);
exports.costPostings = costPostings;
function purchasePostings(input) {
    const net = (0, exports.round2)(input.total - input.vat - input.ieps);
    const base = splitBase(net, input.rates);
    const goods = input.to_inventory
        ? [debit('inventory', net + input.import_costs)]
        : [
            debit('purchases_16', base['16']),
            debit('purchases_8', base['8']),
            debit('purchases_0', base['0']),
            debit('import_costs', input.import_costs),
        ];
    return balance([
        ...goods,
        debit('input_vat_pending', input.vat),
        debit('input_ieps_pending', input.ieps),
        credit('vendors', input.total),
        credit('import_payables', input.import_costs),
    ]);
}
const moneyPostings = (amounts, side) => [
    side('cash', amounts.cash),
    side('bank_transfer', amounts.transfer),
    side('bank_card', amounts.card),
    side('bank_check', amounts.check),
];
const taxShare = (tax, amount, total) => total > 0 ? (0, exports.round2)(tax * Math.min(1, amount / total)) : 0;
exports.taxShare = taxShare;
function collectionPostings(input) {
    const vat = (0, exports.taxShare)(input.vat, input.amount, input.order_total);
    const ieps = (0, exports.taxShare)(input.ieps, input.amount, input.order_total);
    return balance([
        ...(input.methods ? moneyPostings(input.methods, debit) : [debit('customer_advances', input.amount)]),
        credit('customers', input.amount),
        debit('output_vat_pending', vat),
        credit('output_vat_collected', vat),
        debit('output_ieps_pending', ieps),
        credit('output_ieps_collected', ieps),
    ]);
}
const advancePostings = (amount, methods) => balance([...moneyPostings(methods, debit), credit('customer_advances', amount)]);
exports.advancePostings = advancePostings;
function vendorPaymentPostings(input) {
    const owed = (0, exports.round2)(input.amount * input.purchase_rate);
    const paid = (0, exports.round2)(input.amount * input.payment_rate);
    const vat = (0, exports.taxShare)(input.vat, input.amount, input.order_total) * input.purchase_rate;
    const ieps = (0, exports.taxShare)(input.ieps, input.amount, input.order_total) * input.purchase_rate;
    const methods = { cash: 0, transfer: 0, card: 0, check: 0, [input.method]: paid };
    return balance([
        debit('vendors', owed),
        ...moneyPostings(methods, credit),
        debit('exchange_loss', Math.max(0, paid - owed)),
        credit('exchange_gain', Math.max(0, owed - paid)),
        debit('input_vat_paid', vat),
        credit('input_vat_pending', vat),
        debit('input_ieps_paid', ieps),
        credit('input_ieps_pending', ieps),
    ]);
}
const outflowPostings = (amount, isVoucher) => balance([debit(isVoucher ? 'cash_voucher' : 'cash_expense', amount), credit('cash', amount)]);
exports.outflowPostings = outflowPostings;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function shortDate(date) {
    const [year, month, day] = date.split('-').map(Number);
    return `${MONTHS[month - 1]} ${day} ${String(year).slice(2)}`;
}
function addDays(date, days) {
    const value = new Date(`${date}T12:00:00Z`);
    value.setUTCDate(value.getUTCDate() + days);
    return value.toISOString().slice(0, 10);
}
function mondayOf(date) {
    const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
    return addDays(date, -((weekday + 6) % 7));
}
function groupKey(document, grouping) {
    switch (grouping) {
        case 'day':
            return document.date;
        case 'week':
            return mondayOf(document.date);
        case 'month':
            return 'month';
        case 'due_date':
            return document.due_date ?? document.date;
        case 'payment':
            return `${document.date}|${document.payment_key ?? document.source_id}`;
        default:
            return document.source_id;
    }
}
function planEntries(documents, rule) {
    const groups = new Map();
    for (const document of documents) {
        if (!document.postings.length)
            continue;
        const key = `${document.date.slice(0, 7)}|${groupKey(document, rule.grouping)}`;
        const group = groups.get(key);
        if (group)
            group.push(document);
        else
            groups.set(key, [document]);
    }
    return [...groups.entries()]
        .map(([key, group]) => {
        const sorted = [...group].sort((a, b) => a.date.localeCompare(b.date) || a.folio.localeCompare(b.folio));
        const date = sorted[sorted.length - 1].date;
        return { key, rule, date, concept: buildConcept(rule, date, sorted), documents: sorted };
    })
        .sort((a, b) => a.date.localeCompare(b.date) || a.key.localeCompare(b.key));
}
function buildConcept(rule, date, documents) {
    const first = documents[0];
    const names = new Set(documents.map((document) => document.name));
    const span = first.date === date ? shortDate(date) : `${shortDate(first.date)} AL ${shortDate(date)}`;
    return rule.concept
        .replace(/\{fecha\}/g, span)
        .replace(/\{vencimiento\}/g, shortDate(first.due_date ?? date))
        .replace(/\{nombre\}/g, names.size === 1 ? first.name : `${first.name} Y ${names.size - 1} MÁS`)
        .replace(/\{folio\}/g, documents.length === 1 ? first.folio : `${first.folio} Y ${documents.length - 1} MÁS`)
        .toUpperCase()
        .slice(0, 200);
}
function buildLines(entry) {
    const lines = entry.documents.flatMap((document) => document.postings.map((posting) => ({
        concept: posting.concept,
        party: posting.concept === 'customers' || posting.concept === 'vendors' ? document.party : null,
        reference: (document.invoice_folio || document.folio).slice(0, 60),
        description: document.name.slice(0, 200),
        debit: posting.debit,
        credit: posting.credit,
        billing_branch_id: document.billing_branch_id,
    })));
    if (entry.rule.detail === 'document')
        return lines;
    const merged = new Map();
    for (const line of lines) {
        const side = line.debit ? 'debit' : 'credit';
        const key = [line.concept, line.party?.id ?? '', line.billing_branch_id ?? '', side].join('|');
        const current = merged.get(key);
        if (current) {
            current.debit = (0, exports.round2)(current.debit + line.debit);
            current.credit = (0, exports.round2)(current.credit + line.credit);
        }
        else {
            merged.set(key, { ...line, reference: null, description: line.party?.name ?? null });
        }
    }
    return [...merged.values()].sort((a, b) => Number(b.debit > 0) - Number(a.debit > 0));
}
function totals(lines) {
    return {
        debit: (0, exports.round2)(lines.reduce((sum, line) => sum + Number(line.debit || 0), 0)),
        credit: (0, exports.round2)(lines.reduce((sum, line) => sum + Number(line.credit || 0), 0)),
    };
}
//# sourceMappingURL=ledger-postings.util.js.map