import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { buildExportSubtitle, buildStyledExcelBuffer, ExcelColumnDef } from '../../../common/utils/excel-export.util';
import { LedgerAccount } from '../../../entities/general-ledger/ledger-account.entity';
import type { AccountMovementsDto, StatementQueryDto } from '../dto/general-ledger.dto';
import { buildIncomeStatement, StatementAccountRow, StatementLine } from '../utils/income-statement.util';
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

  /** Movimientos de una cuenta (y sus subcuentas) para abrir cualquier importe del reporte. */
  async accountMovements(tenantId: string, accountId: string, query: AccountMovementsDto) {
    const account = await this.dataSource.getRepository(LedgerAccount).findOneBy({
      id: accountId,
      tenant_id: tenantId,
      fiscal_configuration_id: query.fiscal_configuration_id,
    });
    if (!account) throw new NotFoundException('No se encontró la cuenta');
    const month = (value: number) => `${query.year}-${String(value).padStart(2, '0')}`;
    const params = [accountId, accountId, month(query.from_month), month(query.to_month), statuses(query)];
    const from = `
      FROM gl_entry_lines l
      JOIN gl_entries e ON e.id = l.entry_id
      JOIN gl_accounts a ON a.id = l.account_id
      WHERE (a.id = ? OR a.parent_id = ?) AND e.period BETWEEN ? AND ? AND e.status IN (?)`;
    const [rows, [sum]] = await Promise.all([
      this.dataSource.query(
        `SELECT e.id AS entry_id, e.date, e.type, e.number, e.status, e.concept, a.code AS account_code,
                a.name AS account_name, l.reference, l.description, l.debit, l.credit
         ${from} ORDER BY e.date, e.type, e.number, l.line_number LIMIT 500`,
        params,
      ),
      this.dataSource.query(`SELECT COUNT(*) AS total, SUM(l.debit) AS debit, SUM(l.credit) AS credit ${from}`, params),
    ]);
    return {
      account: { id: account.id, code: account.code, name: account.name, nature: account.nature },
      total: Number(sum.total),
      debit: Number(sum.debit ?? 0),
      credit: Number(sum.credit ?? 0),
      data: rows.map((row: Record<string, unknown>) => ({ ...row, debit: Number(row.debit), credit: Number(row.credit) })),
    };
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
