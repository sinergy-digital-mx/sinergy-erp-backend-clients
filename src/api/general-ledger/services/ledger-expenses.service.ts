import { BadRequestException, Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { DataSource, In } from 'typeorm';
import { LedgerAccount } from '../../../entities/general-ledger/ledger-account.entity';
import { LedgerEntryDocument } from '../../../entities/general-ledger/ledger-entry-document.entity';
import type { LedgerSettings } from '../../../entities/general-ledger/ledger-settings.entity';
import type { ExpenseChoice } from '../dto/general-ledger.dto';
import { ReceivedInvoice } from '../../../entities/general-ledger/received-invoice.entity';
import { cleanRfc } from '../../electronic-invoicing/utils/invoice-owner.util';
import { parseReceivedCfdi, ReceivedCfdi, summarizeReceived } from '../utils/received-cfdi.util';
import { LedgerEntriesService } from './ledger-entries.service';
import { LedgerSetupService } from './ledger-setup.service';

const SOURCE = 'received_cfdi';
const OPERATIONS = ['02', '03', '06', '85'];
const DATE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

export interface ExpensePreview {
  file: string;
  /** Por qué no se puede contabilizar. */
  error: string | null;
  cfdi: ReceivedCfdi | null;
  /** Cuenta que se usó la última vez con ese proveedor. */
  account_id: string | null;
  /** El proveedor también está en Compras: podría estar capturada dos veces. */
  is_vendor: boolean;
}

/** Gastos a partir del XML de su factura: renta, luz, gasolina, honorarios. */
@Injectable()
export class LedgerExpensesService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly setup: LedgerSetupService,
    private readonly entries: LedgerEntriesService,
  ) {}

  async preview(
    tenantId: string,
    fiscalId: string,
    files: Array<{ originalname: string; buffer: Buffer }>,
  ): Promise<ExpensePreview[]> {
    await this.setup.requireSettings(tenantId, fiscalId);
    const fiscal = await this.setup.assertFiscal(tenantId, fiscalId);
    const companies: Array<{ rfc: string; razon_social: string }> = await this.dataSource.query(
      'SELECT rfc, razon_social FROM fiscal_configurations WHERE tenant_id = ?',
      [tenantId],
    );
    const seen = new Set<string>();
    const items: ExpensePreview[] = files.map((file) => {
      const item = { file: fileName(file.originalname), error: null, cfdi: null, account_id: null, is_vendor: false };
      try {
        const cfdi = parseReceivedCfdi(file.buffer.toString('utf8'));
        const wrong = wrongOwner(cfdi, fiscal, companies);
        if (wrong) return { ...item, cfdi, error: wrong };
        if (seen.has(cfdi.uuid)) return { ...item, cfdi, error: 'La subiste dos veces' };
        seen.add(cfdi.uuid);
        return { ...item, cfdi };
      } catch (error) {
        return { ...item, error: (error as Error).message };
      }
    });

    const cfdis = items.filter((item) => item.cfdi && !item.error).map((item) => item.cfdi!);
    if (!cfdis.length) return items;
    const [used, accounts, vendors] = await Promise.all([
      this.usedUuids(cfdis.map((cfdi) => cfdi.uuid)),
      this.lastAccounts(fiscalId, [...new Set(cfdis.map((cfdi) => cfdi.rfc))]),
      this.dataSource.query('SELECT DISTINCT UPPER(rfc) AS rfc FROM vendors WHERE tenant_id = ? AND rfc IN (?)', [
        tenantId,
        cfdis.map((cfdi) => cfdi.rfc),
      ]) as Promise<Array<{ rfc: string }>>,
    ]);
    const vendorRfcs = new Set(vendors.map((vendor) => vendor.rfc));
    return items.map((item) => {
      if (!item.cfdi || item.error) return item;
      return {
        ...item,
        error: used.has(item.cfdi.uuid) ? 'Ya está en una póliza' : null,
        account_id: accounts.get(item.cfdi.rfc) ?? null,
        is_vendor: vendorRfcs.has(item.cfdi.rfc),
      };
    });
  }

  /** Un borrador por factura, con fecha del pago: en ese mes cuentan el IVA y la declaración de proveedores. */
  async save(
    tenantId: string,
    userId: string | null,
    fiscalId: string,
    files: Array<{ originalname: string; buffer: Buffer }>,
    rawItems: string,
  ): Promise<{ entries: number }> {
    const settings = await this.setup.requireSettings(tenantId, fiscalId);
    const choices = parseChoices(rawItems);
    const previews = await this.preview(tenantId, fiscalId, files);
    const selected = choices.map((choice) => {
      const item = previews.find((preview) => preview.cfdi?.uuid === choice.uuid && !preview.error);
      if (!item) {
        const failed = previews.find((preview) => preview.cfdi?.uuid === choice.uuid);
        throw new BadRequestException(failed ? `${failed.cfdi!.folio}: ${failed.error}` : 'Falta el XML de una factura');
      }
      if (choice.paid_on.slice(0, 7) < item.cfdi!.date.slice(0, 7)) {
        throw new BadRequestException(`${item.cfdi!.folio}: el pago no puede ser de un mes anterior a la factura`);
      }
      return { choice, cfdi: item.cfdi! };
    });
    await this.assertAccounts(fiscalId, choices);

    let saved = 0;
    for (const { choice, cfdi } of selected) {
      try {
        await this.createEntry(tenantId, userId, settings, choice, cfdi);
        const file = files.find((_, index) => previews[index].cfdi?.uuid === cfdi.uuid);
        if (file) await this.keepXml(tenantId, fiscalId, file.buffer.toString('utf8'));
        saved++;
      } catch (error) {
        if (!saved) throw error;
        // Las anteriores ya quedaron: se dice cuáles faltan en vez de deshacer lo bueno.
        throw new BadRequestException(
          `Se guardaron ${saved} de ${selected.length}. ${cfdi.folio}: ${(error as Error).message}`,
        );
      }
    }
    return { entries: saved };
  }

  /** Guarda el XML con las facturas recibidas: hace falta para la devolución de IVA. */
  private async keepXml(tenantId: string, fiscalId: string, xml: string): Promise<void> {
    const { receiver_rfc, ...values } = summarizeReceived(xml);
    await this.dataSource
      .getRepository(ReceivedInvoice)
      .createQueryBuilder()
      .insert()
      .values({ ...values, xml, tenant_id: tenantId, fiscal_configuration_id: fiscalId })
      .orIgnore()
      .updateEntity(false)
      .execute();
  }

  private async createEntry(
    tenantId: string,
    userId: string | null,
    settings: LedgerSettings,
    choice: ExpenseChoice,
    cfdi: ReceivedCfdi,
  ): Promise<void> {
    const money = settings.accounts[choice.paid_with === 'cash' ? 'cash' : 'bank_transfer']!;
    const incomeTaxCode = choice.operation === '06' ? '216-003' : '216-004';
    const lines = [
      { account_id: choice.account_id, debit: cfdi.expense, credit: 0 },
      { account_id: settings.accounts.input_vat_paid!, debit: cfdi.vat, credit: 0 },
      { account_id: money, debit: 0, credit: cfdi.total },
    ];
    if (cfdi.vat_withheld) {
      lines.push({ account_id: await this.setup.ensureAccount(settings, '216-010'), debit: 0, credit: cfdi.vat_withheld });
    }
    if (cfdi.income_tax_withheld) {
      lines.push({
        account_id: await this.setup.ensureAccount(settings, incomeTaxCode),
        debit: 0,
        credit: cfdi.income_tax_withheld,
      });
    }
    await this.entries.createWithDocument(
      tenantId,
      userId,
      {
        fiscal_configuration_id: settings.fiscal_configuration_id,
        type: 'expense',
        date: choice.paid_on,
        concept: cfdi.name.toUpperCase().slice(0, 200),
        lines: lines
          .filter((line) => line.debit || line.credit)
          .map((line) => ({ ...line, reference: cfdi.folio.slice(0, 60), description: cfdi.description || cfdi.name.slice(0, 200) })),
      },
      {
        id: randomUUID(),
        source_type: SOURCE,
        source_id: cfdi.uuid,
        active_key: 1,
        date: cfdi.date,
        folio: cfdi.folio.slice(0, 60),
        invoice_folio: cfdi.folio.slice(0, 60),
        uuid: cfdi.uuid,
        rfc: cfdi.rfc,
        name: cfdi.name.slice(0, 200),
        total: cfdi.total,
        tax_detail: { ...cfdi.tax_detail, operation: choice.operation },
      },
    );
  }

  private async usedUuids(uuids: string[]): Promise<Set<string>> {
    const rows = await this.dataSource
      .getRepository(LedgerEntryDocument)
      .find({ where: { source_type: SOURCE, source_id: In(uuids), active_key: 1 }, select: ['id', 'source_id'] });
    return new Set(rows.map((row) => row.source_id));
  }

  private async lastAccounts(fiscalId: string, rfcs: string[]): Promise<Map<string, string>> {
    const rows: Array<{ rfc: string; account_id: string }> = await this.dataSource.query(
      `SELECT d.rfc, l.account_id
       FROM gl_entry_documents d
       JOIN gl_entries e ON e.id = d.entry_id AND e.status <> 'cancelled'
       JOIN gl_entry_lines l ON l.entry_id = e.id AND l.line_number = 1
       JOIN gl_accounts a ON a.id = l.account_id AND a.is_active = 1 AND a.is_postable = 1
       WHERE e.fiscal_configuration_id = ? AND d.source_type = ? AND d.rfc IN (?)
       ORDER BY e.date, e.created_at`,
      [fiscalId, SOURCE, rfcs],
    );
    return new Map(rows.map((row) => [row.rfc, row.account_id]));
  }

  private async assertAccounts(fiscalId: string, choices: ExpenseChoice[]): Promise<void> {
    const ids = [...new Set(choices.map((choice) => choice.account_id))];
    const valid = await this.dataSource.getRepository(LedgerAccount).countBy({
      id: In(ids),
      fiscal_configuration_id: fiscalId,
      is_postable: true,
      is_active: true,
    });
    if (valid !== ids.length) throw new BadRequestException('Elige a qué cuenta va cada gasto');
  }
}

/** Por qué la factura no es un gasto de esta razón social, dicho con nombres. null si sí lo es. */
function wrongOwner(
  cfdi: ReceivedCfdi,
  fiscal: { rfc: string; razon_social: string },
  companies: Array<{ rfc: string; razon_social: string }>,
): string | null {
  const receiver = cleanRfc(cfdi.receiver_rfc);
  if (receiver === cleanRfc(fiscal.rfc)) return null;
  const issuer = companies.find((company) => cleanRfc(company.rfc) === cleanRfc(cfdi.rfc));
  if (issuer) return `La emitió ${issuer.razon_social}: es una venta, no un gasto`;
  const own = companies.find((company) => cleanRfc(company.rfc) === receiver);
  if (own) return `Es de ${own.razon_social}, no de ${fiscal.razon_social}. Cambia de razón social arriba y súbela ahí`;
  return `Está a nombre de ${receiver}, no de ${fiscal.razon_social} (${fiscal.rfc})`;
}

function parseChoices(raw: string): ExpenseChoice[] {
  let items: ExpenseChoice[];
  try {
    items = JSON.parse(raw);
  } catch {
    items = [];
  }
  if (!Array.isArray(items) || !items.length) throw new BadRequestException('Elige al menos una factura');
  for (const item of items) {
    if (!item?.account_id) throw new BadRequestException('Elige a qué cuenta va cada gasto');
    if (!DATE.test(item.paid_on ?? '')) throw new BadRequestException('Revisa la fecha de pago');
    if (!['bank', 'cash'].includes(item.paid_with)) throw new BadRequestException('Elige con qué se pagó');
    if (!OPERATIONS.includes(item.operation)) throw new BadRequestException('El tipo de gasto no es válido');
  }
  return items;
}

/** Multer entrega el nombre en latin1; los acentos llegan rotos sin esto. */
const fileName = (name: string): string => Buffer.from(name, 'latin1').toString('utf8').slice(0, 120);
