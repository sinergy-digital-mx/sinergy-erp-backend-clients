import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { DataSource, In } from 'typeorm';
import { buildExportSubtitle, buildStyledExcelWorkbook } from '../../../common/utils/excel-export.util';
import { pdfLines } from '../../../common/utils/pdf-text.util';
import { BankAccount } from '../../../entities/accounting/bank-account.entity';
import { BankMovement } from '../../../entities/general-ledger/bank-movement.entity';
import { LedgerAccount } from '../../../entities/general-ledger/ledger-account.entity';
import type { LedgerEntryType } from '../../../entities/general-ledger/ledger-entry.entity';
import type { LedgerSettings } from '../../../entities/general-ledger/ledger-settings.entity';
import { AiClientService } from '../../ai/services/ai-client.service';
import { ENTRY_TYPE_LABELS } from '../general-ledger.constants';
import { commonWords, daysBetween, MatchCandidate, matchMovements } from '../utils/bank-match.util';
import {
  AiStatement,
  brokenBalances,
  fingerprints,
  fromAi,
  oldestFirst,
  parseBankDate,
  readSheet,
  STATEMENT_INSTRUCTIONS,
  STATEMENT_SCHEMA,
  StatementRow,
} from '../utils/bank-statement.util';
import { addDays, round2, shortDate } from '../utils/ledger-postings.util';
import { LedgerEntriesService } from './ledger-entries.service';
import { LedgerSetupService } from './ledger-setup.service';

/**
 * matched: ligado a una póliza · registered: el cobro o pago existe y le falta su póliza · missing: no está en el sistema.
 */
export type BankMovementState = 'matched' | 'registered' | 'missing';

interface EntryHead {
  id: string;
  type: LedgerEntryType;
  number: number | null;
  status: 'draft' | 'posted';
  date: string;
  concept: string;
}

interface BankEntry extends EntryHead {
  /** Lo que la póliza mueve en el banco: positivo entra, negativo sale. */
  amount: number;
  /** Lo que ya cubren los movimientos ligados. */
  covered: number;
}

const WINDOW_DAYS = 7;
const PDF_CHUNK = 110;

/** Estado de cuenta del banco contra las pólizas: qué está, qué falta y qué sobra. */
@Injectable()
export class LedgerBanksService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly setup: LedgerSetupService,
    private readonly entries: LedgerEntriesService,
    private readonly ai: AiClientService,
  ) {}

  async accounts(tenantId: string, fiscalId: string) {
    await this.setup.assertFiscal(tenantId, fiscalId);
    const [accounts, last] = await Promise.all([
      this.dataSource.getRepository(BankAccount).find({
        where: { tenant_id: tenantId, fiscal_configuration_id: fiscalId, is_active: true },
        order: { name: 'ASC' },
      }),
      this.dataSource.query(
        `SELECT bank_account_id, DATE_FORMAT(MAX(date), '%Y-%m-%d') AS last_date FROM gl_bank_movements
         WHERE fiscal_configuration_id = ? GROUP BY bank_account_id`,
        [fiscalId],
      ) as Promise<Array<{ bank_account_id: string; last_date: string }>>,
    ]);
    return accounts.map((account) => ({
      id: account.id,
      name: account.name,
      bank_name: account.bank_name,
      account_number: account.account_number,
      ledger_account_id: account.ledger_account_id,
      last_date: last.find((row) => row.bank_account_id === account.id)?.last_date ?? null,
    }));
  }

  /** Cuenta contable de un banco. Sin elegir usa la de bancos de la configuración. */
  async setLedgerAccount(tenantId: string, fiscalId: string, bankId: string, accountId: string | null): Promise<void> {
    const bank = await this.bank(tenantId, fiscalId, bankId);
    if (accountId) {
      const valid = await this.dataSource.getRepository(LedgerAccount).existsBy({
        id: accountId,
        fiscal_configuration_id: fiscalId,
        type: 'asset',
        is_postable: true,
        is_active: true,
      });
      if (!valid) throw new BadRequestException('Elige una cuenta de banco que reciba movimientos');
    }
    await this.dataSource.getRepository(BankAccount).update(bank.id, { ledger_account_id: accountId });
  }

  /** Agrega los movimientos de un archivo. Los que ya estaban no se repiten ni pierden su póliza. */
  async importStatement(
    tenantId: string,
    userId: string,
    fiscalId: string,
    bankId: string,
    file: { originalname: string; buffer: Buffer },
  ) {
    await this.setup.requireSettings(tenantId, fiscalId);
    const bank = await this.bank(tenantId, fiscalId, bankId);
    const rows = await this.read(tenantId, file);
    if (!rows.length) throw new BadRequestException('El archivo no trae movimientos');
    const keys = fingerprints(rows);
    const repo = this.dataSource.getRepository(BankMovement);
    const importId = randomUUID();
    const known = new Set<string>();
    for (let index = 0; index < keys.length; index += 500) {
      const found = await repo.find({
        where: { bank_account_id: bank.id, fingerprint: In(keys.slice(index, index + 500)) },
        select: ['id', 'fingerprint'],
      });
      found.forEach((row) => known.add(row.fingerprint));
    }
    const fresh = rows.flatMap((row, index) =>
      known.has(keys[index])
        ? []
        : [
            {
              ...row,
              tenant_id: tenantId,
              fiscal_configuration_id: fiscalId,
              bank_account_id: bank.id,
              import_id: importId,
              position: index,
              fingerprint: keys[index],
              created_by: userId,
            },
          ],
    );
    for (let index = 0; index < fresh.length; index += 300) {
      await repo.createQueryBuilder().insert().values(fresh.slice(index, index + 300)).orIgnore().updateEntity(false).execute();
    }
    const dates = rows.map((row) => row.date).sort();
    return {
      import_id: fresh.length ? importId : null,
      read: rows.length,
      added: fresh.length,
      repeated: rows.length - fresh.length,
      from: dates[0],
      to: dates[dates.length - 1],
      /** Renglones donde el saldo impreso no coincide con la suma. */
      broken: brokenBalances(rows),
    };
  }

  /** Quita lo que trajo un archivo. No toca las pólizas. */
  async removeImport(tenantId: string, fiscalId: string, importId: string): Promise<{ removed: number }> {
    const result = await this.dataSource
      .getRepository(BankMovement)
      .delete({ tenant_id: tenantId, fiscal_configuration_id: fiscalId, import_id: importId });
    return { removed: result.affected ?? 0 };
  }

  async movements(tenantId: string, fiscalId: string, bankId: string, period: string) {
    const settings = await this.setup.requireSettings(tenantId, fiscalId);
    const bank = await this.bank(tenantId, fiscalId, bankId);
    const { from, to } = monthRange(period);
    const accountIds = bankLedgerAccounts(settings, bank);
    const repo = this.dataSource.getRepository(BankMovement);
    const [movements, entries, ledgerBalance] = await Promise.all([
      repo
        .createQueryBuilder('m')
        .where('m.bank_account_id = :bankId AND m.date BETWEEN :from AND :to', { bankId, from, to })
        .orderBy('m.date', 'ASC')
        .addOrderBy('m.created_at', 'ASC')
        .addOrderBy('m.position', 'ASC')
        .getMany(),
      this.bankEntries(fiscalId, accountIds, addDays(from, -WINDOW_DAYS), addDays(to, WINDOW_DAYS)),
      this.ledgerBalance(fiscalId, accountIds, to),
    ]);

    await this.autoMatch(movements, entries);
    const heads = new Map<string, EntryHead>(entries.map((entry) => [entry.id, entry]));
    const outside = movements.filter((row) => row.entry_id && !heads.has(row.entry_id)).map((row) => row.entry_id!);
    for (const head of await this.heads(fiscalId, outside)) heads.set(head.id, head);

    const unmatched = movements.filter((row) => !row.entry_id);
    const registered = await this.registered(tenantId, fiscalId, unmatched, from, to);
    const rows = movements.map((row) => {
      const entry = row.entry_id ? heads.get(row.entry_id) : undefined;
      const payment = registered.get(row.id);
      const state: BankMovementState = entry ? 'matched' : payment ? 'registered' : 'missing';
      return {
        id: row.id,
        import_id: row.import_id,
        date: row.date,
        description: row.description,
        reference: row.reference,
        amount: Number(row.amount),
        balance: row.balance === null ? null : Number(row.balance),
        state,
        match_kind: row.match_kind,
        entry: entry ? { id: entry.id, type: entry.type, number: entry.number, status: entry.status, concept: entry.concept } : null,
        payment: payment ?? null,
      };
    });
    // Solo con el archivo del mes cargado tiene sentido decir qué falta en el banco.
    const loadedTo = rows.length ? rows[rows.length - 1].date : null;
    const notInBank = entries
      .filter((entry) => loadedTo && entry.date >= from && entry.date <= loadedTo)
      .map((entry) => ({ ...entry, pending: round2(entry.amount - entry.covered) }))
      .filter((entry) => Math.abs(entry.pending) >= 0.01)
      .map(({ covered, ...entry }) => entry);
    const last = [...rows].reverse().find((row) => row.balance !== null);
    return {
      movements: rows,
      not_in_bank: notInBank,
      bank_balance: last?.balance ?? null,
      ledger_balance: ledgerBalance,
      loaded_to: loadedTo,
    };
  }

  /** Pólizas a las que podría corresponder un movimiento, la más parecida primero. */
  async options(tenantId: string, fiscalId: string, movementId: string, search?: string) {
    const settings = await this.setup.requireSettings(tenantId, fiscalId);
    const movement = await this.movement(tenantId, fiscalId, movementId);
    const bank = await this.bank(tenantId, fiscalId, movement.bank_account_id);
    const amount = Number(movement.amount);
    const entries = await this.bankEntries(
      fiscalId,
      bankLedgerAccounts(settings, bank),
      addDays(movement.date, -45),
      addDays(movement.date, 45),
    );
    const like = search?.trim().toLowerCase();
    return entries
      .map((entry) => ({ ...entry, pending: round2(entry.amount - entry.covered) }))
      .filter((entry) => Math.abs(entry.pending) >= 0.01 && Math.sign(entry.pending) === Math.sign(amount))
      .filter((entry) => !like || `${entry.concept} ${entry.number ?? ''} ${Math.abs(entry.amount)}`.toLowerCase().includes(like))
      .sort(
        (a, b) =>
          Number(Math.abs(a.pending - amount) >= 0.01) - Number(Math.abs(b.pending - amount) >= 0.01) ||
          commonWords(movement.description, b.concept) - commonWords(movement.description, a.concept) ||
          daysBetween(a.date, movement.date) - daysBetween(b.date, movement.date),
      )
      .slice(0, 30)
      .map(({ covered, ...entry }) => entry);
  }

  async link(tenantId: string, fiscalId: string, movementId: string, entryId: string | null): Promise<void> {
    const movement = await this.movement(tenantId, fiscalId, movementId);
    if (entryId) {
      const settings = await this.setup.requireSettings(tenantId, fiscalId);
      const bank = await this.bank(tenantId, fiscalId, movement.bank_account_id);
      const [entry] = await this.bankEntries(fiscalId, bankLedgerAccounts(settings, bank), null, null, entryId);
      if (!entry) throw new BadRequestException('Esa póliza no mueve esta cuenta de banco');
      const amount = Number(movement.amount);
      const own = movement.entry_id === entryId ? amount : 0;
      const pending = round2(entry.amount - entry.covered + own);
      if (Math.sign(pending) !== Math.sign(amount) || Math.abs(amount) > Math.abs(pending) + 0.005) {
        throw new BadRequestException(`A esa póliza le faltan ${Math.abs(pending).toFixed(2)} en el banco y este movimiento es de ${Math.abs(amount).toFixed(2)}`);
      }
    }
    await this.dataSource
      .getRepository(BankMovement)
      .update(movement.id, { entry_id: entryId, match_kind: entryId ? 'manual' : 'none' });
  }

  /** Un borrador por movimiento contra la cuenta elegida: comisiones, impuestos, traspasos. */
  async createEntries(
    tenantId: string,
    userId: string,
    fiscalId: string,
    ids: string[],
    accountId: string,
    concept?: string,
  ): Promise<{ entries: number }> {
    const settings = await this.setup.requireSettings(tenantId, fiscalId);
    const movements = await this.dataSource.getRepository(BankMovement).find({
      where: { id: In(ids), tenant_id: tenantId, fiscal_configuration_id: fiscalId },
      order: { date: 'ASC', position: 'ASC' },
    });
    let saved = 0;
    for (const movement of movements) {
      if (movement.entry_id && (await this.heads(fiscalId, [movement.entry_id])).length) continue;
      const bank = await this.bank(tenantId, fiscalId, movement.bank_account_id);
      const [bankAccount] = bankLedgerAccounts(settings, bank);
      if (bankAccount === accountId) throw new BadRequestException('Elige una cuenta distinta a la del banco');
      const amount = Number(movement.amount);
      const value = Math.abs(amount);
      const text = (concept?.trim() || movement.description || 'MOVIMIENTO DEL BANCO').slice(0, 200);
      const line = { reference: movement.reference?.slice(0, 60) ?? undefined, description: movement.description.slice(0, 200) };
      try {
        const entry = await this.entries.save(tenantId, userId, {
          fiscal_configuration_id: fiscalId,
          type: amount > 0 ? 'income' : 'expense',
          date: movement.date,
          concept: text.toUpperCase(),
          lines: [
            { ...line, account_id: amount > 0 ? bankAccount : accountId, debit: value, credit: 0 },
            { ...line, account_id: amount > 0 ? accountId : bankAccount, debit: 0, credit: value },
          ],
        });
        await this.dataSource.getRepository(BankMovement).update(movement.id, { entry_id: entry.id, match_kind: 'manual' });
        saved++;
      } catch (error) {
        if (!saved) throw error;
        throw new BadRequestException(`Se crearon ${saved} de ${movements.length}. ${(error as Error).message}`);
      }
    }
    if (!saved) throw new BadRequestException('Esos movimientos ya tienen póliza');
    return { entries: saved };
  }

  /** Papel de trabajo: los movimientos del banco con el número de su póliza. */
  async exportExcel(tenantId: string, fiscalId: string, bankId: string, period: string) {
    const [fiscal, bank, result] = await Promise.all([
      this.setup.assertFiscal(tenantId, fiscalId),
      this.bank(tenantId, fiscalId, bankId),
      this.movements(tenantId, fiscalId, bankId, period),
    ]);
    const subtitle = buildExportSubtitle([`${fiscal.razon_social} · ${fiscal.rfc}`, `${bank.name} · ${bank.account_number}`, `Periodo ${period}`]);
    const states: Record<BankMovementState, string> = {
      matched: 'Con póliza',
      registered: 'Registrado, falta su póliza',
      missing: 'No está en el sistema',
    };
    const buffer = await buildStyledExcelWorkbook([
      {
        sheetName: 'Banco',
        title: 'Movimientos del banco y su póliza',
        subtitle,
        columns: [
          { header: 'Fecha', key: 'date', width: 12 },
          { header: 'Descripción', key: 'description', width: 52 },
          { header: 'Referencia', key: 'reference', width: 20 },
          { header: 'Depósitos', key: 'deposit', width: 15, type: 'currency' },
          { header: 'Retiros', key: 'withdrawal', width: 15, type: 'currency' },
          { header: 'Saldo', key: 'balance', width: 15, type: 'currency' },
          { header: 'Póliza', key: 'entry', width: 18 },
          { header: 'Concepto de la póliza', key: 'concept', width: 40 },
          { header: 'Estado', key: 'state', width: 26 },
        ],
        rows: result.movements.map((row) => ({
          date: shortDate(row.date),
          description: row.description,
          reference: row.reference ?? '',
          deposit: row.amount > 0 ? row.amount : null,
          withdrawal: row.amount < 0 ? -row.amount : null,
          balance: row.balance,
          entry: row.entry ? entryName(row.entry) : '',
          concept: row.entry?.concept ?? row.payment?.name ?? '',
          state: states[row.state],
        })),
      },
      {
        sheetName: 'No están en el banco',
        title: 'Pólizas que no aparecen en el estado de cuenta',
        subtitle,
        columns: [
          { header: 'Fecha', key: 'date', width: 12 },
          { header: 'Póliza', key: 'entry', width: 18 },
          { header: 'Concepto', key: 'concept', width: 52 },
          { header: 'Falta en el banco', key: 'pending', width: 18, type: 'currency' },
        ],
        rows: result.not_in_bank.map((entry) => ({ ...entry, date: shortDate(entry.date), entry: entryName(entry) })),
      },
    ]);
    return { buffer, filename: `banco-${bank.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${period}.xlsx` };
  }

  /** Lee el archivo: Excel o CSV directo; el PDF con la IA de la organización. */
  private async read(tenantId: string, file: { originalname: string; buffer: Buffer }): Promise<StatementRow[]> {
    if (file.buffer.subarray(0, 5).toString('latin1') !== '%PDF-') {
      try {
        return readSheet(file.buffer);
      } catch (error) {
        throw new BadRequestException((error as Error).message);
      }
    }
    const lines = await pdfLines(file.buffer);
    const ask = (content: Parameters<AiClientService['structured']>[1]['content']) =>
      this.ai.structured<AiStatement>(tenantId, {
        system: STATEMENT_INSTRUCTIONS,
        content,
        schema: STATEMENT_SCHEMA,
        maxTokens: 20000,
        timeoutMs: 240_000,
        refusalMessage: 'La IA no pudo leer el estado de cuenta. Sube el Excel del banco.',
      });
    if (lines.length < 5) {
      return oldestFirst(fromAi(await ask([{ type: 'document', data: file.buffer.toString('base64') }, { type: 'text', text: 'Copia los movimientos.' }])));
    }
    const head = lines.slice(0, 25).join('\n');
    const parts = splitLines(lines);
    const results: StatementRow[][] = [];
    // De cuatro en cuatro: un mes completo tarda lo que tarda una parte, sin saturar la cuenta de IA.
    for (let index = 0; index < parts.length; index += 4) {
      const batch = await Promise.all(
        parts.slice(index, index + 4).map((part) =>
          ask([{ type: 'text', text: `Encabezado del documento, solo como referencia:\n${head}\n\nCopia los movimientos de esta parte:\n${part.join('\n')}` }]),
        ),
      );
      results.push(...batch.map(fromAi));
    }
    return oldestFirst(results.flat());
  }

  private async autoMatch(movements: BankMovement[], entries: BankEntry[]): Promise<void> {
    const repo = this.dataSource.getRepository(BankMovement);
    const linked = movements.filter((row) => row.entry_id);
    if (linked.length) {
      // Un borrador que se rehizo o una póliza cancelada deja el movimiento libre otra vez.
      const alive = new Set(entries.map((entry) => entry.id));
      const doubtful = linked.filter((row) => !alive.has(row.entry_id!));
      const still = new Set(
        (await this.heads(doubtful[0]?.fiscal_configuration_id ?? '', doubtful.map((row) => row.entry_id!))).map((head) => head.id),
      );
      const lost = doubtful.filter((row) => !still.has(row.entry_id!));
      if (lost.length) {
        await repo.update({ id: In(lost.map((row) => row.id)) }, { entry_id: null, match_kind: null });
        lost.forEach((row) => Object.assign(row, { entry_id: null, match_kind: null }));
      }
    }
    const free = movements.filter((row) => !row.entry_id && row.match_kind !== 'none');
    const available = new Map(entries.map((entry) => [entry.id, round2(entry.amount - entry.covered)]));
    const open = entries.filter((entry) => Math.abs(available.get(entry.id)!) >= 0.01);
    if (!free.length || !open.length) return;
    const matches = matchMovements(
      free.map((row) => ({
        id: row.id,
        date: row.date,
        amount: Number(row.amount),
        text: `${row.description} ${row.reference ?? ''}`,
      })),
      await this.candidates(open),
      available,
    );
    const byEntry = new Map(entries.map((entry) => [entry.id, entry]));
    for (const row of free) {
      const entryId = matches.get(row.id);
      if (!entryId) continue;
      Object.assign(row, { entry_id: entryId, match_kind: 'auto' });
      const entry = byEntry.get(entryId)!;
      entry.covered = round2(entry.covered + Number(row.amount));
    }
    const groups = new Map<string, string[]>();
    matches.forEach((entryId, id) => groups.set(entryId, [...(groups.get(entryId) ?? []), id]));
    for (const [entryId, ids] of groups) await repo.update({ id: In(ids) }, { entry_id: entryId, match_kind: 'auto' });
  }

  /** Importes por los que se puede reconocer una póliza: total, renglón de banco, documento o pago que cubre varios. */
  private async candidates(entries: BankEntry[]): Promise<MatchCandidate[]> {
    const ids = entries.map((entry) => entry.id);
    const [documents, lines] = await Promise.all([
      this.dataSource.query(
        `SELECT d.entry_id, DATE_FORMAT(MIN(d.date), '%Y-%m-%d') AS date, SUM(d.total) AS total,
                CONCAT_WS(' ', MAX(d.name), MAX(d.folio), MAX(d.invoice_folio), MAX(d.rfc)) AS text
         FROM gl_entry_documents d
         LEFT JOIN inv_s_sales_order_payments p ON d.source_type = 'order_payment' AND p.id = d.source_id
         WHERE d.entry_id IN (?) GROUP BY d.entry_id, COALESCE(p.receivable_payment_id, d.id)`,
        [ids],
      ) as Promise<Array<{ entry_id: string; date: string; total: string; text: string }>>,
      this.dataSource.query(
        `SELECT l.entry_id, l.debit - l.credit AS amount, CONCAT_WS(' ', l.reference, l.description) AS text
         FROM gl_entry_lines l WHERE l.entry_id IN (?)`,
        [ids],
      ) as Promise<Array<{ entry_id: string; amount: string; text: string }>>,
    ]);
    const byId = new Map(entries.map((entry) => [entry.id, entry]));
    return [
      ...entries.map((entry) => ({
        entry_id: entry.id,
        date: entry.date,
        amount: round2(entry.amount - entry.covered),
        text: entry.concept,
      })),
      ...lines.map((row) => ({
        entry_id: row.entry_id,
        date: byId.get(row.entry_id)!.date,
        amount: round2(Number(row.amount)),
        text: `${row.text} ${byId.get(row.entry_id)!.concept}`,
      })),
      ...documents.map((row) => ({
        entry_id: row.entry_id,
        date: byId.get(row.entry_id)!.type === 'journal' ? byId.get(row.entry_id)!.date : row.date,
        amount: round2(Number(row.total) * Math.sign(byId.get(row.entry_id)!.amount)),
        text: row.text,
      })),
    ];
  }

  private async bankEntries(
    fiscalId: string,
    accountIds: string[],
    from: string | null,
    to: string | null,
    entryId?: string,
  ): Promise<BankEntry[]> {
    if (!accountIds.length) return [];
    const rows: Array<EntryHead & { amount: string; covered: string | null }> = await this.dataSource.query(
      `SELECT e.id, e.type, e.number, e.status, DATE_FORMAT(e.date, '%Y-%m-%d') AS date, e.concept,
              SUM(l.debit - l.credit) AS amount,
              (SELECT SUM(m.amount) FROM gl_bank_movements m WHERE m.entry_id = e.id) AS covered
       FROM gl_entries e JOIN gl_entry_lines l ON l.entry_id = e.id AND l.account_id IN (?)
       WHERE e.fiscal_configuration_id = ? AND e.status <> 'cancelled'
         AND ${entryId ? 'e.id = ?' : 'e.date BETWEEN ? AND ?'}
       GROUP BY e.id ORDER BY e.date, e.type, e.number`,
      entryId ? [accountIds, fiscalId, entryId] : [accountIds, fiscalId, from, to],
    );
    return rows
      .map((row) => ({ ...row, amount: round2(Number(row.amount)), covered: round2(Number(row.covered ?? 0)) }))
      .filter((row) => Math.abs(row.amount) >= 0.01);
  }

  private async heads(fiscalId: string, ids: string[]): Promise<EntryHead[]> {
    if (!ids.length) return [];
    return this.dataSource.query(
      `SELECT id, type, number, status, DATE_FORMAT(date, '%Y-%m-%d') AS date, concept FROM gl_entries
       WHERE fiscal_configuration_id = ? AND status <> 'cancelled' AND id IN (?)`,
      [fiscalId, ids],
    );
  }

  /** Cobros y pagos ya capturados que todavía no tienen póliza. Solo si hay uno que coincida. */
  private async registered(
    tenantId: string,
    fiscalId: string,
    movements: BankMovement[],
    from: string,
    to: string,
  ): Promise<Map<string, { kind: 'collection' | 'vendor_payment'; name: string; folio: string }>> {
    const result = new Map<string, { kind: 'collection' | 'vendor_payment'; name: string; folio: string }>();
    if (!movements.length) return result;
    const range = [addDays(from, -WINDOW_DAYS), addDays(to, WINDOW_DAYS)];
    const [collections, payments] = await Promise.all([
      this.dataSource.query(
        `SELECT DATE_FORMAT(MIN(p.payment_date), '%Y-%m-%d') AS date, SUM(p.amount) AS amount, GROUP_CONCAT(o.folio SEPARATOR ', ') AS folio,
                MAX(COALESCE(NULLIF(c.fiscal_razon_social, ''), NULLIF(c.company_name, ''), c.name, o.walk_in_name, 'Cliente')) AS name
         FROM inv_s_sales_order_payments p
         JOIN inv_s_sales_orders o ON o.id = p.sales_order_id
         LEFT JOIN customers c ON c.id = o.customer_id
         WHERE p.tenant_id = ? AND o.fiscal_configuration_id = ? AND p.payment_date BETWEEN ? AND ?
           AND p.payment_method NOT IN ('cash', 'credit') AND COALESCE(o.currency, 'MXN') = 'MXN'
           AND NOT EXISTS (SELECT 1 FROM gl_entry_documents d WHERE d.source_type = 'order_payment' AND d.source_id = p.id AND d.active_key = 1)
         GROUP BY COALESCE(p.receivable_payment_id, p.id)`,
        [tenantId, fiscalId, ...range],
      ) as Promise<Array<{ date: string; amount: string; folio: string; name: string }>>,
      this.dataSource.query(
        `SELECT DATE_FORMAT(p.payment_date, '%Y-%m-%d') AS date, SUM(p.amount) AS amount, GROUP_CONCAT(o.folio SEPARATOR ', ') AS folio,
                MAX(COALESCE(NULLIF(v.razon_social, ''), NULLIF(v.company_name, ''), v.name)) AS name
         FROM inv_s_purchase_order_payments p
         JOIN inv_s_purchase_order_batch o ON o.id = p.purchase_order_batch_id
         LEFT JOIN vendors v ON v.id = o.vendor_id
         WHERE p.tenant_id = ? AND o.fiscal_configuration_id = ? AND p.payment_date BETWEEN ? AND ?
           AND p.currency = 'MXN' AND LOWER(p.payment_method) NOT REGEXP 'cash|efectivo'
           AND NOT EXISTS (SELECT 1 FROM gl_entry_documents d WHERE d.source_type = 'vendor_payment' AND d.source_id = p.id AND d.active_key = 1)
         GROUP BY o.vendor_id, p.payment_date, COALESCE(NULLIF(p.reference_number, ''), p.id)`,
        [tenantId, fiscalId, ...range],
      ) as Promise<Array<{ date: string; amount: string; folio: string; name: string }>>,
    ]);
    const candidates = [
      ...collections.map((row) => ({ ...row, kind: 'collection' as const, amount: Number(row.amount) })),
      ...payments.map((row) => ({ ...row, kind: 'vendor_payment' as const, amount: -Number(row.amount) })),
    ].map((row, index) => ({ ...row, entry_id: String(index), text: `${row.name} ${row.folio}` }));
    const matches = matchMovements(
      movements.map((row) => ({ id: row.id, date: row.date, amount: Number(row.amount), text: `${row.description} ${row.reference ?? ''}` })),
      candidates,
      new Map(candidates.map((row) => [row.entry_id, row.amount])),
    );
    matches.forEach((index, id) => {
      const { kind, name, folio } = candidates[Number(index)];
      result.set(id, { kind, name, folio: folio.slice(0, 120) });
    });
    return result;
  }

  private async ledgerBalance(fiscalId: string, accountIds: string[], to: string): Promise<number> {
    if (!accountIds.length) return 0;
    const [row] = (await this.dataSource.query(
      `SELECT COALESCE(SUM(l.debit - l.credit), 0) AS balance FROM gl_entry_lines l
       JOIN gl_entries e ON e.id = l.entry_id AND e.status <> 'cancelled'
       WHERE e.fiscal_configuration_id = ? AND l.account_id IN (?) AND e.date <= ?`,
      [fiscalId, accountIds, to],
    )) as Array<{ balance: string }>;
    return round2(Number(row.balance));
  }

  private async bank(tenantId: string, fiscalId: string, id: string): Promise<BankAccount> {
    const bank = await this.dataSource
      .getRepository(BankAccount)
      .findOneBy({ id, tenant_id: tenantId, fiscal_configuration_id: fiscalId });
    if (!bank) throw new NotFoundException('No se encontró la cuenta de banco');
    return bank;
  }

  private async movement(tenantId: string, fiscalId: string, id: string): Promise<BankMovement> {
    const movement = await this.dataSource
      .getRepository(BankMovement)
      .findOneBy({ id, tenant_id: tenantId, fiscal_configuration_id: fiscalId });
    if (!movement) throw new NotFoundException('No se encontró el movimiento');
    return movement;
  }
}

export const entryName = (entry: { type: LedgerEntryType; number: number | null }): string =>
  `${ENTRY_TYPE_LABELS[entry.type]} ${entry.number ?? '(borrador)'}`;

export function monthRange(period: string): { from: string; to: string } {
  const [year, month] = period.split('-').map(Number);
  return { from: `${period}-01`, to: `${period}-${new Date(Date.UTC(year, month, 0)).getUTCDate()}` };
}

/** Cuentas contables que representan a un banco; la primera es la que recibe las pólizas nuevas. */
function bankLedgerAccounts(settings: LedgerSettings, bank: BankAccount): string[] {
  if (bank.ledger_account_id) return [bank.ledger_account_id];
  const { bank_transfer, bank_card, bank_check } = settings.accounts;
  return [...new Set([bank_transfer, bank_card, bank_check].filter((id): id is string => !!id))];
}

/** Parte el texto donde empieza un movimiento, para no cortar uno a la mitad. */
function splitLines(lines: string[]): string[][] {
  const parts: string[][] = [];
  let current: string[] = [];
  for (const line of lines) {
    if (current.length >= PDF_CHUNK && (parseBankDate(line) || /^\d{1,2}\b/.test(line))) {
      parts.push(current);
      current = [];
    }
    current.push(line);
  }
  if (current.length) parts.push(current);
  return parts;
}
