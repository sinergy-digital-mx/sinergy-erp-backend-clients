"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SALES_ORDER_FOCUS = void 0;
exports.salesOrderFocusFilter = salesOrderFocusFilter;
exports.buildOperationStats = buildOperationStats;
exports.operationToday = operationToday;
exports.SALES_ORDER_FOCUS = ['today', 'late', 'missing', 'to_supply', 'in_desk', 'ready'];
const FINISHED = ['Surtida', 'Entregada', 'Entregada parcial', 'No entregada', 'Cancelada'];
const STATUS_BY_FOCUS = {
    missing: ['Creada'],
    to_supply: ['Reservada'],
    in_desk: ['En Selección'],
    ready: ['Lista para entrega', 'Lista para envío', 'En cola', 'En Camino', 'En camión'],
};
function salesOrderFocusFilter(focus, today, alias = 'so') {
    const statuses = STATUS_BY_FOCUS[focus];
    if (statuses) {
        return { sql: `${alias}.general_status IN (:...focusStatuses)`, params: { focusStatuses: statuses } };
    }
    const operator = focus === 'late' ? '<' : '=';
    return {
        sql: `${alias}.general_status NOT IN (:...focusFinished) AND ${alias}.expected_delivery_date ${operator} :focusToday`,
        params: { focusFinished: FINISHED, focusToday: today },
    };
}
function buildOperationStats(rows) {
    const stats = { today: 0, late: 0, missing: 0, to_supply: 0, in_desk: 0, ready: 0 };
    for (const row of rows) {
        const status = row.general_status ?? '';
        const count = Number(row.cnt) || 0;
        for (const [focus, statuses] of Object.entries(STATUS_BY_FOCUS)) {
            if (statuses.includes(status))
                stats[focus] += count;
        }
        if (FINISHED.includes(status))
            continue;
        if (Number(row.is_today))
            stats.today += count;
        if (Number(row.is_late))
            stats.late += count;
    }
    return stats;
}
function operationToday(now = new Date()) {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Tijuana' }).format(now);
}
//# sourceMappingURL=sales-order-operation-stats.util.js.map