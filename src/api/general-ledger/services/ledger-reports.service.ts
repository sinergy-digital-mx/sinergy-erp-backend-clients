import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { buildExportSubtitle, buildStyledExcelBuffer, ExcelColumnDef } from '../../../common/utils/excel-export.util';
import type { FiscalConfiguration } from '../../../entities/billing/fiscal-configuration.entity';
import { LedgerAccount } from '../../../entities/general-ledger/ledger-account.entity';
import type { LedgerConcept } from '../general-ledger.constants';
import type { AccountMovementsDto, StatementQueryDto } from '../dto/general-ledger.dto';
import { buildIncomeStatement, StatementAccountRow, StatementLine } from '../utils/income-statement.util';
import {
  AccountBalance,
  buildBalanceSheet,
  buildTrialBalance,
  buildVatMonths,
} from '../utils/ledger-balances.util';
import { round2 } from '../utils/ledger-postings.util';
import { LedgerSetupService } from './ledger-setup.service';

const MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

@Injectable()
export class LedgerReportsService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly setup: LedgerSetupService,
  ) {}

  async incomeStatement(tenantId: string, query: StatementQueryDto) {
    await this.setup.assertFiscal(tenantId, query.fiscal_configuration_id);
    const [lines, previous, months] = await Promise.all([
      this.statementLines(query, query.year),
      this.statementLines(query, query.year - 1),
      this.monthStatus(query),
    ]);
    return { year: query.year, lines, previous_year: previous.filter((line) => line.kind !== 'account'), months };
  }

  async exportStatement(tenantId: string, query: StatementQueryDto) {
    const fiscal = await this.setup.assertFiscal(tenantId, query.fiscal_configuration_id);
    const lines = await this.statementLines(query, query.year);
    const columns: ExcelColumnDef[] = [
      { header: 'Cuenta', key: 'code', width: 16 },
      { header: 'Concepto', key: 'label', width: 40 },
      ...MONTHS.map((month, index): ExcelColumnDef => ({ header: month, key: `m${index}`, width: 14, type: 'currency' })),
      { header: 'Total', key: 'total', width: 16, type: 'currency' },
    ];
    const buffer = await buildStyledExcelBuffer({
      sheetName: 'Estado de resultados',
      title: 'Estado de resultados',
      subtitle: buildExportSubtitle([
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

  async trialBalance(tenantId: string, query: AccountMovementsDto) {
    await this.setup.assertFiscal(tenantId, query.fiscal_configuration_id);
    const { accounts, balances, drafts } = await this.loadBalances(query);
    return { ...buildTrialBalance(accounts, balances), drafts };
  }

  async balanceSheet(tenantId: string, query: AccountMovementsDto) {
    await this.setup.assertFiscal(tenantId, query.fiscal_configuration_id);
    const { accounts, balances, drafts } = await this.loadBalances(query);
    return { ...buildBalanceSheet(accounts, balances), drafts };
  }

  async exportTrialBalance(tenantId: string, query: AccountMovementsDto) {
    const fiscal = await this.setup.assertFiscal(tenantId, query.fiscal_configuration_id);
    const trial = await this.trialBalance(tenantId, query);
    const buffer = await buildStyledExcelBuffer({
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

  async exportBalanceSheet(tenantId: string, query: AccountMovementsDto) {
    const fiscal = await this.setup.assertFiscal(tenantId, query.fiscal_configuration_id);
    const sheet = await this.balanceSheet(tenantId, query);
    const group = (keys: string[]) =>
      sheet.groups
        .filter((item) => keys.some((key) => item.key.endsWith(key)))
        .flatMap((item) => [
          { name: item.label.toUpperCase(), amount: item.total },
          ...item.lines.map((line) => ({ ...line, name: `${'    '.repeat(line.level + 1)}${line.name}` })),
        ]);
    const buffer = await buildStyledExcelBuffer({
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
        { name: 'TOTAL PASIVO Y CAPITAL', amount: round2(sheet.liabilities + sheet.equity) },
      ],
    });
    return { buffer, filename: `balance-general-${query.year}-${pad(query.to_month)}.xlsx` };
  }

  /** IVA por mes con lo cobrado y lo pagado, según las cuentas elegidas en Configuración. */
  async vat(tenantId: string, query: StatementQueryDto) {
    const { accounts } = await this.setup.requireSettings(tenantId, query.fiscal_configuration_id);
    const id = (concept: LedgerConcept) => accounts[concept] ?? '';
    const pending = [id('output_vat_pending'), id('input_vat_pending')];
    const rows: Array<Record<string, any>> = await this.dataSource.query(
      `SELECT e.period,
              SUM(CASE WHEN l.account_id = ? THEN l.credit - l.debit ELSE 0 END) AS collected,
              SUM(CASE WHEN l.account_id = ? THEN l.debit - l.credit ELSE 0 END) AS paid,
              MAX(l.account_id IN (?)) AS has_pending
       FROM gl_entries e JOIN gl_entry_lines l ON l.entry_id = e.id
       WHERE e.fiscal_configuration_id = ? AND e.period BETWEEN ? AND ? AND e.status IN (?) AND l.account_id IN (?)
       GROUP BY e.id, e.period`,
      [
        id('output_vat_collected'),
        id('input_vat_paid'),
        pending,
        query.fiscal_configuration_id,
        `${query.year}-01`,
        `${query.year}-12`,
        statuses(query),
        [id('output_vat_collected'), id('input_vat_paid'), ...pending],
      ],
    );
    const months = buildVatMonths(
      query.year,
      rows.map((row) => ({
        period: row.period,
        collected: Number(row.collected),
        paid: Number(row.paid),
        has_pending: Number(row.has_pending) === 1,
      })),
    );
    return {
      year: query.year,
      months,
      accounts: { collected: id('output_vat_collected'), paid: id('input_vat_paid') },
      drafts: await this.draftCount(query.fiscal_configuration_id, `${query.year}-12`, `${query.year}-01`),
    };
  }

  /** Auxiliar: movimientos de una cuenta y todas sus subcuentas, con saldo inicial y acumulado. */
  async accountMovements(tenantId: string, accountId: string, query: AccountMovementsDto) {
    const accounts = await this.setup.listAccounts(tenantId, query.fiscal_configuration_id);
    const account = accounts.find((item) => item.id === accountId);
    if (!account) throw new NotFoundException('No se encontró la cuenta');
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
    // Las cuentas de resultados empiezan en cero cada año.
    const since = isResult(account.type) ? `${query.year}-01` : '0000-00';
    const [rows, [sum], [before]] = await Promise.all([
      this.dataSource.query(
        `SELECT e.id AS entry_id, e.date, e.type, e.number, e.status, e.concept, a.code AS account_code,
                a.name AS account_name, l.reference, l.description, l.debit, l.credit
         ${from} BETWEEN ? AND ? ORDER BY e.date, e.type, e.number, e.id, l.line_number LIMIT 500`,
        params,
      ),
      this.dataSource.query(
        `SELECT COUNT(*) AS total, SUM(l.debit) AS debit, SUM(l.credit) AS credit ${from} BETWEEN ? AND ?`,
        params,
      ),
      this.dataSource.query(`SELECT SUM(l.debit - l.credit) AS net ${from} >= ? AND e.period < ?`, [
        ids,
        statuses(query),
        since,
        params[2],
      ]),
    ]);
    const sign = account.nature === 'debit' ? 1 : -1;
    const opening = round2(Number(before.net ?? 0) * sign);
    const debit = Number(sum.debit ?? 0);
    const credit = Number(sum.credit ?? 0);
    let balance = opening;
    return {
      account: { id: account.id, code: account.code, name: account.name, nature: account.nature },
      total: Number(sum.total),
      opening,
      debit,
      credit,
      closing: round2(opening + (debit - credit) * sign),
      data: rows.map((row: Record<string, unknown>) => {
        balance = round2(balance + (Number(row.debit) - Number(row.credit)) * sign);
        return { ...row, debit: Number(row.debit), credit: Number(row.credit), balance };
      }),
    };
  }

  private async loadBalances(query: AccountMovementsDto) {
    const from = `${query.year}-${pad(query.from_month)}`;
    const to = `${query.year}-${pad(query.to_month)}`;
    const start = `${query.year}-01`;
    const result = "a.type IN ('income', 'cost', 'expense')";
    const [accounts, rows, drafts] = await Promise.all([
      this.dataSource.getRepository(LedgerAccount).findBy({ fiscal_configuration_id: query.fiscal_configuration_id }),
      this.dataSource.query(
        `SELECT l.account_id,
                SUM(CASE WHEN e.period < ? AND NOT (${result} AND e.period < ?) THEN l.debit - l.credit ELSE 0 END) AS opening,
                SUM(CASE WHEN ${result} AND e.period < ? THEN l.debit - l.credit ELSE 0 END) AS prior_result,
                SUM(CASE WHEN e.period >= ? THEN l.debit ELSE 0 END) AS debit,
                SUM(CASE WHEN e.period >= ? THEN l.credit ELSE 0 END) AS credit
         FROM gl_entries e
         JOIN gl_entry_lines l ON l.entry_id = e.id
         JOIN gl_accounts a ON a.id = l.account_id
         WHERE e.fiscal_configuration_id = ? AND e.period <= ? AND e.status IN (?)
         GROUP BY l.account_id`,
        [from, start, start, from, from, query.fiscal_configuration_id, to, statuses(query)],
      ) as Promise<Array<Record<string, any>>>,
      this.draftCount(query.fiscal_configuration_id, to),
    ]);
    const balances: AccountBalance[] = rows.map((row) => ({
      account_id: row.account_id,
      opening: Number(row.opening),
      debit: Number(row.debit),
      credit: Number(row.credit),
      prior_result: Number(row.prior_result),
    }));
    return { accounts, balances, drafts };
  }

  /** Borradores que el reporte podría no estar sumando. */
  private async draftCount(fiscalId: string, to: string, from = '0000-00'): Promise<number> {
    const [row] = await this.dataSource.query(
      "SELECT COUNT(*) AS total FROM gl_entries WHERE fiscal_configuration_id = ? AND period BETWEEN ? AND ? AND status = 'draft'",
      [fiscalId, from, to],
    );
    return Number(row.total);
  }

  private async statementLines(query: StatementQueryDto, year: number): Promise<StatementLine[]> {
    const rows: Array<Record<string, any>> = await this.dataSource.query(
      `SELECT a.id, a.code, a.name, a.statement_section, e.period, SUM(l.debit - l.credit) AS net
       FROM gl_entries e
       JOIN gl_entry_lines l ON l.entry_id = e.id
       JOIN gl_accounts a ON a.id = l.account_id
       WHERE e.fiscal_configuration_id = ? AND e.period BETWEEN ? AND ? AND e.status IN (?)
         AND a.statement_section IS NOT NULL
       GROUP BY a.id, a.code, a.name, a.statement_section, e.period`,
      [query.fiscal_configuration_id, `${year}-01`, `${year}-12`, statuses(query)],
    );
    const accounts = new Map<string, StatementAccountRow>();
    for (const row of rows) {
      let account = accounts.get(row.id);
      if (!account) {
        account = {
          account_id: row.id,
          code: row.code,
          name: row.name,
          section: row.statement_section,
          net_debit: Array<number>(12).fill(0),
        };
        accounts.set(row.id, account);
      }
      account.net_debit[Number(String(row.period).slice(5)) - 1] = Number(row.net);
    }
    return buildIncomeStatement([...accounts.values()]);
  }

  /** Por mes: borradores que faltan por contabilizar y si está cerrado. */
  private async monthStatus(query: StatementQueryDto) {
    const params = [query.fiscal_configuration_id, `${query.year}-01`, `${query.year}-12`];
    const [entries, closed] = await Promise.all([
      this.dataSource.query(
        `SELECT period, SUM(status = 'draft') AS drafts, SUM(status = 'posted') AS posted
         FROM gl_entries WHERE fiscal_configuration_id = ? AND period BETWEEN ? AND ? GROUP BY period`,
        params,
      ) as Promise<Array<{ period: string; drafts: string; posted: string }>>,
      this.dataSource.query(
        'SELECT period FROM gl_periods WHERE fiscal_configuration_id = ? AND period BETWEEN ? AND ?',
        params,
      ) as Promise<Array<{ period: string }>>,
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
}

const statuses = (query: StatementQueryDto): string[] => (query.drafts === '1' ? ['posted', 'draft'] : ['posted']);
const pad = (month: number): string => String(month).padStart(2, '0');
const isResult = (type: string): boolean => ['income', 'cost', 'expense'].includes(type);
const monthRange = (query: AccountMovementsDto): string =>
  `${query.from_month === query.to_month ? '' : `${MONTHS[query.from_month - 1]} a `}${MONTHS[query.to_month - 1]} ${query.year}`;
const reportSubtitle = (fiscal: FiscalConfiguration, period: string, query: StatementQueryDto) =>
  buildExportSubtitle([
    `${fiscal.razon_social} · ${fiscal.rfc}`,
    period,
    query.drafts === '1' ? 'Incluye borradores' : 'Solo pólizas contabilizadas',
  ]);
