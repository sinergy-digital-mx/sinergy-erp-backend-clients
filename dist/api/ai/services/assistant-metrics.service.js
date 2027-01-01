"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AssistantMetricsService = exports.CHART_GROUPS = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const assistant_chart_util_1 = require("../utils/assistant-chart.util");
const agent_loop_service_1 = require("./agent-loop.service");
exports.CHART_GROUPS = ['day', 'week', 'month', 'branch', 'status', 'seller', 'customer', 'product'];
const GROUP_TITLES = {
    day: 'por día',
    week: 'por semana',
    month: 'por mes',
    branch: 'por sucursal',
    status: 'por estatus',
    seller: 'por vendedor',
    customer: 'por cliente',
    product: 'por producto',
};
const LOCAL_DATE = `DATE(CONVERT_TZ(so.created_at, '+00:00', 'America/Tijuana'))`;
const NOT_CANCELED = `so.general_status <> 'Cancelada'`;
const CUSTOMER_NAME = `COALESCE(NULLIF(c.fiscal_razon_social, ''), NULLIF(CONCAT_WS(' ', c.name, c.lastname), ''), 'Sin nombre')`;
const REAL_CUSTOMER = `c.id IS NOT NULL
  AND COALESCE(c.name, '') NOT LIKE 'publico en general%' AND COALESCE(c.fiscal_razon_social, '') NOT LIKE 'publico en general%'
  AND COALESCE(c.name, '') NOT LIKE 'público en general%' AND COALESCE(c.fiscal_razon_social, '') NOT LIKE 'público en general%'`;
let AssistantMetricsService = class AssistantMetricsService {
    dataSource;
    constructor(dataSource) {
        this.dataSource = dataSource;
    }
    async salesChart(tenantId, input) {
        const range = readRange(input);
        if (!range)
            return { content: { error: 'Fechas inválidas (AAAA-MM-DD, la primera antes que la segunda)' } };
        const { from, to } = range;
        const group = exports.CHART_GROUPS.find((item) => item === input.group_by);
        if (!group)
            return { content: { error: `group_by debe ser uno de: ${exports.CHART_GROUPS.join(', ')}` } };
        const measure = input.measure === 'total' ? 'total' : 'orders';
        const byCurrency = await this.dataSource.query(`SELECT COALESCE(so.currency, 'MXN') AS currency, COUNT(*) AS orders, SUM(so.total) AS total
         FROM inv_s_sales_orders so
        WHERE so.tenant_id = ? AND ${NOT_CANCELED} AND ${LOCAL_DATE} BETWEEN ? AND ?
        GROUP BY COALESCE(so.currency, 'MXN') ORDER BY orders DESC`, [tenantId, from, to]);
        const wanted = String(input.currency ?? '').trim().toUpperCase();
        const currency = measure === 'total' ? (/^[A-Z]{3}$/.test(wanted) ? wanted : byCurrency[0]?.currency ?? 'MXN') : null;
        const where = ['so.tenant_id = ?', `${LOCAL_DATE} BETWEEN ? AND ?`];
        const params = [tenantId, from, to];
        if (group !== 'status')
            where.push(NOT_CANCELED);
        if (currency) {
            where.push(`COALESCE(so.currency, 'MXN') = ?`);
            params.push(currency);
        }
        const filter = where.join(' AND ');
        const value = measure === 'total' ? 'SUM(so.total)' : 'COUNT(*)';
        const notes = [];
        let title = `${measure === 'total' ? 'Ventas' : 'Órdenes'} ${GROUP_TITLES[group]}`;
        let kind = 'bars';
        let points;
        if (group === 'day' || group === 'week' || group === 'month') {
            const bucket = (0, assistant_chart_util_1.fitBucket)(from, to, group);
            const rows = await this.dataSource.query(`SELECT DATE_FORMAT(${LOCAL_DATE}, '%Y-%m-%d') AS day, ${value} AS value
           FROM inv_s_sales_orders so WHERE ${filter} GROUP BY day`, params);
            points = (0, assistant_chart_util_1.timePoints)(rows, from, to, bucket);
            title = `${measure === 'total' ? 'Ventas' : 'Órdenes'} ${GROUP_TITLES[bucket]}`;
            kind = 'columns';
        }
        else {
            const rows = await this.groupedRows(group, filter, params, value, measure, tenantId);
            const top = (0, assistant_chart_util_1.topPoints)(rows);
            points = top.points;
            if (top.hidden)
                notes.push(`Se muestran los 10 mayores de ${rows.length}.`);
            if (group === 'product' && measure === 'total')
                notes.push('Importe de los renglones, sin impuestos.');
        }
        const others = currency ? byCurrency.filter((row) => row.currency !== currency) : [];
        for (const row of others)
            notes.push(`Aparte hay ${row.orders} órdenes en ${row.currency}.`);
        if (!points.some((point) => point.value > 0)) {
            return { content: { date_from: from, date_to: to, points: [], note: 'Sin órdenes en ese periodo; no se muestra gráfica.' } };
        }
        const chart = {
            type: 'chart',
            kind,
            title,
            subtitle: `${(0, assistant_chart_util_1.rangeLabel)(from, to)}${currency ? ` · ${currency}` : ''}`,
            format: measure === 'total' ? 'money' : 'number',
            currency,
            points,
            note: notes.join(' ') || null,
        };
        return {
            content: {
                shown: 'La pantalla ya muestra la gráfica; no repitas todos los números.',
                title,
                date_from: from,
                date_to: to,
                currency,
                canceled_included: group === 'status',
                totals_by_currency: byCurrency.map((row) => ({ currency: row.currency, orders: Number(row.orders), total: (0, assistant_chart_util_1.round2)(Number(row.total)) })),
                points: points.map(({ label, value: amount }) => ({ label, value: amount })),
                note: chart.note,
            },
            action: chart,
        };
    }
    async groupedRows(group, filter, params, value, measure, tenantId) {
        switch (group) {
            case 'status':
                return this.dataSource.query(`SELECT so.general_status AS label, ${value} AS value FROM inv_s_sales_orders so WHERE ${filter} GROUP BY so.general_status`, params);
            case 'branch': {
                const rows = await this.dataSource.query(`SELECT COALESCE(bb.code, 'Sin sucursal') AS name, MAX(f.razon_social) AS company, ${value} AS value
             FROM inv_s_sales_orders so
             LEFT JOIN billing_branches bb ON bb.id = so.billing_branch_id
             LEFT JOIN fiscal_configurations f ON f.id = bb.fiscal_configuration_id
            WHERE ${filter} GROUP BY bb.id, bb.code`, params);
                return (0, assistant_chart_util_1.disambiguate)(rows);
            }
            case 'seller':
                return this.dataSource.query(`SELECT COALESCE(NULLIF(CONCAT_WS(' ', MAX(u.first_name), MAX(u.last_name)), ''), 'Sin vendedor') AS label, ${value} AS value
             FROM inv_s_sales_orders so
             LEFT JOIN users u ON u.id = COALESCE(so.seller_user_id, so.created_by) AND u.tenant_id = so.tenant_id
            WHERE ${filter} GROUP BY u.id`, params);
            case 'customer':
                return this.dataSource.query(`SELECT MAX(${CUSTOMER_NAME}) AS label, ${value} AS value
             FROM inv_s_sales_orders so
             JOIN customers c ON c.id = so.customer_id AND c.tenant_id = so.tenant_id
            WHERE ${filter} AND ${REAL_CUSTOMER} GROUP BY c.id`, params);
            case 'product':
                return this.dataSource.query(`SELECT MAX(p.name) AS label,
                  ${measure === 'total' ? 'SUM(d.quantity * (d.unit_price - COALESCE(d.discount_unit, 0)))' : 'COUNT(DISTINCT so.id)'} AS value
             FROM inv_s_sales_orders so
             JOIN inv_s_sales_order_details d ON d.sales_order_id = so.id
             JOIN products p ON p.id = d.product_id AND p.tenant_id = ?
            WHERE ${filter} GROUP BY p.id`, [tenantId, ...params]);
        }
    }
    async customerMetrics(tenantId, input) {
        const range = readRange(input);
        if (!range)
            return { content: { error: 'Fechas inválidas (AAAA-MM-DD, la primera antes que la segunda)' } };
        const { from, to } = range;
        const [[registered], [buyers], branches] = await Promise.all([
            this.dataSource.query(`SELECT COUNT(*) AS total,
                SUM(DATE(CONVERT_TZ(c.created_at, '+00:00', 'America/Tijuana')) BETWEEN ? AND ?) AS added
           FROM customers c WHERE c.tenant_id = ? AND ${REAL_CUSTOMER}`, [from, to, tenantId]),
            this.dataSource.query(`SELECT COUNT(*) AS buyers, SUM(x.in_range > 1) AS repeat_buyers, SUM(x.first_day >= ?) AS first_time
           FROM (SELECT so.customer_id, MIN(${LOCAL_DATE}) AS first_day, SUM(${LOCAL_DATE} BETWEEN ? AND ?) AS in_range
                   FROM inv_s_sales_orders so
                   JOIN customers c ON c.id = so.customer_id AND c.tenant_id = so.tenant_id
                  WHERE so.tenant_id = ? AND ${NOT_CANCELED} AND ${REAL_CUSTOMER}
                  GROUP BY so.customer_id) x
          WHERE x.in_range > 0`, [from, from, to, tenantId]),
            this.dataSource.query(`SELECT COALESCE(bb.code, 'Sin sucursal') AS name, MAX(f.razon_social) AS company, COUNT(DISTINCT so.customer_id) AS value
           FROM inv_s_sales_orders so
           JOIN customers c ON c.id = so.customer_id AND c.tenant_id = so.tenant_id
           LEFT JOIN billing_branches bb ON bb.id = so.billing_branch_id
           LEFT JOIN fiscal_configurations f ON f.id = bb.fiscal_configuration_id
          WHERE so.tenant_id = ? AND ${NOT_CANCELED} AND ${REAL_CUSTOMER} AND ${LOCAL_DATE} BETWEEN ? AND ?
          GROUP BY bb.id, bb.code`, [tenantId, from, to]),
        ]);
        const rows = (0, assistant_chart_util_1.disambiguate)(branches);
        const top = (0, assistant_chart_util_1.topPoints)(rows, 15);
        return {
            content: {
                date_from: from,
                date_to: to,
                registered_customers: Number(registered?.total ?? 0),
                registered_in_period: Number(registered?.added ?? 0),
                customers_who_bought: Number(buyers?.buyers ?? 0),
                bought_more_than_once: Number(buyers?.repeat_buyers ?? 0),
                first_purchase_in_period: Number(buyers?.first_time ?? 0),
                buyers_by_branch: top.points,
                note: '«Por sucursal» es dónde compraron en el periodo; un cliente puede estar en varias, así que no se suman. No incluye ventas a público en general. registered_in_period también cuenta los clientes importados. La pantalla ya muestra la gráfica por sucursal.',
            },
            action: top.points.length
                ? {
                    type: 'chart',
                    kind: 'bars',
                    title: 'Clientes que compraron por sucursal',
                    subtitle: (0, assistant_chart_util_1.rangeLabel)(from, to),
                    format: 'number',
                    currency: null,
                    points: top.points,
                    note: 'Un cliente que compra en dos sucursales cuenta en las dos. Sin público en general.',
                }
                : undefined,
        };
    }
    async inactiveCustomers(tenantId, input) {
        const days = Math.min(Math.max(Math.round(Number(input.days)) || 30, 1), 1095);
        const rows = await this.dataSource.query(`SELECT MAX(${CUSTOMER_NAME}) AS customer, MAX(c.phone) AS phone, COUNT(*) AS orders,
              DATE_FORMAT(MAX(${LOCAL_DATE}), '%Y-%m-%d') AS last_order
         FROM inv_s_sales_orders so
         JOIN customers c ON c.id = so.customer_id AND c.tenant_id = so.tenant_id
        WHERE so.tenant_id = ? AND ${NOT_CANCELED} AND ${REAL_CUSTOMER}
        GROUP BY c.id
       HAVING MAX(${LOCAL_DATE}) < DATE_SUB(?, INTERVAL ${days} DAY)
        ORDER BY orders DESC, last_order DESC`, [tenantId, (0, agent_loop_service_1.todayInTijuana)().date]);
        return {
            content: {
                days,
                count: rows.length,
                customers: rows.slice(0, 20).map((row) => ({ ...row, orders: Number(row.orders) })),
                note: 'Ordenados por número de órdenes. Solo cuenta compras registradas en el sistema.',
            },
        };
    }
};
exports.AssistantMetricsService = AssistantMetricsService;
exports.AssistantMetricsService = AssistantMetricsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource])
], AssistantMetricsService);
function readRange(input) {
    const valid = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
    if (!valid(input.date_from) || !valid(input.date_to) || input.date_from > input.date_to)
        return null;
    const today = (0, agent_loop_service_1.todayInTijuana)().date;
    return { from: input.date_from, to: input.date_to > today && input.date_from <= today ? today : input.date_to };
}
//# sourceMappingURL=assistant-metrics.service.js.map