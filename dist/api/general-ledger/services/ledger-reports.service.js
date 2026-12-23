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
exports.LedgerReportsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const excel_export_util_1 = require("../../../common/utils/excel-export.util");
const ledger_account_entity_1 = require("../../../entities/general-ledger/ledger-account.entity");
const income_statement_util_1 = require("../utils/income-statement.util");
const ledger_balances_util_1 = require("../utils/ledger-balances.util");
const ledger_postings_util_1 = require("../utils/ledger-postings.util");
const ledger_setup_service_1 = require("./ledger-setup.service");
const MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
let LedgerReportsService = class LedgerReportsService {
    dataSource;
    setup;
    constructor(dataSource, setup) {
        this.dataSource = dataSource;
        this.setup = setup;
    }
    async incomeStatement(tenantId, query) {
        await this.setup.assertFiscal(tenantId, query.fiscal_configuration_id);
        const [lines, previous, months] = await Promise.all([
            this.statementLines(query, query.year),
            this.statementLines(query, query.year - 1),
            this.monthStatus(query),
        ]);
        return { year: query.year, lines, previous_year: previous.filter((line) => line.kind !== 'account'), months };
    }
    async exportStatement(tenantId, query) {
        const fiscal = await this.setup.assertFiscal(tenantId, query.fiscal_configuration_id);
        const lines = await this.statementLines(query, query.year);
        const columns = [
            { header: 'Cuenta', key: 'code', width: 16 },
            { header: 'Concepto', key: 'label', width: 40 },
            ...MONTHS.map((month, index) => ({ header: month, key: `m${index}`, width: 14, type: 'currency' })),
            { header: 'Total', key: 'total', width: 16, type: 'currency' },
        ];
        const buffer = await (0, excel_export_util_1.buildStyledExcelBuffer)({
            sheetName: 'Estado de resultados',
            title: 'Estado de resultados',
            subtitle: (0, excel_export_util_1.buildExportSubtitle)([
                `${fiscal.razon_social} · ${fiscal.rfc}`,
                `Año ${query.year}`,
                query.drafts === '1' ? 'Incluye borradores' : 'Solo pólizas contabilizadas',
            ]),
            columns,
            rows: lines.map((line) => ({
                code: line.code ?? '',
                label: line.kind === 'account' ? `    ${line.label}` : line.label.toUpperCase(),
                ...Object.fromEntries(line.months.map((value, index) => [`m${index}`, value])),
                total: line.months.reduce((sum, value) => sum + value, 0),
            })),
        });
        return { buffer, filename: `estado-de-resultados-${query.year}.xlsx` };
    }
    async trialBalance(tenantId, query) {
        await this.setup.assertFiscal(tenantId, query.fiscal_configuration_id);
        const { accounts, balances, drafts } = await this.loadBalances(query);
        return { ...(0, ledger_balances_util_1.buildTrialBalance)(accounts, balances), drafts };
    }
    async balanceSheet(tenantId, query) {
        await this.setup.assertFiscal(tenantId, query.fiscal_configuration_id);
        const { accounts, balances, drafts } = await this.loadBalances(query);
        return { ...(0, ledger_balances_util_1.buildBalanceSheet)(accounts, balances), drafts };
    }
    async exportTrialBalance(tenantId, query) {
        const fiscal = await this.setup.assertFiscal(tenantId, query.fiscal_configuration_id);
        const trial = await this.trialBalance(tenantId, query);
        const buffer = await (0, excel_export_util_1.buildStyledExcelBuffer)({
            sheetName: 'Balanza',
            title: 'Balanza de comprobación',
            subtitle: reportSubtitle(fiscal, monthRange(query), query),
            columns: [
                { header: 'Cuenta', key: 'code', width: 20 },
                { header: 'Nombre', key: 'name', width: 44 },
                { header: 'Naturaleza', key: 'nature', width: 13 },
                { header: 'Saldo inicial', key: 'opening', width: 17, type: 'currency' },
                { header: 'Cargos', key: 'debit', width: 17, type: 'currency' },
                { header: 'Abonos', key: 'credit', width: 17, type: 'currency' },
                { header: 'Saldo final', key: 'closing', width: 17, type: 'currency' },
            ],
            rows: [
                ...trial.rows.map((row) => ({
                    ...row,
                    name: `${'    '.repeat(row.level)}${row.name}`,
                    nature: row.nature === 'debit' ? 'Deudora' : 'Acreedora',
                })),
                { name: 'SUMAS DE CARGOS Y ABONOS', debit: trial.debit, credit: trial.credit },
            ],
        });
        return { buffer, filename: `balanza-${query.year}-${pad(query.to_month)}.xlsx` };
    }
    async exportBalanceSheet(tenantId, query) {
        const fiscal = await this.setup.assertFiscal(tenantId, query.fiscal_configuration_id);
        const sheet = await this.balanceSheet(tenantId, query);
        const group = (keys) => sheet.groups
            .filter((item) => keys.some((key) => item.key.endsWith(key)))
            .flatMap((item) => [
            { name: item.label.toUpperCase(), amount: item.total },
            ...item.lines.map((line) => ({ ...line, name: `${'    '.repeat(line.level + 1)}${line.name}` })),
        ]);
        const buffer = await (0, excel_export_util_1.buildStyledExcelBuffer)({
            sheetName: 'Balance general',
            title: 'Balance general',
            subtitle: reportSubtitle(fiscal, `Al cierre de ${MONTHS[query.to_month - 1]} ${query.year}`, query),
            columns: [
                { header: 'Cuenta', key: 'code', width: 20 },
                { header: 'Concepto', key: 'name', width: 52 },
                { header: 'Importe', key: 'amount', width: 18, type: 'currency' },
            ],
            rows: [
                ...group(['assets']),
                { name: 'TOTAL ACTIVO', amount: sheet.assets },
                ...group(['liabilities', 'equity']),
                { name: 'TOTAL PASIVO Y CAPITAL', amount: (0, ledger_postings_util_1.round2)(sheet.liabilities + sheet.equity) },
            ],
        });
        return { buffer, filename: `balance-general-${query.year}-${pad(query.to_month)}.xlsx` };
    }
    async vat(tenantId, query) {
        const { accounts } = await this.setup.requireSettings(tenantId, query.fiscal_configuration_id);
        const id = (concept) => accounts[concept] ?? '';
        const pending = [id('output_vat_pending'), id('input_vat_pending')];
        const rows = await this.dataSource.query(`SELECT e.period,
              SUM(CASE WHEN l.account_id = ? THEN l.credit - l.debit ELSE 0 END) AS collected,
              SUM(CASE WHEN l.account_id = ? THEN l.debit - l.credit ELSE 0 END) AS paid,
              MAX(l.account_id IN (?)) AS has_pending
       FROM gl_entries e JOIN gl_entry_lines l ON l.entry_id = e.id
       WHERE e.fiscal_configuration_id = ? AND e.period BETWEEN ? AND ? AND e.status IN (?) AND l.account_id IN (?)
       GROUP BY e.id, e.period`, [
            id('output_vat_collected'),
            id('input_vat_paid'),
            pending,
            query.fiscal_configuration_id,
            `${query.year}-01`,
            `${query.year}-12`,
            statuses(query),
            [id('output_vat_collected'), id('input_vat_paid'), ...pending],
        ]);
        const months = (0, ledger_balances_util_1.buildVatMonths)(query.year, rows.map((row) => ({
            period: row.period,
            collected: Number(row.collected),
            paid: Number(row.paid),
            has_pending: Number(row.has_pending) === 1,
        })));
        return {
            year: query.year,
            months,
            accounts: { collected: id('output_vat_collected'), paid: id('input_vat_paid') },
            drafts: await this.draftCount(query.fiscal_configuration_id, `${query.year}-12`, `${query.year}-01`),
        };
    }
    async accountMovements(tenantId, accountId, query) {
        const accounts = await this.setup.listAccounts(tenantId, query.fiscal_configuration_id);
        const account = accounts.find((item) => item.id === accountId);
        if (!account)
            throw new common_1.NotFoundException('No se encontró la cuenta');
        const ids = [accountId];
        for (let index = 0; index < ids.length; index++) {
            ids.push(...accounts.filter((item) => item.parent_id === ids[index] && !ids.includes(item.id)).map((item) => item.id));
        }
        const from = `
      FROM gl_entry_lines l
      JOIN gl_entries e ON e.id = l.entry_id
      JOIN gl_accounts a ON a.id = l.account_id
      WHERE a.id IN (?) AND e.status IN (?) AND e.period`;
        const params = [ids, statuses(query), `${query.year}-${pad(query.from_month)}`, `${query.year}-${pad(query.to_month)}`];
        const since = isResult(account.type) ? `${query.year}-01` : '0000-00';
        const [rows, [sum], [before]] = await Promise.all([
            this.dataSource.query(`SELECT e.id AS entry_id, e.date, e.type, e.number, e.status, e.concept, a.code AS account_code,
                a.name AS account_name, l.reference, l.description, l.debit, l.credit
         ${from} BETWEEN ? AND ? ORDER BY e.date, e.type, e.number, e.id, l.line_number LIMIT 500`, params),
            this.dataSource.query(`SELECT COUNT(*) AS total, SUM(l.debit) AS debit, SUM(l.credit) AS credit ${from} BETWEEN ? AND ?`, params),
            this.dataSource.query(`SELECT SUM(l.debit - l.credit) AS net ${from} >= ? AND e.period < ?`, [
                ids,
                statuses(query),
                since,
                params[2],
            ]),
        ]);
        const sign = account.nature === 'debit' ? 1 : -1;
        const opening = (0, ledger_postings_util_1.round2)(Number(before.net ?? 0) * sign);
        const debit = Number(sum.debit ?? 0);
        const credit = Number(sum.credit ?? 0);
        let balance = opening;
        return {
            account: { id: account.id, code: account.code, name: account.name, nature: account.nature },
            total: Number(sum.total),
            opening,
            debit,
            credit,
            closing: (0, ledger_postings_util_1.round2)(opening + (debit - credit) * sign),
            data: rows.map((row) => {
                balance = (0, ledger_postings_util_1.round2)(balance + (Number(row.debit) - Number(row.credit)) * sign);
                return { ...row, debit: Number(row.debit), credit: Number(row.credit), balance };
            }),
        };
    }
    async loadBalances(query) {
        const from = `${query.year}-${pad(query.from_month)}`;
        const to = `${query.year}-${pad(query.to_month)}`;
        const start = `${query.year}-01`;
        const result = "a.type IN ('income', 'cost', 'expense')";
        const [accounts, rows, drafts] = await Promise.all([
            this.dataSource.getRepository(ledger_account_entity_1.LedgerAccount).findBy({ fiscal_configuration_id: query.fiscal_configuration_id }),
            this.dataSource.query(`SELECT l.account_id,
                SUM(CASE WHEN e.period < ? AND NOT (${result} AND e.period < ?) THEN l.debit - l.credit ELSE 0 END) AS opening,
                SUM(CASE WHEN ${result} AND e.period < ? THEN l.debit - l.credit ELSE 0 END) AS prior_result,
                SUM(CASE WHEN e.period >= ? THEN l.debit ELSE 0 END) AS debit,
                SUM(CASE WHEN e.period >= ? THEN l.credit ELSE 0 END) AS credit
         FROM gl_entries e
         JOIN gl_entry_lines l ON l.entry_id = e.id
         JOIN gl_accounts a ON a.id = l.account_id
         WHERE e.fiscal_configuration_id = ? AND e.period <= ? AND e.status IN (?)
         GROUP BY l.account_id`, [from, start, start, from, from, query.fiscal_configuration_id, to, statuses(query)]),
            this.draftCount(query.fiscal_configuration_id, to),
        ]);
        const balances = rows.map((row) => ({
            account_id: row.account_id,
            opening: Number(row.opening),
            debit: Number(row.debit),
            credit: Number(row.credit),
            prior_result: Number(row.prior_result),
        }));
        return { accounts, balances, drafts };
    }
    async draftCount(fiscalId, to, from = '0000-00') {
        const [row] = await this.dataSource.query("SELECT COUNT(*) AS total FROM gl_entries WHERE fiscal_configuration_id = ? AND period BETWEEN ? AND ? AND status = 'draft'", [fiscalId, from, to]);
        return Number(row.total);
    }
    async statementLines(query, year) {
        const rows = await this.dataSource.query(`SELECT a.id, a.code, a.name, a.statement_section, e.period, SUM(l.debit - l.credit) AS net
       FROM gl_entries e
       JOIN gl_entry_lines l ON l.entry_id = e.id
       JOIN gl_accounts a ON a.id = l.account_id
       WHERE e.fiscal_configuration_id = ? AND e.period BETWEEN ? AND ? AND e.status IN (?)
         AND a.statement_section IS NOT NULL
       GROUP BY a.id, a.code, a.name, a.statement_section, e.period`, [query.fiscal_configuration_id, `${year}-01`, `${year}-12`, statuses(query)]);
        const accounts = new Map();
        for (const row of rows) {
            let account = accounts.get(row.id);
            if (!account) {
                account = {
                    account_id: row.id,
                    code: row.code,
                    name: row.name,
                    section: row.statement_section,
                    net_debit: Array(12).fill(0),
                };
                accounts.set(row.id, account);
            }
            account.net_debit[Number(String(row.period).slice(5)) - 1] = Number(row.net);
        }
        return (0, income_statement_util_1.buildIncomeStatement)([...accounts.values()]);
    }
    async monthStatus(query) {
        const params = [query.fiscal_configuration_id, `${query.year}-01`, `${query.year}-12`];
        const [entries, closed] = await Promise.all([
            this.dataSource.query(`SELECT period, SUM(status = 'draft') AS drafts, SUM(status = 'posted') AS posted
         FROM gl_entries WHERE fiscal_configuration_id = ? AND period BETWEEN ? AND ? GROUP BY period`, params),
            this.dataSource.query('SELECT period FROM gl_periods WHERE fiscal_configuration_id = ? AND period BETWEEN ? AND ?', params),
        ]);
        return Array.from({ length: 12 }, (_, index) => {
            const period = `${query.year}-${String(index + 1).padStart(2, '0')}`;
            const row = entries.find((item) => item.period === period);
            return {
                period,
                drafts: Number(row?.drafts ?? 0),
                posted: Number(row?.posted ?? 0),
                closed: closed.some((item) => item.period === period),
            };
        });
    }
};
exports.LedgerReportsService = LedgerReportsService;
exports.LedgerReportsService = LedgerReportsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        ledger_setup_service_1.LedgerSetupService])
], LedgerReportsService);
const statuses = (query) => (query.drafts === '1' ? ['posted', 'draft'] : ['posted']);
const pad = (month) => String(month).padStart(2, '0');
const isResult = (type) => ['income', 'cost', 'expense'].includes(type);
const monthRange = (query) => `${query.from_month === query.to_month ? '' : `${MONTHS[query.from_month - 1]} a `}${MONTHS[query.to_month - 1]} ${query.year}`;
const reportSubtitle = (fiscal, period, query) => (0, excel_export_util_1.buildExportSubtitle)([
    `${fiscal.razon_social} · ${fiscal.rfc}`,
    period,
    query.drafts === '1' ? 'Incluye borradores' : 'Solo pólizas contabilizadas',
]);
//# sourceMappingURL=ledger-reports.service.js.map