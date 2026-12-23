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
exports.LedgerEntriesService = void 0;
const common_1 = require("@nestjs/common");
const crypto_1 = require("crypto");
const typeorm_1 = require("typeorm");
const ledger_account_entity_1 = require("../../../entities/general-ledger/ledger-account.entity");
const ledger_entry_entity_1 = require("../../../entities/general-ledger/ledger-entry.entity");
const ledger_entry_document_entity_1 = require("../../../entities/general-ledger/ledger-entry-document.entity");
const ledger_entry_line_entity_1 = require("../../../entities/general-ledger/ledger-entry-line.entity");
const ledger_period_entity_1 = require("../../../entities/general-ledger/ledger-period.entity");
const excel_export_util_1 = require("../../../common/utils/excel-export.util");
const general_ledger_constants_1 = require("../general-ledger.constants");
const ledger_postings_util_1 = require("../utils/ledger-postings.util");
const ledger_setup_service_1 = require("./ledger-setup.service");
const ledger_source_service_1 = require("./ledger-source.service");
const STATUS_LABELS = { draft: 'Borrador', posted: 'Contabilizada', cancelled: 'Cancelada' };
let LedgerEntriesService = class LedgerEntriesService {
    dataSource;
    setup;
    sources;
    constructor(dataSource, setup, sources) {
        this.dataSource = dataSource;
        this.setup = setup;
        this.sources = sources;
    }
    async list(tenantId, query) {
        await this.setup.assertFiscal(tenantId, query.fiscal_configuration_id);
        const page = query.page ?? 1;
        const limit = query.limit ?? 25;
        const base = () => this.dataSource
            .getRepository(ledger_entry_entity_1.LedgerEntry)
            .createQueryBuilder('e')
            .where('e.tenant_id = :tenantId AND e.fiscal_configuration_id = :fiscal AND e.period = :period', {
            tenantId,
            fiscal: query.fiscal_configuration_id,
            period: query.period,
        });
        const filtered = base();
        if (query.type)
            filtered.andWhere('e.type = :type', { type: query.type });
        if (query.status)
            filtered.andWhere('e.status = :status', { status: query.status });
        const search = query.search?.trim();
        if (search) {
            filtered.andWhere(`(e.concept LIKE :like OR e.number = :number OR EXISTS (
            SELECT 1 FROM gl_entry_documents d WHERE d.entry_id = e.id
              AND (d.folio LIKE :like OR d.invoice_folio LIKE :like OR d.name LIKE :like OR d.uuid LIKE :like)))`, { like: `%${search.replace(/[\\%_]/g, '\\$&')}%`, number: /^\d+$/.test(search) ? Number(search) : -1 });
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
                .getRawMany(),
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
    async detail(tenantId, id) {
        const entry = await this.find(tenantId, id);
        const [lines, documents, users] = await Promise.all([
            this.lineViews([id]),
            this.dataSource.getRepository(ledger_entry_document_entity_1.LedgerEntryDocument).find({ where: { entry_id: id }, order: { date: 'ASC', folio: 'ASC' } }),
            this.dataSource.query("SELECT id, TRIM(CONCAT(COALESCE(first_name, ''), ' ', COALESCE(last_name, ''))) AS name FROM users WHERE id IN (?)", [
                [entry.created_by ?? '', entry.posted_by ?? ''],
            ]),
        ]);
        const nameOf = (userId) => users.find((user) => user.id === userId)?.name ?? null;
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
    async pending(tenantId, fiscalId, period) {
        const settings = await this.setup.requireSettings(tenantId, fiscalId);
        const rules = activeRules(settings);
        const loaded = await this.loadRules(settings, period, rules);
        const claimed = await this.claimed(this.dataSource.manager, fiscalId, period);
        const pending = rules.map((rule) => {
            const documents = unclaimed(loaded.get(rule.key).documents, claimed);
            return {
                key: rule.key,
                documents: documents.length,
                total: Math.round(documents.reduce((sum, document) => sum + document.total, 0) * 100) / 100,
                entries: (0, ledger_postings_util_1.planEntries)(documents, rule).length,
            };
        });
        const issues = [...loaded.values()].flatMap((result) => result.issues);
        return { rules: pending, issues: [...issues, ...(await this.changedSources(fiscalId, period))] };
    }
    async generate(tenantId, userId, dto) {
        const settings = await this.setup.requireSettings(tenantId, dto.fiscal_configuration_id);
        const active = activeRules(settings);
        const rules = active.filter((rule) => !dto.rules?.length || dto.rules.includes(rule.key));
        const unused = settings.rules.filter((rule) => !active.includes(rule));
        if (!rules.length)
            throw new common_1.BadRequestException('No hay reglas encendidas para generar');
        const loaded = await this.loadRules(settings, dto.period, rules);
        return this.dataSource.transaction(async (manager) => {
            await this.lock(manager, settings);
            await this.assertOpen(manager, settings.fiscal_configuration_id, dto.period);
            await manager.delete(ledger_entry_entity_1.LedgerEntry, {
                fiscal_configuration_id: settings.fiscal_configuration_id,
                period: dto.period,
                status: 'draft',
                is_edited: false,
                rule_key: (0, typeorm_1.In)([...rules, ...unused].map((rule) => rule.key)),
            });
            const claimed = await this.claimed(manager, settings.fiscal_configuration_id, dto.period);
            const resolver = new ledger_setup_service_1.AccountResolver(manager, settings);
            await resolver.load();
            const entries = [];
            const lines = [];
            const documents = [];
            for (const rule of rules) {
                for (const plan of (0, ledger_postings_util_1.planEntries)(unclaimed(loaded.get(rule.key).documents, claimed), rule)) {
                    const id = (0, crypto_1.randomUUID)();
                    const entryLines = (0, ledger_postings_util_1.buildLines)(plan).map((line, index) => ({
                        id: (0, crypto_1.randomUUID)(),
                        entry_id: id,
                        line_number: index + 1,
                        account_id: resolver.resolve(line.concept, line.party),
                        reference: line.reference,
                        description: line.description,
                        debit: line.debit,
                        credit: line.credit,
                        billing_branch_id: line.billing_branch_id,
                    }));
                    const sum = (0, ledger_postings_util_1.totals)(entryLines);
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
            await insertInParts(manager, ledger_entry_entity_1.LedgerEntry, entries);
            await insertInParts(manager, ledger_entry_line_entity_1.LedgerEntryLine, lines);
            await insertInParts(manager, ledger_entry_document_entity_1.LedgerEntryDocument, documents);
            return { entries: entries.length, documents: documents.length };
        });
    }
    async save(tenantId, userId, dto, id) {
        const settings = await this.setup.requireSettings(tenantId, dto.fiscal_configuration_id);
        const sum = (0, ledger_postings_util_1.totals)(dto.lines);
        const period = dto.date.slice(0, 7);
        const savedId = await this.dataSource.transaction(async (manager) => {
            await this.lock(manager, settings);
            await this.assertOpen(manager, settings.fiscal_configuration_id, period);
            const entry = id
                ? await this.find(tenantId, id, manager)
                : manager.create(ledger_entry_entity_1.LedgerEntry, {
                    id: (0, crypto_1.randomUUID)(),
                    tenant_id: tenantId,
                    fiscal_configuration_id: settings.fiscal_configuration_id,
                    status: 'draft',
                    created_by: userId,
                });
            if (entry.fiscal_configuration_id !== settings.fiscal_configuration_id) {
                throw new common_1.BadRequestException('La póliza es de otra razón social');
            }
            if (entry.status !== 'draft')
                throw new common_1.BadRequestException('Solo se pueden editar borradores');
            if (id && entry.period !== period && entry.rule_key) {
                throw new common_1.BadRequestException('Una póliza generada no se puede mover a otro mes');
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
            await manager.save(ledger_entry_entity_1.LedgerEntry, entry);
            await manager.delete(ledger_entry_line_entity_1.LedgerEntryLine, { entry_id: entry.id });
            await insertInParts(manager, ledger_entry_line_entity_1.LedgerEntryLine, dto.lines.map((line, index) => ({
                id: (0, crypto_1.randomUUID)(),
                entry_id: entry.id,
                line_number: index + 1,
                account_id: line.account_id,
                reference: line.reference || null,
                description: line.description || null,
                debit: line.debit,
                credit: line.credit,
                billing_branch_id: line.billing_branch_id ?? null,
            })));
            return entry.id;
        });
        return this.detail(tenantId, savedId);
    }
    async post(tenantId, userId, dto) {
        const settings = await this.setup.requireSettings(tenantId, dto.fiscal_configuration_id);
        return this.dataSource.transaction(async (manager) => {
            await this.lock(manager, settings);
            const entries = await manager.find(ledger_entry_entity_1.LedgerEntry, {
                where: {
                    id: (0, typeorm_1.In)(dto.ids),
                    tenant_id: tenantId,
                    fiscal_configuration_id: settings.fiscal_configuration_id,
                    status: 'draft',
                },
                order: { date: 'ASC', created_at: 'ASC', id: 'ASC' },
            });
            if (!entries.length)
                throw new common_1.BadRequestException('No hay borradores para contabilizar');
            for (const period of new Set(entries.map((entry) => entry.period))) {
                await this.assertOpen(manager, settings.fiscal_configuration_id, period);
            }
            const last = new Map();
            const now = new Date();
            for (const entry of entries) {
                if (Number(entry.total_debit) !== Number(entry.total_credit)) {
                    throw new common_1.BadRequestException(`No cuadra la póliza "${entry.concept}": cargos y abonos deben ser iguales`);
                }
                const scope = settings.numbering === 'year' ? entry.period.slice(0, 4) : entry.period;
                const key = `${entry.type}|${scope}`;
                if (!last.has(key))
                    last.set(key, await this.lastNumber(manager, settings, entry.type, scope));
                const number = last.get(key) + 1;
                last.set(key, number);
                Object.assign(entry, { status: 'posted', number, number_scope: scope, posted_by: userId, posted_at: now });
            }
            await manager.save(ledger_entry_entity_1.LedgerEntry, entries, { chunk: 100 });
            return { posted: entries.length };
        });
    }
    async postPeriod(tenantId, userId, fiscalId, period) {
        const drafts = await this.dataSource.getRepository(ledger_entry_entity_1.LedgerEntry).find({
            where: { tenant_id: tenantId, fiscal_configuration_id: fiscalId, period, status: 'draft' },
            select: ['id'],
        });
        return this.post(tenantId, userId, { fiscal_configuration_id: fiscalId, ids: drafts.map((draft) => draft.id) });
    }
    async cancel(tenantId, id, reason) {
        const found = await this.find(tenantId, id);
        const settings = await this.setup.requireSettings(tenantId, found.fiscal_configuration_id);
        await this.dataSource.transaction(async (manager) => {
            await this.lock(manager, settings);
            const entry = await this.find(tenantId, id, manager);
            if (entry.status !== 'posted')
                throw new common_1.BadRequestException('Solo se cancelan pólizas contabilizadas');
            await this.assertOpen(manager, entry.fiscal_configuration_id, entry.period);
            await manager.update(ledger_entry_entity_1.LedgerEntry, id, { status: 'cancelled', cancel_reason: reason.trim() });
            await manager.update(ledger_entry_document_entity_1.LedgerEntryDocument, { entry_id: id }, { active_key: null });
        });
        return this.detail(tenantId, id);
    }
    async removeDraft(tenantId, id) {
        const entry = await this.find(tenantId, id);
        const result = await this.dataSource.getRepository(ledger_entry_entity_1.LedgerEntry).delete({ id: entry.id, status: 'draft' });
        if (!result.affected)
            throw new common_1.BadRequestException('Solo se pueden eliminar borradores');
    }
    async closePeriod(tenantId, userId, fiscalId, period) {
        const settings = await this.setup.requireSettings(tenantId, fiscalId);
        await this.dataSource.transaction(async (manager) => {
            await this.lock(manager, settings);
            const drafts = await manager.countBy(ledger_entry_entity_1.LedgerEntry, { fiscal_configuration_id: fiscalId, period, status: 'draft' });
            if (drafts)
                throw new common_1.BadRequestException(`Quedan ${drafts} borradores: contabilízalos o elimínalos antes de cerrar`);
            if (await this.isClosed(fiscalId, period, manager))
                return;
            await manager.insert(ledger_period_entity_1.LedgerPeriod, {
                tenant_id: tenantId,
                fiscal_configuration_id: fiscalId,
                period,
                closed_by: userId,
                closed_at: new Date(),
            });
        });
    }
    async reopenPeriod(tenantId, fiscalId, period) {
        await this.setup.assertFiscal(tenantId, fiscalId);
        await this.dataSource.getRepository(ledger_period_entity_1.LedgerPeriod).delete({ tenant_id: tenantId, fiscal_configuration_id: fiscalId, period });
    }
    async exportExcel(tenantId, fiscalId, period, entryId) {
        const fiscal = await this.setup.assertFiscal(tenantId, fiscalId);
        const entries = await this.dataSource.getRepository(ledger_entry_entity_1.LedgerEntry).find({
            where: {
                tenant_id: tenantId,
                fiscal_configuration_id: fiscalId,
                ...(entryId ? { id: entryId } : { period, status: (0, typeorm_1.In)(['draft', 'posted']) }),
            },
            order: { type: 'ASC', date: 'ASC', number: 'ASC' },
        });
        if (!entries.length)
            throw new common_1.BadRequestException('No hay pólizas para exportar');
        const ids = entries.map((entry) => entry.id);
        const [lines, documents] = await Promise.all([
            this.lineViews(ids),
            this.dataSource.getRepository(ledger_entry_document_entity_1.LedgerEntryDocument).find({ where: { entry_id: (0, typeorm_1.In)(ids) }, order: { date: 'ASC' } }),
        ]);
        const heads = new Map(entries.map((entry) => [
            entry.id,
            {
                type: general_ledger_constants_1.ENTRY_TYPE_LABELS[entry.type],
                number: entry.number ?? '',
                date: (0, ledger_postings_util_1.shortDate)(entry.date),
                concept: entry.concept,
                status: STATUS_LABELS[entry.status],
            },
        ]));
        const order = new Map(ids.map((id, index) => [id, index]));
        const byEntry = (rows) => [...rows].sort((a, b) => order.get(a.entry_id) - order.get(b.entry_id));
        const single = entryId ? entries[0] : null;
        const subtitle = (0, excel_export_util_1.buildExportSubtitle)([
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
        const buffer = await (0, excel_export_util_1.buildStyledExcelWorkbook)([
            {
                sheetName: 'Movimientos',
                title: single ? `Póliza de ${general_ledger_constants_1.ENTRY_TYPE_LABELS[single.type]} ${single.number ?? '(borrador)'}` : 'Pólizas del mes',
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
                    document_date: (0, ledger_postings_util_1.shortDate)(document.date),
                    folio: document.folio ?? '',
                    invoice_folio: document.invoice_folio ?? '',
                    uuid: document.uuid ?? '',
                    rfc: document.rfc ?? '',
                    name: document.name ?? '',
                    total: Number(document.total),
                })),
            },
        ]);
        const name = single ? `poliza-${general_ledger_constants_1.ENTRY_TYPE_LABELS[single.type].toLowerCase()}-${single.number ?? 'borrador'}` : 'polizas';
        return { buffer, filename: `${name}-${single?.period ?? period}.xlsx` };
    }
    async loadRules(settings, period, rules) {
        const [year, month] = period.split('-').map(Number);
        const scope = {
            tenantId: settings.tenant_id,
            fiscalId: settings.fiscal_configuration_id,
            from: `${period}-01`,
            to: `${period}-${new Date(Date.UTC(year, month, 0)).getUTCDate()}`,
            costMethod: settings.cost_method,
        };
        const results = await Promise.all(rules.map((rule) => this.sources.load(rule.key, scope)));
        return new Map(rules.map((rule, index) => [rule.key, results[index]]));
    }
    async claimed(manager, fiscalId, period) {
        const rows = await manager.query(`SELECT d.source_type, d.source_id FROM gl_entry_documents d
       JOIN gl_entries e ON e.id = d.entry_id
       WHERE e.fiscal_configuration_id = ? AND d.active_key = 1
         AND e.period >= ?`, [fiscalId, `${Number(period.slice(0, 4)) - 1}-01`]);
        return new Set(rows.map((row) => `${row.source_type}|${row.source_id}`));
    }
    async changedSources(fiscalId, period) {
        const rows = await this.dataSource.query(`SELECT e.rule_key, d.folio, d.date, e.type, e.number, so.general_status = 'Cancelada' AS cancelled
       FROM gl_entries e
       JOIN gl_entry_documents d ON d.entry_id = e.id AND d.source_type = 'sales_order'
       JOIN inv_s_sales_orders so ON so.id = d.source_id
       WHERE e.fiscal_configuration_id = ? AND e.period = ? AND e.status = 'posted'
         AND (so.general_status = 'Cancelada'
           OR (e.rule_key = 'sales' AND COALESCE(so.currency, 'MXN') = 'MXN' AND ABS(so.total - d.total) >= 0.01))`, [fiscalId, period]);
        return rows.map((row) => ({
            rule: row.rule_key,
            folio: row.folio,
            date: row.date,
            reason: `${Number(row.cancelled) ? 'Se canceló' : 'Cambió su total'} después de contabilizarse en ${general_ledger_constants_1.ENTRY_TYPE_LABELS[row.type]} ${row.number}`,
        }));
    }
    async lineViews(entryIds) {
        const rows = await this.dataSource.query(`SELECT l.entry_id, l.line_number, l.account_id, a.code AS account_code, a.name AS account_name, l.reference,
              l.description, l.debit, l.credit, l.billing_branch_id, b.code AS branch
       FROM gl_entry_lines l
       JOIN gl_accounts a ON a.id = l.account_id
       LEFT JOIN billing_branches b ON b.id = l.billing_branch_id
       WHERE l.entry_id IN (?) ORDER BY l.entry_id, l.line_number`, [entryIds]);
        return rows.map((row) => ({
            ...row,
            debit: Number(row.debit),
            credit: Number(row.credit),
        }));
    }
    async find(tenantId, id, manager = this.dataSource.manager) {
        const entry = await manager.findOneBy(ledger_entry_entity_1.LedgerEntry, { id, tenant_id: tenantId });
        if (!entry)
            throw new common_1.NotFoundException('No se encontró la póliza');
        return entry;
    }
    async assertLines(manager, fiscalId, lines) {
        if (lines.some((line) => (line.debit > 0) === (line.credit > 0))) {
            throw new common_1.BadRequestException('Cada movimiento lleva un cargo o un abono, no los dos');
        }
        const ids = [...new Set(lines.map((line) => line.account_id))];
        const valid = await manager.countBy(ledger_account_entity_1.LedgerAccount, {
            id: (0, typeorm_1.In)(ids),
            fiscal_configuration_id: fiscalId,
            is_postable: true,
        });
        if (valid !== ids.length)
            throw new common_1.BadRequestException('Una de las cuentas no recibe movimientos');
    }
    async lock(manager, settings) {
        await manager.query('SELECT id FROM gl_settings WHERE id = ? FOR UPDATE', [settings.id]);
    }
    async lastNumber(manager, settings, type, scope) {
        const [row] = await manager.query('SELECT COALESCE(MAX(number), 0) AS last FROM gl_entries WHERE fiscal_configuration_id = ? AND type = ? AND number_scope = ?', [settings.fiscal_configuration_id, type, scope]);
        return Number(row.last);
    }
    isClosed(fiscalId, period, manager = this.dataSource.manager) {
        return manager.existsBy(ledger_period_entity_1.LedgerPeriod, { fiscal_configuration_id: fiscalId, period });
    }
    async assertOpen(manager, fiscalId, period) {
        if (await this.isClosed(fiscalId, period, manager)) {
            throw new common_1.BadRequestException('El mes está cerrado. Reábrelo para hacer cambios');
        }
    }
};
exports.LedgerEntriesService = LedgerEntriesService;
exports.LedgerEntriesService = LedgerEntriesService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        ledger_setup_service_1.LedgerSetupService,
        ledger_source_service_1.LedgerSourceService])
], LedgerEntriesService);
const unclaimed = (documents, claimed) => documents.filter((document) => !claimed.has(`${document.source_type}|${document.source_id}`));
function documentRow(entryId, document) {
    return {
        id: (0, crypto_1.randomUUID)(),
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
function entryView(entry) {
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
async function insertInParts(manager, target, rows, size = 500) {
    for (let index = 0; index < rows.length; index += size) {
        await manager.createQueryBuilder().insert().into(target).values(rows.slice(index, index + size)).updateEntity(false).execute();
    }
}
function activeRules(settings) {
    return settings.rules.filter((rule) => rule.enabled && !(rule.key === 'cost_of_sales' && settings.cost_method === 'purchases'));
}
//# sourceMappingURL=ledger-entries.service.js.map