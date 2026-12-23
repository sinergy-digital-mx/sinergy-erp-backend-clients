import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { DataSource, EntityManager, In } from 'typeorm';
import { LedgerAccount } from '../../../entities/general-ledger/ledger-account.entity';
import { LedgerEntry } from '../../../entities/general-ledger/ledger-entry.entity';
import { LedgerEntryDocument } from '../../../entities/general-ledger/ledger-entry-document.entity';
import { LedgerEntryLine } from '../../../entities/general-ledger/ledger-entry-line.entity';
import { LedgerPeriod } from '../../../entities/general-ledger/ledger-period.entity';
import { LedgerSettings } from '../../../entities/general-ledger/ledger-settings.entity';
import { buildExportSubtitle, buildStyledExcelWorkbook } from '../../../common/utils/excel-export.util';
import type {
  EntryLineDto,
  GenerateEntriesDto,
  PostEntriesDto,
  QueryEntriesDto,
  SaveEntryDto,
} from '../dto/general-ledger.dto';
import { ENTRY_TYPE_LABELS, LedgerRule, LedgerRuleKey } from '../general-ledger.constants';
import { buildLines, planEntries, shortDate, SourceDocument, totals } from '../utils/ledger-postings.util';
import { AccountResolver, LedgerSetupService } from './ledger-setup.service';
import { LedgerSourceService, SourceIssue, SourceResult } from './ledger-source.service';

export interface PendingRule {
  key: LedgerRuleKey;
  documents: number;
  total: number;
  /** Pólizas que saldrían al generar. */
  entries: number;
}

type EntryLineView = {
  line_number: number;
  account_id: string;
  account_code: string;
  account_name: string;
  reference: string | null;
  description: string | null;
  debit: number;
  credit: number;
  billing_branch_id: string | null;
  branch: string | null;
};

const STATUS_LABELS = { draft: 'Borrador', posted: 'Contabilizada', cancelled: 'Cancelada' };

/** Pólizas: generar desde la operación, capturar, contabilizar y cancelar. */
@Injectable()
export class LedgerEntriesService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly setup: LedgerSetupService,
    private readonly sources: LedgerSourceService,
  ) {}

  async list(tenantId: string, query: QueryEntriesDto) {
    await this.setup.assertFiscal(tenantId, query.fiscal_configuration_id);
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const base = () =>
      this.dataSource
        .getRepository(LedgerEntry)
        .createQueryBuilder('e')
        .where('e.tenant_id = :tenantId AND e.fiscal_configuration_id = :fiscal AND e.period = :period', {
          tenantId,
          fiscal: query.fiscal_configuration_id,
          period: query.period,
        });
    const filtered = base();
    if (query.type) filtered.andWhere('e.type = :type', { type: query.type });
    if (query.status) filtered.andWhere('e.status = :status', { status: query.status });
    const search = query.search?.trim();
    if (search) {
      filtered.andWhere(
        `(e.concept LIKE :like OR e.number = :number OR EXISTS (
            SELECT 1 FROM gl_entry_documents d WHERE d.entry_id = e.id
              AND (d.folio LIKE :like OR d.invoice_folio LIKE :like OR d.name LIKE :like OR d.uuid LIKE :like)))`,
        { like: `%${search.replace(/[\\%_]/g, '\\$&')}%`, number: /^\d+$/.test(search) ? Number(search) : -1 },
      );
    }
    const [[data, total], stats, closed] = await Promise.all([
      filtered
        .orderBy('e.date', 'DESC')
        .addOrderBy('e.type', 'ASC')
        .addOrderBy('e.number', 'DESC')
        .addOrderBy('e.id', 'ASC')
        .skip((page - 1) * limit)
        .take(limit)
        .getManyAndCount(),
      base()
        .select('e.type', 'type')
        .addSelect('e.status', 'status')
        .addSelect('COUNT(*)', 'count')
        .addSelect('SUM(e.total_debit)', 'amount')
        .groupBy('e.type')
        .addGroupBy('e.status')
        .getRawMany<{ type: string; status: string; count: string; amount: string }>(),
      this.isClosed(query.fiscal_configuration_id, query.period),
    ]);
    return {
      data: data.map(entryView),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      period_closed: closed,
      stats: stats.map((row) => ({ ...row, count: Number(row.count), amount: Number(row.amount) })),
    };
  }

  async detail(tenantId: string, id: string) {
    const entry = await this.find(tenantId, id);
    const [lines, documents, users] = await Promise.all([
      this.lineViews([id]),
      this.dataSource.getRepository(LedgerEntryDocument).find({ where: { entry_id: id }, order: { date: 'ASC', folio: 'ASC' } }),
      this.dataSource.query("SELECT id, TRIM(CONCAT(COALESCE(first_name, ''), ' ', COALESCE(last_name, ''))) AS name FROM users WHERE id IN (?)", [
        [entry.created_by ?? '', entry.posted_by ?? ''],
      ]) as Promise<Array<{ id: string; name: string }>>,
    ]);
    const nameOf = (userId: string | null) => users.find((user) => user.id === userId)?.name ?? null;
    return {
      ...entryView(entry),
      cancel_reason: entry.cancel_reason,
      created_by_name: nameOf(entry.created_by),
      posted_by_name: nameOf(entry.posted_by),
      posted_at: entry.posted_at,
      lines: lines.map(({ entry_id, ...line }) => line),
      documents: documents.map(({ entry: _entry, active_key, ...document }) => ({
        ...document,
        total: Number(document.total),
      })),
    };
  }

  /** Lo que falta por contabilizar del mes y lo que necesita atención. */
  async pending(tenantId: string, fiscalId: string, period: string) {
    const settings = await this.setup.requireSettings(tenantId, fiscalId);
    const rules = activeRules(settings);
    const loaded = await this.loadRules(settings, period, rules);
    const claimed = await this.claimed(this.dataSource.manager, fiscalId, period);
    const pending: PendingRule[] = rules.map((rule) => {
      const documents = unclaimed(loaded.get(rule.key)!.documents, claimed);
      return {
        key: rule.key,
        documents: documents.length,
        total: Math.round(documents.reduce((sum, document) => sum + document.total, 0) * 100) / 100,
        entries: planEntries(documents, rule).length,
      };
    });
    const issues: SourceIssue[] = [...loaded.values()].flatMap((result) => result.issues);
    return { rules: pending, issues: [...issues, ...(await this.changedSources(fiscalId, period))] };
  }

  /**
   * Arma los borradores del mes. Los borradores generados se rehacen con los datos de hoy; los editados
   * a mano y las pólizas contabilizadas no se tocan, y sus documentos no se repiten.
   */
  async generate(tenantId: string, userId: string, dto: GenerateEntriesDto) {
    const settings = await this.setup.requireSettings(tenantId, dto.fiscal_configuration_id);
    const active = activeRules(settings);
    const rules = active.filter((rule) => !dto.rules?.length || dto.rules.includes(rule.key));
    // También se quitan los borradores de reglas que ya no aplican, para que no sigan sumando.
    const unused = settings.rules.filter((rule) => !active.includes(rule));
    if (!rules.length) throw new BadRequestException('No hay reglas encendidas para generar');
    const loaded = await this.loadRules(settings, dto.period, rules);

    return this.dataSource.transaction(async (manager) => {
      await this.lock(manager, settings);
      await this.assertOpen(manager, settings.fiscal_configuration_id, dto.period);
      await manager.delete(LedgerEntry, {
        fiscal_configuration_id: settings.fiscal_configuration_id,
        period: dto.period,
        status: 'draft',
        is_edited: false,
        rule_key: In([...rules, ...unused].map((rule) => rule.key)),
      });
      const claimed = await this.claimed(manager, settings.fiscal_configuration_id, dto.period);
      const resolver = new AccountResolver(manager, settings);
      await resolver.load();

      const entries: Array<Partial<LedgerEntry>> = [];
      const lines: Array<Partial<LedgerEntryLine>> = [];
      const documents: Array<Partial<LedgerEntryDocument>> = [];
      for (const rule of rules) {
        for (const plan of planEntries(unclaimed(loaded.get(rule.key)!.documents, claimed), rule)) {
          const id = randomUUID();
          const entryLines = buildLines(plan).map((line, index) => ({
            id: randomUUID(),
            entry_id: id,
            line_number: index + 1,
            account_id: resolver.resolve(line.concept, line.party),
            reference: line.reference,
            description: line.description,
            debit: line.debit,
            credit: line.credit,
            billing_branch_id: line.billing_branch_id,
          }));
          const sum = totals(entryLines);
          entries.push({
            id,
            tenant_id: tenantId,
            fiscal_configuration_id: settings.fiscal_configuration_id,
            type: rule.entry_type,
            date: plan.date,
            period: dto.period,
            concept: plan.concept,
            status: 'draft',
            rule_key: rule.key,
            total_debit: sum.debit,
            total_credit: sum.credit,
            document_count: plan.documents.length,
            created_by: userId,
          });
          lines.push(...entryLines);
          documents.push(...plan.documents.map((document) => documentRow(id, document)));
        }
      }
      await resolver.flush();
      await insertInParts(manager, LedgerEntry, entries);
      await insertInParts(manager, LedgerEntryLine, lines);
      await insertInParts(manager, LedgerEntryDocument, documents);
      return { entries: entries.length, documents: documents.length };
    });
  }

  async save(tenantId: string, userId: string, dto: SaveEntryDto, id?: string) {
    const settings = await this.setup.requireSettings(tenantId, dto.fiscal_configuration_id);
    const sum = totals(dto.lines);
    const period = dto.date.slice(0, 7);
    const savedId = await this.dataSource.transaction(async (manager) => {
      await this.lock(manager, settings);
      await this.assertOpen(manager, settings.fiscal_configuration_id, period);
      const entry = id
        ? await this.find(tenantId, id, manager)
        : manager.create(LedgerEntry, {
            id: randomUUID(),
            tenant_id: tenantId,
            fiscal_configuration_id: settings.fiscal_configuration_id,
            status: 'draft',
            created_by: userId,
          });
      if (entry.fiscal_configuration_id !== settings.fiscal_configuration_id) {
        throw new BadRequestException('La póliza es de otra razón social');
      }
      if (entry.status !== 'draft') throw new BadRequestException('Solo se pueden editar borradores');
      if (id && entry.period !== period && entry.rule_key) {
        throw new BadRequestException('Una póliza generada no se puede mover a otro mes');
      }
      await this.assertLines(manager, settings.fiscal_configuration_id, dto.lines);
      Object.assign(entry, {
        type: dto.type,
        date: dto.date,
        period,
        concept: dto.concept.trim(),
        is_edited: true,
        total_debit: sum.debit,
        total_credit: sum.credit,
      });
      await manager.save(LedgerEntry, entry);
      await manager.delete(LedgerEntryLine, { entry_id: entry.id });
      await insertInParts(
        manager,
        LedgerEntryLine,
        dto.lines.map((line, index) => ({
          id: randomUUID(),
          entry_id: entry.id,
          line_number: index + 1,
          account_id: line.account_id,
          reference: line.reference || null,
          description: line.description || null,
          debit: line.debit,
          credit: line.credit,
          billing_branch_id: line.billing_branch_id ?? null,
        })),
      );
      return entry.id;
    });
    return this.detail(tenantId, savedId);
  }

  /** Contabiliza en orden de fecha y asigna el consecutivo de cada tipo. */
  async post(tenantId: string, userId: string, dto: PostEntriesDto) {
    const settings = await this.setup.requireSettings(tenantId, dto.fiscal_configuration_id);
    return this.dataSource.transaction(async (manager) => {
      await this.lock(manager, settings);
      const entries = await manager.find(LedgerEntry, {
        where: {
          id: In(dto.ids),
          tenant_id: tenantId,
          fiscal_configuration_id: settings.fiscal_configuration_id,
          status: 'draft',
        },
        order: { date: 'ASC', created_at: 'ASC', id: 'ASC' },
      });
      if (!entries.length) throw new BadRequestException('No hay borradores para contabilizar');
      for (const period of new Set(entries.map((entry) => entry.period))) {
        await this.assertOpen(manager, settings.fiscal_configuration_id, period);
      }
      const last = new Map<string, number>();
      const now = new Date();
      for (const entry of entries) {
        if (Number(entry.total_debit) !== Number(entry.total_credit)) {
          throw new BadRequestException(`No cuadra la póliza "${entry.concept}": cargos y abonos deben ser iguales`);
        }
        const scope = settings.numbering === 'year' ? entry.period.slice(0, 4) : entry.period;
        const key = `${entry.type}|${scope}`;
        if (!last.has(key)) last.set(key, await this.lastNumber(manager, settings, entry.type, scope));
        const number = last.get(key)! + 1;
        last.set(key, number);
        Object.assign(entry, { status: 'posted', number, number_scope: scope, posted_by: userId, posted_at: now });
      }
      await manager.save(LedgerEntry, entries, { chunk: 100 });
      return { posted: entries.length };
    });
  }

  /** Contabiliza todos los borradores del mes. */
  async postPeriod(tenantId: string, userId: string, fiscalId: string, period: string) {
    const drafts = await this.dataSource.getRepository(LedgerEntry).find({
      where: { tenant_id: tenantId, fiscal_configuration_id: fiscalId, period, status: 'draft' },
      select: ['id'],
    });
    return this.post(tenantId, userId, { fiscal_configuration_id: fiscalId, ids: drafts.map((draft) => draft.id) });
  }

  /** La póliza conserva su número. Sus documentos quedan libres para contabilizarse de nuevo. */
  async cancel(tenantId: string, id: string, reason: string) {
    const found = await this.find(tenantId, id);
    const settings = await this.setup.requireSettings(tenantId, found.fiscal_configuration_id);
    await this.dataSource.transaction(async (manager) => {
      await this.lock(manager, settings);
      const entry = await this.find(tenantId, id, manager);
      if (entry.status !== 'posted') throw new BadRequestException('Solo se cancelan pólizas contabilizadas');
      await this.assertOpen(manager, entry.fiscal_configuration_id, entry.period);
      await manager.update(LedgerEntry, id, { status: 'cancelled', cancel_reason: reason.trim() });
      await manager.update(LedgerEntryDocument, { entry_id: id }, { active_key: null });
    });
    return this.detail(tenantId, id);
  }

  async removeDraft(tenantId: string, id: string): Promise<void> {
    const entry = await this.find(tenantId, id);
    const result = await this.dataSource.getRepository(LedgerEntry).delete({ id: entry.id, status: 'draft' });
    if (!result.affected) throw new BadRequestException('Solo se pueden eliminar borradores');
  }

  async closePeriod(tenantId: string, userId: string, fiscalId: string, period: string): Promise<void> {
    const settings = await this.setup.requireSettings(tenantId, fiscalId);
    await this.dataSource.transaction(async (manager) => {
      await this.lock(manager, settings);
      const drafts = await manager.countBy(LedgerEntry, { fiscal_configuration_id: fiscalId, period, status: 'draft' });
      if (drafts) throw new BadRequestException(`Quedan ${drafts} borradores: contabilízalos o elimínalos antes de cerrar`);
      if (await this.isClosed(fiscalId, period, manager)) return;
      await manager.insert(LedgerPeriod, {
        tenant_id: tenantId,
        fiscal_configuration_id: fiscalId,
        period,
        closed_by: userId,
        closed_at: new Date(),
      });
    });
  }

  async reopenPeriod(tenantId: string, fiscalId: string, period: string): Promise<void> {
    await this.setup.assertFiscal(tenantId, fiscalId);
    await this.dataSource.getRepository(LedgerPeriod).delete({ tenant_id: tenantId, fiscal_configuration_id: fiscalId, period });
  }

  /** Excel del mes o de una sola póliza: movimientos y comprobantes, como los pide el contador. */
  async exportExcel(tenantId: string, fiscalId: string, period: string, entryId?: string) {
    const fiscal = await this.setup.assertFiscal(tenantId, fiscalId);
    const entries = await this.dataSource.getRepository(LedgerEntry).find({
      where: {
        tenant_id: tenantId,
        fiscal_configuration_id: fiscalId,
        ...(entryId ? { id: entryId } : { period, status: In(['draft', 'posted']) }),
      },
      order: { type: 'ASC', date: 'ASC', number: 'ASC' },
    });
    if (!entries.length) throw new BadRequestException('No hay pólizas para exportar');
    const ids = entries.map((entry) => entry.id);
    const [lines, documents] = await Promise.all([
      this.lineViews(ids),
      this.dataSource.getRepository(LedgerEntryDocument).find({ where: { entry_id: In(ids) }, order: { date: 'ASC' } }),
    ]);
    const heads = new Map(
      entries.map((entry) => [
        entry.id,
        {
          type: ENTRY_TYPE_LABELS[entry.type],
          number: entry.number ?? '',
          date: shortDate(entry.date),
          concept: entry.concept,
          status: STATUS_LABELS[entry.status],
        },
      ]),
    );
    const order = new Map(ids.map((id, index) => [id, index]));
    const byEntry = <R extends { entry_id: string }>(rows: R[]) =>
      [...rows].sort((a, b) => order.get(a.entry_id)! - order.get(b.entry_id)!);
    const single = entryId ? entries[0] : null;
    const subtitle = buildExportSubtitle([
      `${fiscal.razon_social} · ${fiscal.rfc}`,
      single ? single.concept : `Periodo ${period}`,
      `${entries.length} ${entries.length === 1 ? 'póliza' : 'pólizas'}`,
    ]);
    const head = [
      { header: 'Tipo', key: 'type', width: 11 },
      { header: 'Número', key: 'number', width: 10 },
      { header: 'Fecha', key: 'date', width: 12 },
      { header: 'Concepto', key: 'concept', width: 38 },
      { header: 'Estado', key: 'status', width: 14 },
    ];
    const buffer = await buildStyledExcelWorkbook([
      {
        sheetName: 'Movimientos',
        title: single ? `Póliza de ${ENTRY_TYPE_LABELS[single.type]} ${single.number ?? '(borrador)'}` : 'Pólizas del mes',
        subtitle,
        columns: [
          ...head,
          { header: 'Mov.', key: 'line_number', width: 7 },
          { header: 'Referencia', key: 'reference', width: 18 },
          { header: 'Cuenta', key: 'account_code', width: 18 },
          { header: 'Nombre', key: 'account_name', width: 36 },
          { header: 'Descripción', key: 'description', width: 36 },
          { header: 'Sucursal', key: 'branch', width: 14 },
          { header: 'Cargos', key: 'debit', width: 15, type: 'currency' },
          { header: 'Abonos', key: 'credit', width: 15, type: 'currency' },
        ],
        rows: byEntry(lines).map((line) => ({ ...heads.get(line.entry_id), ...line })),
      },
      {
        sheetName: 'Comprobantes',
        title: 'Documentos y CFDI de las pólizas',
        subtitle,
        columns: [
          ...head,
          { header: 'Fecha doc.', key: 'document_date', width: 12 },
          { header: 'Folio', key: 'folio', width: 16 },
          { header: 'Factura', key: 'invoice_folio', width: 16 },
          { header: 'UUID', key: 'uuid', width: 40 },
          { header: 'RFC', key: 'rfc', width: 16 },
          { header: 'Razón social', key: 'name', width: 38 },
          { header: 'Total', key: 'total', width: 15, type: 'currency' },
        ],
        rows: byEntry(documents).map((document) => ({
          ...heads.get(document.entry_id),
          document_date: shortDate(document.date),
          folio: document.folio ?? '',
          invoice_folio: document.invoice_folio ?? '',
          uuid: document.uuid ?? '',
          rfc: document.rfc ?? '',
          name: document.name ?? '',
          total: Number(document.total),
        })),
      },
    ]);
    const name = single ? `poliza-${ENTRY_TYPE_LABELS[single.type].toLowerCase()}-${single.number ?? 'borrador'}` : 'polizas';
    return { buffer, filename: `${name}-${single?.period ?? period}.xlsx` };
  }

  private async loadRules(settings: LedgerSettings, period: string, rules: LedgerRule[]) {
    const [year, month] = period.split('-').map(Number);
    const scope = {
      tenantId: settings.tenant_id,
      fiscalId: settings.fiscal_configuration_id,
      from: `${period}-01`,
      to: `${period}-${new Date(Date.UTC(year, month, 0)).getUTCDate()}`,
      costMethod: settings.cost_method,
    };
    const results = await Promise.all(rules.map((rule) => this.sources.load(rule.key, scope)));
    return new Map<LedgerRuleKey, SourceResult>(rules.map((rule, index) => [rule.key, results[index]]));
  }

  /** Documentos que ya están en una póliza vigente. */
  private async claimed(manager: EntityManager, fiscalId: string, period: string): Promise<Set<string>> {
    // Desde el año anterior: si cambió la fecha del documento, sigue siendo el mismo documento.
    const rows: Array<{ source_type: string; source_id: string }> = await manager.query(
      `SELECT d.source_type, d.source_id FROM gl_entry_documents d
       JOIN gl_entries e ON e.id = d.entry_id
       WHERE e.fiscal_configuration_id = ? AND d.active_key = 1
         AND e.period >= ?`,
      [fiscalId, `${Number(period.slice(0, 4)) - 1}-01`],
    );
    return new Set(rows.map((row) => `${row.source_type}|${row.source_id}`));
  }

  /** Órdenes que se cancelaron después de contabilizarse. */
  private async changedSources(fiscalId: string, period: string): Promise<SourceIssue[]> {
    const rows: Array<{
      rule_key: LedgerRuleKey;
      folio: string;
      date: string;
      type: string;
      number: number | null;
      cancelled: number | string;
    }> = await this.dataSource.query(
      `SELECT e.rule_key, d.folio, d.date, e.type, e.number, so.general_status = 'Cancelada' AS cancelled
       FROM gl_entries e
       JOIN gl_entry_documents d ON d.entry_id = e.id AND d.source_type = 'sales_order'
       JOIN inv_s_sales_orders so ON so.id = d.source_id
       WHERE e.fiscal_configuration_id = ? AND e.period = ? AND e.status = 'posted'
         AND (so.general_status = 'Cancelada'
           OR (e.rule_key = 'sales' AND COALESCE(so.currency, 'MXN') = 'MXN' AND ABS(so.total - d.total) >= 0.01))`,
      [fiscalId, period],
    );
    return rows.map((row) => ({
      rule: row.rule_key,
      folio: row.folio,
      date: row.date,
      reason: `${Number(row.cancelled) ? 'Se canceló' : 'Cambió su total'} después de contabilizarse en ${ENTRY_TYPE_LABELS[row.type as LedgerEntry['type']]} ${row.number}`,
    }));
  }

  private async lineViews(entryIds: string[]): Promise<Array<EntryLineView & { entry_id: string }>> {
    const rows = await this.dataSource.query(
      `SELECT l.entry_id, l.line_number, l.account_id, a.code AS account_code, a.name AS account_name, l.reference,
              l.description, l.debit, l.credit, l.billing_branch_id, b.code AS branch
       FROM gl_entry_lines l
       JOIN gl_accounts a ON a.id = l.account_id
       LEFT JOIN billing_branches b ON b.id = l.billing_branch_id
       WHERE l.entry_id IN (?) ORDER BY l.entry_id, l.line_number`,
      [entryIds],
    );
    return rows.map((row: EntryLineView & { entry_id: string }) => ({
      ...row,
      debit: Number(row.debit),
      credit: Number(row.credit),
    }));
  }

  private async find(tenantId: string, id: string, manager = this.dataSource.manager): Promise<LedgerEntry> {
    const entry = await manager.findOneBy(LedgerEntry, { id, tenant_id: tenantId });
    if (!entry) throw new NotFoundException('No se encontró la póliza');
    return entry;
  }

  private async assertLines(manager: EntityManager, fiscalId: string, lines: EntryLineDto[]): Promise<void> {
    if (lines.some((line) => (line.debit > 0) === (line.credit > 0))) {
      throw new BadRequestException('Cada movimiento lleva un cargo o un abono, no los dos');
    }
    const ids = [...new Set(lines.map((line) => line.account_id))];
    const valid = await manager.countBy(LedgerAccount, {
      id: In(ids),
      fiscal_configuration_id: fiscalId,
      is_postable: true,
    });
    if (valid !== ids.length) throw new BadRequestException('Una de las cuentas no recibe movimientos');
  }

  /** Un solo proceso a la vez por razón social: evita números repetidos y documentos dobles. */
  private async lock(manager: EntityManager, settings: LedgerSettings): Promise<void> {
    await manager.query('SELECT id FROM gl_settings WHERE id = ? FOR UPDATE', [settings.id]);
  }

  private async lastNumber(manager: EntityManager, settings: LedgerSettings, type: string, scope: string): Promise<number> {
    const [row] = await manager.query(
      'SELECT COALESCE(MAX(number), 0) AS last FROM gl_entries WHERE fiscal_configuration_id = ? AND type = ? AND number_scope = ?',
      [settings.fiscal_configuration_id, type, scope],
    );
    return Number(row.last);
  }

  private isClosed(fiscalId: string, period: string, manager = this.dataSource.manager): Promise<boolean> {
    return manager.existsBy(LedgerPeriod, { fiscal_configuration_id: fiscalId, period });
  }

  private async assertOpen(manager: EntityManager, fiscalId: string, period: string): Promise<void> {
    if (await this.isClosed(fiscalId, period, manager)) {
      throw new BadRequestException('El mes está cerrado. Reábrelo para hacer cambios');
    }
  }
}

const unclaimed = (documents: SourceDocument[], claimed: Set<string>): SourceDocument[] =>
  documents.filter((document) => !claimed.has(`${document.source_type}|${document.source_id}`));

function documentRow(entryId: string, document: SourceDocument): Partial<LedgerEntryDocument> {
  return {
    id: randomUUID(),
    entry_id: entryId,
    source_type: document.source_type,
    source_id: document.source_id,
    active_key: 1,
    date: document.date,
    folio: document.folio?.slice(0, 60) ?? null,
    invoice_folio: document.invoice_folio?.slice(0, 60) ?? null,
    uuid: document.uuid ?? null,
    rfc: document.rfc?.slice(0, 20) ?? null,
    name: document.name.slice(0, 200),
    total: document.total,
  };
}

function entryView(entry: LedgerEntry) {
  return {
    id: entry.id,
    fiscal_configuration_id: entry.fiscal_configuration_id,
    type: entry.type,
    number: entry.number,
    date: entry.date,
    period: entry.period,
    concept: entry.concept,
    status: entry.status,
    rule_key: entry.rule_key,
    is_edited: !!entry.is_edited,
    total_debit: Number(entry.total_debit),
    total_credit: Number(entry.total_credit),
    document_count: entry.document_count,
  };
}

async function insertInParts(manager: EntityManager, target: any, rows: object[], size = 500): Promise<void> {
  for (let index = 0; index < rows.length; index += size) {
    await manager.createQueryBuilder().insert().into(target).values(rows.slice(index, index + size)).updateEntity(false).execute();
  }
}

/** Reglas que generan pólizas. Con las compras directo al costo, la venta ya no saca costo del inventario. */
function activeRules(settings: LedgerSettings): LedgerRule[] {
  return settings.rules.filter(
    (rule) => rule.enabled && !(rule.key === 'cost_of_sales' && settings.cost_method === 'purchases'),
  );
}
