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
exports.entryName = exports.LedgerBanksService = void 0;
exports.monthRange = monthRange;
const common_1 = require("@nestjs/common");
const crypto_1 = require("crypto");
const typeorm_1 = require("typeorm");
const excel_export_util_1 = require("../../../common/utils/excel-export.util");
const pdf_text_util_1 = require("../../../common/utils/pdf-text.util");
const bank_account_entity_1 = require("../../../entities/accounting/bank-account.entity");
const bank_movement_entity_1 = require("../../../entities/general-ledger/bank-movement.entity");
const ledger_account_entity_1 = require("../../../entities/general-ledger/ledger-account.entity");
const ai_client_service_1 = require("../../ai/services/ai-client.service");
const general_ledger_constants_1 = require("../general-ledger.constants");
const bank_match_util_1 = require("../utils/bank-match.util");
const bank_statement_util_1 = require("../utils/bank-statement.util");
const ledger_postings_util_1 = require("../utils/ledger-postings.util");
const ledger_entries_service_1 = require("./ledger-entries.service");
const ledger_setup_service_1 = require("./ledger-setup.service");
const WINDOW_DAYS = 7;
const PDF_CHUNK = 110;
let LedgerBanksService = class LedgerBanksService {
    dataSource;
    setup;
    entries;
    ai;
    constructor(dataSource, setup, entries, ai) {
        this.dataSource = dataSource;
        this.setup = setup;
        this.entries = entries;
        this.ai = ai;
    }
    async accounts(tenantId, fiscalId) {
        await this.setup.assertFiscal(tenantId, fiscalId);
        const [accounts, last] = await Promise.all([
            this.dataSource.getRepository(bank_account_entity_1.BankAccount).find({
                where: { tenant_id: tenantId, fiscal_configuration_id: fiscalId, is_active: true },
                order: { name: 'ASC' },
            }),
            this.dataSource.query(`SELECT bank_account_id, DATE_FORMAT(MAX(date), '%Y-%m-%d') AS last_date FROM gl_bank_movements
         WHERE fiscal_configuration_id = ? GROUP BY bank_account_id`, [fiscalId]),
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
    async setLedgerAccount(tenantId, fiscalId, bankId, accountId) {
        const bank = await this.bank(tenantId, fiscalId, bankId);
        if (accountId) {
            const valid = await this.dataSource.getRepository(ledger_account_entity_1.LedgerAccount).existsBy({
                id: accountId,
                fiscal_configuration_id: fiscalId,
                type: 'asset',
                is_postable: true,
                is_active: true,
            });
            if (!valid)
                throw new common_1.BadRequestException('Elige una cuenta de banco que reciba movimientos');
        }
        await this.dataSource.getRepository(bank_account_entity_1.BankAccount).update(bank.id, { ledger_account_id: accountId });
    }
    async importStatement(tenantId, userId, fiscalId, bankId, file) {
        await this.setup.requireSettings(tenantId, fiscalId);
        const bank = await this.bank(tenantId, fiscalId, bankId);
        const rows = await this.read(tenantId, file);
        if (!rows.length)
            throw new common_1.BadRequestException('El archivo no trae movimientos');
        const keys = (0, bank_statement_util_1.fingerprints)(rows);
        const repo = this.dataSource.getRepository(bank_movement_entity_1.BankMovement);
        const importId = (0, crypto_1.randomUUID)();
        const known = new Set();
        for (let index = 0; index < keys.length; index += 500) {
            const found = await repo.find({
                where: { bank_account_id: bank.id, fingerprint: (0, typeorm_1.In)(keys.slice(index, index + 500)) },
                select: ['id', 'fingerprint'],
            });
            found.forEach((row) => known.add(row.fingerprint));
        }
        const fresh = rows.flatMap((row, index) => known.has(keys[index])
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
            ]);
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
            broken: (0, bank_statement_util_1.brokenBalances)(rows),
        };
    }
    async removeImport(tenantId, fiscalId, importId) {
        const result = await this.dataSource
            .getRepository(bank_movement_entity_1.BankMovement)
            .delete({ tenant_id: tenantId, fiscal_configuration_id: fiscalId, import_id: importId });
        return { removed: result.affected ?? 0 };
    }
    async movements(tenantId, fiscalId, bankId, period) {
        const settings = await this.setup.requireSettings(tenantId, fiscalId);
        const bank = await this.bank(tenantId, fiscalId, bankId);
        const { from, to } = monthRange(period);
        const accountIds = bankLedgerAccounts(settings, bank);
        const repo = this.dataSource.getRepository(bank_movement_entity_1.BankMovement);
        const [movements, entries, ledgerBalance] = await Promise.all([
            repo
                .createQueryBuilder('m')
                .where('m.bank_account_id = :bankId AND m.date BETWEEN :from AND :to', { bankId, from, to })
                .orderBy('m.date', 'ASC')
                .addOrderBy('m.created_at', 'ASC')
                .addOrderBy('m.position', 'ASC')
                .getMany(),
            this.bankEntries(fiscalId, accountIds, (0, ledger_postings_util_1.addDays)(from, -WINDOW_DAYS), (0, ledger_postings_util_1.addDays)(to, WINDOW_DAYS)),
            this.ledgerBalance(fiscalId, accountIds, to),
        ]);
        await this.autoMatch(movements, entries);
        const heads = new Map(entries.map((entry) => [entry.id, entry]));
        const outside = movements.filter((row) => row.entry_id && !heads.has(row.entry_id)).map((row) => row.entry_id);
        for (const head of await this.heads(fiscalId, outside))
            heads.set(head.id, head);
        const unmatched = movements.filter((row) => !row.entry_id);
        const registered = await this.registered(tenantId, fiscalId, unmatched, from, to);
        const rows = movements.map((row) => {
            const entry = row.entry_id ? heads.get(row.entry_id) : undefined;
            const payment = registered.get(row.id);
            const state = entry ? 'matched' : payment ? 'registered' : 'missing';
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
        const loadedTo = rows.length ? rows[rows.length - 1].date : null;
        const notInBank = entries
            .filter((entry) => loadedTo && entry.date >= from && entry.date <= loadedTo)
            .map((entry) => ({ ...entry, pending: (0, ledger_postings_util_1.round2)(entry.amount - entry.covered) }))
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
    async options(tenantId, fiscalId, movementId, search) {
        const settings = await this.setup.requireSettings(tenantId, fiscalId);
        const movement = await this.movement(tenantId, fiscalId, movementId);
        const bank = await this.bank(tenantId, fiscalId, movement.bank_account_id);
        const amount = Number(movement.amount);
        const entries = await this.bankEntries(fiscalId, bankLedgerAccounts(settings, bank), (0, ledger_postings_util_1.addDays)(movement.date, -45), (0, ledger_postings_util_1.addDays)(movement.date, 45));
        const like = search?.trim().toLowerCase();
        return entries
            .map((entry) => ({ ...entry, pending: (0, ledger_postings_util_1.round2)(entry.amount - entry.covered) }))
            .filter((entry) => Math.abs(entry.pending) >= 0.01 && Math.sign(entry.pending) === Math.sign(amount))
            .filter((entry) => !like || `${entry.concept} ${entry.number ?? ''} ${Math.abs(entry.amount)}`.toLowerCase().includes(like))
            .sort((a, b) => Number(Math.abs(a.pending - amount) >= 0.01) - Number(Math.abs(b.pending - amount) >= 0.01) ||
            (0, bank_match_util_1.commonWords)(movement.description, b.concept) - (0, bank_match_util_1.commonWords)(movement.description, a.concept) ||
            (0, bank_match_util_1.daysBetween)(a.date, movement.date) - (0, bank_match_util_1.daysBetween)(b.date, movement.date))
            .slice(0, 30)
            .map(({ covered, ...entry }) => entry);
    }
    async link(tenantId, fiscalId, movementId, entryId) {
        const movement = await this.movement(tenantId, fiscalId, movementId);
        if (entryId) {
            const settings = await this.setup.requireSettings(tenantId, fiscalId);
            const bank = await this.bank(tenantId, fiscalId, movement.bank_account_id);
            const [entry] = await this.bankEntries(fiscalId, bankLedgerAccounts(settings, bank), null, null, entryId);
            if (!entry)
                throw new common_1.BadRequestException('Esa póliza no mueve esta cuenta de banco');
            const amount = Number(movement.amount);
            const own = movement.entry_id === entryId ? amount : 0;
            const pending = (0, ledger_postings_util_1.round2)(entry.amount - entry.covered + own);
            if (Math.sign(pending) !== Math.sign(amount) || Math.abs(amount) > Math.abs(pending) + 0.005) {
                throw new common_1.BadRequestException(`A esa póliza le faltan ${Math.abs(pending).toFixed(2)} en el banco y este movimiento es de ${Math.abs(amount).toFixed(2)}`);
            }
        }
        await this.dataSource
            .getRepository(bank_movement_entity_1.BankMovement)
            .update(movement.id, { entry_id: entryId, match_kind: entryId ? 'manual' : 'none' });
    }
    async createEntries(tenantId, userId, fiscalId, ids, accountId, concept) {
        const settings = await this.setup.requireSettings(tenantId, fiscalId);
        const movements = await this.dataSource.getRepository(bank_movement_entity_1.BankMovement).find({
            where: { id: (0, typeorm_1.In)(ids), tenant_id: tenantId, fiscal_configuration_id: fiscalId },
            order: { date: 'ASC', position: 'ASC' },
        });
        let saved = 0;
        for (const movement of movements) {
            if (movement.entry_id && (await this.heads(fiscalId, [movement.entry_id])).length)
                continue;
            const bank = await this.bank(tenantId, fiscalId, movement.bank_account_id);
            const [bankAccount] = bankLedgerAccounts(settings, bank);
            if (bankAccount === accountId)
                throw new common_1.BadRequestException('Elige una cuenta distinta a la del banco');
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
                await this.dataSource.getRepository(bank_movement_entity_1.BankMovement).update(movement.id, { entry_id: entry.id, match_kind: 'manual' });
                saved++;
            }
            catch (error) {
                if (!saved)
                    throw error;
                throw new common_1.BadRequestException(`Se crearon ${saved} de ${movements.length}. ${error.message}`);
            }
        }
        if (!saved)
            throw new common_1.BadRequestException('Esos movimientos ya tienen póliza');
        return { entries: saved };
    }
    async exportExcel(tenantId, fiscalId, bankId, period) {
        const [fiscal, bank, result] = await Promise.all([
            this.setup.assertFiscal(tenantId, fiscalId),
            this.bank(tenantId, fiscalId, bankId),
            this.movements(tenantId, fiscalId, bankId, period),
        ]);
        const subtitle = (0, excel_export_util_1.buildExportSubtitle)([`${fiscal.razon_social} · ${fiscal.rfc}`, `${bank.name} · ${bank.account_number}`, `Periodo ${period}`]);
        const states = {
            matched: 'Con póliza',
            registered: 'Registrado, falta su póliza',
            missing: 'No está en el sistema',
        };
        const buffer = await (0, excel_export_util_1.buildStyledExcelWorkbook)([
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
                    date: (0, ledger_postings_util_1.shortDate)(row.date),
                    description: row.description,
                    reference: row.reference ?? '',
                    deposit: row.amount > 0 ? row.amount : null,
                    withdrawal: row.amount < 0 ? -row.amount : null,
                    balance: row.balance,
                    entry: row.entry ? (0, exports.entryName)(row.entry) : '',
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
                rows: result.not_in_bank.map((entry) => ({ ...entry, date: (0, ledger_postings_util_1.shortDate)(entry.date), entry: (0, exports.entryName)(entry) })),
            },
        ]);
        return { buffer, filename: `banco-${bank.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${period}.xlsx` };
    }
    async read(tenantId, file) {
        if (file.buffer.subarray(0, 5).toString('latin1') !== '%PDF-') {
            try {
                return (0, bank_statement_util_1.readSheet)(file.buffer);
            }
            catch (error) {
                throw new common_1.BadRequestException(error.message);
            }
        }
        const lines = await (0, pdf_text_util_1.pdfLines)(file.buffer);
        const ask = (content) => this.ai.structured(tenantId, {
            system: bank_statement_util_1.STATEMENT_INSTRUCTIONS,
            content,
            schema: bank_statement_util_1.STATEMENT_SCHEMA,
            maxTokens: 20000,
            timeoutMs: 240_000,
            refusalMessage: 'La IA no pudo leer el estado de cuenta. Sube el Excel del banco.',
        });
        if (lines.length < 5) {
            return (0, bank_statement_util_1.oldestFirst)((0, bank_statement_util_1.fromAi)(await ask([{ type: 'document', data: file.buffer.toString('base64') }, { type: 'text', text: 'Copia los movimientos.' }])));
        }
        const head = lines.slice(0, 25).join('\n');
        const parts = splitLines(lines);
        const results = [];
        for (let index = 0; index < parts.length; index += 4) {
            const batch = await Promise.all(parts.slice(index, index + 4).map((part) => ask([{ type: 'text', text: `Encabezado del documento, solo como referencia:\n${head}\n\nCopia los movimientos de esta parte:\n${part.join('\n')}` }])));
            results.push(...batch.map(bank_statement_util_1.fromAi));
        }
        return (0, bank_statement_util_1.oldestFirst)(results.flat());
    }
    async autoMatch(movements, entries) {
        const repo = this.dataSource.getRepository(bank_movement_entity_1.BankMovement);
        const linked = movements.filter((row) => row.entry_id);
        if (linked.length) {
            const alive = new Set(entries.map((entry) => entry.id));
            const doubtful = linked.filter((row) => !alive.has(row.entry_id));
            const still = new Set((await this.heads(doubtful[0]?.fiscal_configuration_id ?? '', doubtful.map((row) => row.entry_id))).map((head) => head.id));
            const lost = doubtful.filter((row) => !still.has(row.entry_id));
            if (lost.length) {
                await repo.update({ id: (0, typeorm_1.In)(lost.map((row) => row.id)) }, { entry_id: null, match_kind: null });
                lost.forEach((row) => Object.assign(row, { entry_id: null, match_kind: null }));
            }
        }
        const free = movements.filter((row) => !row.entry_id && row.match_kind !== 'none');
        const available = new Map(entries.map((entry) => [entry.id, (0, ledger_postings_util_1.round2)(entry.amount - entry.covered)]));
        const open = entries.filter((entry) => Math.abs(available.get(entry.id)) >= 0.01);
        if (!free.length || !open.length)
            return;
        const matches = (0, bank_match_util_1.matchMovements)(free.map((row) => ({
            id: row.id,
            date: row.date,
            amount: Number(row.amount),
            text: `${row.description} ${row.reference ?? ''}`,
        })), await this.candidates(open), available);
        const byEntry = new Map(entries.map((entry) => [entry.id, entry]));
        for (const row of free) {
            const entryId = matches.get(row.id);
            if (!entryId)
                continue;
            Object.assign(row, { entry_id: entryId, match_kind: 'auto' });
            const entry = byEntry.get(entryId);
            entry.covered = (0, ledger_postings_util_1.round2)(entry.covered + Number(row.amount));
        }
        const groups = new Map();
        matches.forEach((entryId, id) => groups.set(entryId, [...(groups.get(entryId) ?? []), id]));
        for (const [entryId, ids] of groups)
            await repo.update({ id: (0, typeorm_1.In)(ids) }, { entry_id: entryId, match_kind: 'auto' });
    }
    async candidates(entries) {
        const ids = entries.map((entry) => entry.id);
        const [documents, lines] = await Promise.all([
            this.dataSource.query(`SELECT d.entry_id, DATE_FORMAT(MIN(d.date), '%Y-%m-%d') AS date, SUM(d.total) AS total,
                CONCAT_WS(' ', MAX(d.name), MAX(d.folio), MAX(d.invoice_folio), MAX(d.rfc)) AS text
         FROM gl_entry_documents d
         LEFT JOIN inv_s_sales_order_payments p ON d.source_type = 'order_payment' AND p.id = d.source_id
         WHERE d.entry_id IN (?) GROUP BY d.entry_id, COALESCE(p.receivable_payment_id, d.id)`, [ids]),
            this.dataSource.query(`SELECT l.entry_id, l.debit - l.credit AS amount, CONCAT_WS(' ', l.reference, l.description) AS text
         FROM gl_entry_lines l WHERE l.entry_id IN (?)`, [ids]),
        ]);
        const byId = new Map(entries.map((entry) => [entry.id, entry]));
        return [
            ...entries.map((entry) => ({
                entry_id: entry.id,
                date: entry.date,
                amount: (0, ledger_postings_util_1.round2)(entry.amount - entry.covered),
                text: entry.concept,
            })),
            ...lines.map((row) => ({
                entry_id: row.entry_id,
                date: byId.get(row.entry_id).date,
                amount: (0, ledger_postings_util_1.round2)(Number(row.amount)),
                text: `${row.text} ${byId.get(row.entry_id).concept}`,
            })),
            ...documents.map((row) => ({
                entry_id: row.entry_id,
                date: byId.get(row.entry_id).type === 'journal' ? byId.get(row.entry_id).date : row.date,
                amount: (0, ledger_postings_util_1.round2)(Number(row.total) * Math.sign(byId.get(row.entry_id).amount)),
                text: row.text,
            })),
        ];
    }
    async bankEntries(fiscalId, accountIds, from, to, entryId) {
        if (!accountIds.length)
            return [];
        const rows = await this.dataSource.query(`SELECT e.id, e.type, e.number, e.status, DATE_FORMAT(e.date, '%Y-%m-%d') AS date, e.concept,
              SUM(l.debit - l.credit) AS amount,
              (SELECT SUM(m.amount) FROM gl_bank_movements m WHERE m.entry_id = e.id) AS covered
       FROM gl_entries e JOIN gl_entry_lines l ON l.entry_id = e.id AND l.account_id IN (?)
       WHERE e.fiscal_configuration_id = ? AND e.status <> 'cancelled'
         AND ${entryId ? 'e.id = ?' : 'e.date BETWEEN ? AND ?'}
       GROUP BY e.id ORDER BY e.date, e.type, e.number`, entryId ? [accountIds, fiscalId, entryId] : [accountIds, fiscalId, from, to]);
        return rows
            .map((row) => ({ ...row, amount: (0, ledger_postings_util_1.round2)(Number(row.amount)), covered: (0, ledger_postings_util_1.round2)(Number(row.covered ?? 0)) }))
            .filter((row) => Math.abs(row.amount) >= 0.01);
    }
    async heads(fiscalId, ids) {
        if (!ids.length)
            return [];
        return this.dataSource.query(`SELECT id, type, number, status, DATE_FORMAT(date, '%Y-%m-%d') AS date, concept FROM gl_entries
       WHERE fiscal_configuration_id = ? AND status <> 'cancelled' AND id IN (?)`, [fiscalId, ids]);
    }
    async registered(tenantId, fiscalId, movements, from, to) {
        const result = new Map();
        if (!movements.length)
            return result;
        const range = [(0, ledger_postings_util_1.addDays)(from, -WINDOW_DAYS), (0, ledger_postings_util_1.addDays)(to, WINDOW_DAYS)];
        const [collections, payments] = await Promise.all([
            this.dataSource.query(`SELECT DATE_FORMAT(MIN(p.payment_date), '%Y-%m-%d') AS date, SUM(p.amount) AS amount, GROUP_CONCAT(o.folio SEPARATOR ', ') AS folio,
                MAX(COALESCE(NULLIF(c.fiscal_razon_social, ''), NULLIF(c.company_name, ''), c.name, o.walk_in_name, 'Cliente')) AS name
         FROM inv_s_sales_order_payments p
         JOIN inv_s_sales_orders o ON o.id = p.sales_order_id
         LEFT JOIN customers c ON c.id = o.customer_id
         WHERE p.tenant_id = ? AND o.fiscal_configuration_id = ? AND p.payment_date BETWEEN ? AND ?
           AND p.payment_method NOT IN ('cash', 'credit') AND COALESCE(o.currency, 'MXN') = 'MXN'
           AND NOT EXISTS (SELECT 1 FROM gl_entry_documents d WHERE d.source_type = 'order_payment' AND d.source_id = p.id AND d.active_key = 1)
         GROUP BY COALESCE(p.receivable_payment_id, p.id)`, [tenantId, fiscalId, ...range]),
            this.dataSource.query(`SELECT DATE_FORMAT(p.payment_date, '%Y-%m-%d') AS date, SUM(p.amount) AS amount, GROUP_CONCAT(o.folio SEPARATOR ', ') AS folio,
                MAX(COALESCE(NULLIF(v.razon_social, ''), NULLIF(v.company_name, ''), v.name)) AS name
         FROM inv_s_purchase_order_payments p
         JOIN inv_s_purchase_order_batch o ON o.id = p.purchase_order_batch_id
         LEFT JOIN vendors v ON v.id = o.vendor_id
         WHERE p.tenant_id = ? AND o.fiscal_configuration_id = ? AND p.payment_date BETWEEN ? AND ?
           AND p.currency = 'MXN' AND LOWER(p.payment_method) NOT REGEXP 'cash|efectivo'
           AND NOT EXISTS (SELECT 1 FROM gl_entry_documents d WHERE d.source_type = 'vendor_payment' AND d.source_id = p.id AND d.active_key = 1)
         GROUP BY o.vendor_id, p.payment_date, COALESCE(NULLIF(p.reference_number, ''), p.id)`, [tenantId, fiscalId, ...range]),
        ]);
        const candidates = [
            ...collections.map((row) => ({ ...row, kind: 'collection', amount: Number(row.amount) })),
            ...payments.map((row) => ({ ...row, kind: 'vendor_payment', amount: -Number(row.amount) })),
        ].map((row, index) => ({ ...row, entry_id: String(index), text: `${row.name} ${row.folio}` }));
        const matches = (0, bank_match_util_1.matchMovements)(movements.map((row) => ({ id: row.id, date: row.date, amount: Number(row.amount), text: `${row.description} ${row.reference ?? ''}` })), candidates, new Map(candidates.map((row) => [row.entry_id, row.amount])));
        matches.forEach((index, id) => {
            const { kind, name, folio } = candidates[Number(index)];
            result.set(id, { kind, name, folio: folio.slice(0, 120) });
        });
        return result;
    }
    async ledgerBalance(fiscalId, accountIds, to) {
        if (!accountIds.length)
            return 0;
        const [row] = (await this.dataSource.query(`SELECT COALESCE(SUM(l.debit - l.credit), 0) AS balance FROM gl_entry_lines l
       JOIN gl_entries e ON e.id = l.entry_id AND e.status <> 'cancelled'
       WHERE e.fiscal_configuration_id = ? AND l.account_id IN (?) AND e.date <= ?`, [fiscalId, accountIds, to]));
        return (0, ledger_postings_util_1.round2)(Number(row.balance));
    }
    async bank(tenantId, fiscalId, id) {
        const bank = await this.dataSource
            .getRepository(bank_account_entity_1.BankAccount)
            .findOneBy({ id, tenant_id: tenantId, fiscal_configuration_id: fiscalId });
        if (!bank)
            throw new common_1.NotFoundException('No se encontró la cuenta de banco');
        return bank;
    }
    async movement(tenantId, fiscalId, id) {
        const movement = await this.dataSource
            .getRepository(bank_movement_entity_1.BankMovement)
            .findOneBy({ id, tenant_id: tenantId, fiscal_configuration_id: fiscalId });
        if (!movement)
            throw new common_1.NotFoundException('No se encontró el movimiento');
        return movement;
    }
};
exports.LedgerBanksService = LedgerBanksService;
exports.LedgerBanksService = LedgerBanksService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        ledger_setup_service_1.LedgerSetupService,
        ledger_entries_service_1.LedgerEntriesService,
        ai_client_service_1.AiClientService])
], LedgerBanksService);
const entryName = (entry) => `${general_ledger_constants_1.ENTRY_TYPE_LABELS[entry.type]} ${entry.number ?? '(borrador)'}`;
exports.entryName = entryName;
function monthRange(period) {
    const [year, month] = period.split('-').map(Number);
    return { from: `${period}-01`, to: `${period}-${new Date(Date.UTC(year, month, 0)).getUTCDate()}` };
}
function bankLedgerAccounts(settings, bank) {
    if (bank.ledger_account_id)
        return [bank.ledger_account_id];
    const { bank_transfer, bank_card, bank_check } = settings.accounts;
    return [...new Set([bank_transfer, bank_card, bank_check].filter((id) => !!id))];
}
function splitLines(lines) {
    const parts = [];
    let current = [];
    for (const line of lines) {
        if (current.length >= PDF_CHUNK && ((0, bank_statement_util_1.parseBankDate)(line) || /^\d{1,2}\b/.test(line))) {
            parts.push(current);
            current = [];
        }
        current.push(line);
    }
    if (current.length)
        parts.push(current);
    return parts;
}
//# sourceMappingURL=ledger-banks.service.js.map