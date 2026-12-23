"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.shiftDifferenceLabel = shiftDifferenceLabel;
exports.buildDailyShiftTicketLines = buildDailyShiftTicketLines;
exports.buildPartialShiftTicketLines = buildPartialShiftTicketLines;
const escpos_util_1 = require("../../sales-orders/utils/escpos.util");
const direct_sale_corte_ticket_util_1 = require("./direct-sale-corte-ticket.util");
function money(value) {
    const amount = Number(value) || 0;
    const text = Math.abs(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return `${amount < -0.004 ? '-' : ''}$${text}`;
}
function usd(value) {
    return `USD ${(Number(value) || 0).toFixed(2)}`;
}
function mixed(mxn, dollars) {
    return Math.abs(Number(dollars) || 0) > 0.004 ? `${money(mxn)} + ${usd(dollars)}` : money(mxn);
}
function row(label, value) {
    return (0, escpos_util_1.compactMoneyLine)(label, value).split('\n').map((line) => `!N!${line}`).join('\n');
}
function userName(user) {
    return [user?.first_name, user?.last_name].filter(Boolean).join(' ').trim();
}
function shiftDifferenceLabel(mxn, dollars, rate) {
    const label = (value, text) => Math.abs(value) < 0.005 ? '' : `${value > 0 ? 'Sobra' : 'Falta'} ${text}`;
    const pesos = Math.round(((Number(mxn) || 0) + (Number(dollars) || 0) * (rate ?? 0)) * 100) / 100;
    const loose = rate ? 0 : Number(dollars) || 0;
    return [label(pesos, money(Math.abs(pesos))), label(loose, usd(Math.abs(loose)))].filter(Boolean).join(' / ') || 'Cuadra';
}
function heading(title, detail) {
    const branch = detail.billing_branch?.display_name?.trim();
    return [
        `!CB!${title}`,
        `!C!${detail.shift_date ? (0, direct_sale_corte_ticket_util_1.formatCorteDate)(detail.shift_date) : ''}`,
        ...(branch ? (0, escpos_util_1.wrapLines)(branch).map((line) => `!C!${line}`) : []),
    ];
}
const sum = (rows, key) => Math.round(rows.reduce((total, item) => total + (Number(item[key]) || 0), 0) * 100) / 100;
function entryLines(entries) {
    return entries.flatMap((entry) => {
        const label = [entry.folio || '-', (0, direct_sale_corte_ticket_util_1.formatCorteTime)(entry.at), entry.kind === 'advance' ? 'Anticipo' : '', entry.method_label ?? '']
            .filter(Boolean)
            .join(' ');
        const hasCash = Math.abs(entry.cash_mxn) > 0.004 || Math.abs(entry.cash_usd) > 0.004;
        const partial = hasCash && Math.abs(entry.cash_mxn - entry.total_mxn) > 0.004;
        return [row(label, money(entry.total_mxn)), ...(partial ? [`!N!   en efectivo ${entry.cash_mxn ? mixed(entry.cash_mxn, entry.cash_usd) : usd(entry.cash_usd)}`] : [])];
    });
}
function entryTotals(label, entries) {
    return [
        row(`${label} (${entries.length}):`, money(sum(entries, 'total_mxn'))),
        row('En efectivo:', mixed(sum(entries, 'cash_mxn'), sum(entries, 'cash_usd'))),
    ];
}
function outflowLines(outflows) {
    return outflows.map((outflow) => row(`${outflow.reason_label}: ${outflow.comment ?? ''}`.trim(), outflow.currency === 'USD' ? usd(outflow.amount) : money(outflow.amount)));
}
function dailySalesLines(detail) {
    const segments = detail.segments.filter((segment) => segment.entries.length);
    const all = segments.flatMap((segment) => segment.entries);
    if (!all.length)
        return ['', '!N!VENTAS DEL CORTE', '!N!Sin ventas cobradas'];
    const lines = ['', row('VENTAS DEL CORTE', 'TOTAL')];
    for (const segment of segments) {
        if (detail.partial_shifts.length) {
            lines.push(segment.partial_number == null ? '!N!-- Despues del ultimo parcial' : `!N!-- Parcial ${segment.partial_number}`);
        }
        lines.push(...entryLines(segment.entries));
    }
    return [...lines, '', ...entryTotals('TOTAL', all)];
}
const SIGNATURES = ['', '', '!C!______________________', '!C!Entrega', '', '', '!C!______________________', '!C!Recibe'];
function buildDailyShiftTicketLines(detail) {
    const { cash_balance: cash, cash_drawer: drawer, closing_summary: closing, usd_exchange_rate: rate } = detail;
    const cashier = userName(detail.terminal_user);
    const sales = detail.segments.flatMap((segment) => segment.entries).filter((entry) => entry.kind === 'sale');
    const lines = [
        ...heading(closing ? 'CORTE DEL DIA' : 'CORTE DEL DIA (ABIERTO)', detail),
        `!C!${(0, direct_sale_corte_ticket_util_1.formatCorteTime)(detail.created_at)} a ${detail.closed_at ? (0, direct_sale_corte_ticket_util_1.formatCorteTime)(detail.closed_at) : 'abierto'}`,
        ...(cashier ? (0, escpos_util_1.wrapLines)(`Caja: ${cashier}`).map((line) => `!C!${line}`) : []),
        '',
        row('Ventas cobradas:', String(sales.length)),
        row('Total vendido:', money(sum(sales, 'total_mxn'))),
        '',
        '!N!EFECTIVO (SIN FONDO)',
        row('Entro:', mixed(cash.collected_mxn, cash.collected_usd)),
        row('- Parciales:', mixed(cash.removed_mxn, cash.removed_usd)),
        row('- Salidas:', mixed(cash.outflow_mxn, cash.outflow_usd)),
        row('= Saldo:', mixed(cash.mxn, cash.usd)),
    ];
    if (rate)
        lines.push(row(`Saldo en pesos (TC ${rate}):`, money(cash.total_in_mxn)));
    if (closing) {
        const closedMxn = (Number(drawer.expected_cash_mxn) || 0) - detail.opening_fund.mxn;
        const closedUsd = (Number(drawer.expected_cash_usd) || 0) - detail.opening_fund.usd;
        if (Math.abs(closedMxn - cash.mxn) > 0.02 || Math.abs(closedUsd - cash.usd) > 0.02) {
            lines.push(row('Saldo al cerrar:', mixed(closedMxn, closedUsd)), '!N!(hoy el sistema calcula otro saldo)');
        }
        lines.push('', row('Se entrega:', mixed(closing.delivered_mxn, closing.delivered_usd)));
        if (rate && Math.abs(closing.delivered_usd) > 0.004) {
            lines.push(row('Se entrega en pesos:', money(closing.delivered_in_mxn)));
        }
        lines.push(row('DIFERENCIA:', shiftDifferenceLabel(drawer.cash_difference_mxn, drawer.cash_difference_usd, rate)));
    }
    lines.push(row('Fondo (se queda en caja):', mixed(detail.opening_fund.mxn, detail.opening_fund.usd)), '', '!N!OTROS COBROS', row('Transferencia:', money(drawer.collected_transfer_mxn)), row('Tarjeta:', money(drawer.collected_card_mxn)), row('Cheque:', mixed(drawer.collected_check_mxn, drawer.collected_check_usd)), row('Credito:', money(drawer.collected_credit_mxn)));
    if (detail.abonos_totals.total_mxn > 0) {
        lines.push(row('Abonos a credito (aparte):', money(detail.abonos_totals.total_mxn)));
        const { cash_mxn: cashMxn = 0, cash_usd: cashUsd = 0 } = detail.abonos_totals;
        if (cashMxn > 0 || cashUsd > 0)
            lines.push(row('  en efectivo:', cashMxn ? mixed(cashMxn, cashUsd) : usd(cashUsd)));
    }
    if (detail.partial_shifts.length) {
        lines.push('', '!N!CORTES PARCIALES');
        for (const partial of detail.partial_shifts) {
            lines.push(row(`#${partial.partial_number}  ${(0, direct_sale_corte_ticket_util_1.formatCorteTime)(partial.created_at)}`, mixed(partial.total_mxn, partial.total_usd)));
        }
    }
    if (detail.outflows.length) {
        lines.push('', '!N!SALIDAS DE DINERO', ...outflowLines(detail.outflows));
    }
    lines.push(...dailySalesLines(detail));
    if (detail.abonos.length) {
        lines.push('', '!N!ABONOS A CREDITO (APARTE)', ...entryLines(detail.abonos));
    }
    return [...lines, ...SIGNATURES];
}
function buildPartialShiftTicketLines(detail, partialNumber) {
    const partial = detail.partial_shifts.find((item) => item.partial_number === partialNumber);
    if (!partial)
        return null;
    const cashier = userName(partial.performed_by_user) || userName(detail.terminal_user);
    const segment = detail.segments.find((item) => item.partial_number === partialNumber);
    const entries = segment?.entries ?? [];
    const lines = [
        ...heading(`CORTE PARCIAL ${partial.partial_number}`, detail),
        `!C!${(0, direct_sale_corte_ticket_util_1.formatCorteTime)(partial.created_at)}`,
        ...(cashier ? (0, escpos_util_1.wrapLines)(`Caja: ${cashier}`).map((line) => `!C!${line}`) : []),
        '',
        '!N!EFECTIVO RETIRADO',
    ];
    for (const item of partial.denominations ?? []) {
        const isUsd = item.currency === 'USD';
        lines.push(row(`${item.bill_count} x ${isUsd ? usd(item.denomination) : money(item.denomination)}`, isUsd ? usd(item.amount) : money(item.amount)));
    }
    lines.push(row('RETIRADO:', mixed(partial.total_mxn, partial.total_usd)));
    if (partial.total_in_mxn != null && partial.total_usd > 0) {
        lines.push(row(`En pesos (TC ${partial.usd_exchange_rate}):`, money(partial.total_in_mxn)));
    }
    if (entries.length) {
        lines.push('', row('VENTAS QUE CUBRE', 'TOTAL'), ...entryLines(entries), '', ...entryTotals('TOTAL', entries));
    }
    if (segment?.outflows.length) {
        lines.push('', '!N!SALIDAS DE DINERO', ...outflowLines(segment.outflows));
    }
    if (partial.notes?.trim()) {
        lines.push('', ...(0, escpos_util_1.wrapLines)(`Nota: ${partial.notes.trim()}`).map((line) => `!N!${line}`));
    }
    return [...lines, ...SIGNATURES];
}
//# sourceMappingURL=shift-ticket.util.js.map