import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { LedgerSettings } from '../../../entities/general-ledger/ledger-settings.entity';
import { ReceivedInvoice } from '../../../entities/general-ledger/received-invoice.entity';
import type { SatConnection } from '../../../entities/general-ledger/sat-connection.entity';
import { posCalendarDateSql } from '../../pos-shifts/utils/unclosed-shift-alert';
import { round2 } from '../utils/ledger-postings.util';
import { settledOn, summarizeReceived } from '../utils/received-cfdi.util';
import { periodsToGenerate } from './ledger-automation.service';
import { ExpensePreview, LedgerExpensesService } from './ledger-expenses.service';
import { LedgerSetupService } from './ledger-setup.service';

/**
 * pending: gasto sin registrar · purchase: el proveedor se captura en Compras · recorded: ya tiene póliza ·
 * dismissed: alguien la descartó · other: complementos y notas de crédito · cancelled: el proveedor la canceló.
 */
export type ReceivedState = 'pending' | 'purchase' | 'recorded' | 'dismissed' | 'other' | 'cancelled';

export interface ReceivedRow {
  uuid: string;
  type: string;
  date: string;
  folio: string | null;
  rfc: string;
  name: string;
  description: string | null;
  payment_method: string | null;
  currency: string;
  total: number;
  state: ReceivedState;
  entry_id: string | null;
}

export interface SatTypeTotal {
  type: 'I' | 'E' | 'P';
  count: number;
  total: number;
  /** En otra moneda: no se suman a los pesos. */
  foreign: number;
  cancelled: number;
}

const CHUNK = 50;

@Injectable()
export class ReceivedInvoicesService {
  private readonly logger = new Logger(ReceivedInvoicesService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly setup: LedgerSetupService,
    private readonly expenses: LedgerExpensesService,
  ) {}

  async list(tenantId: string, fiscalId: string, period: string): Promise<ReceivedRow[]> {
    await this.setup.assertFiscal(tenantId, fiscalId);
    const [year, month] = period.split('-').map(Number);
    const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const rows = await this.repo
      .createQueryBuilder('invoice')
      .where('invoice.tenant_id = :tenantId AND invoice.fiscal_configuration_id = :fiscalId', { tenantId, fiscalId })
      .andWhere('invoice.date BETWEEN :from AND :to', { from: `${period}-01`, to: `${period}-${last}` })
      .orderBy('invoice.date', 'DESC')
      .addOrderBy('invoice.name', 'ASC')
      .getMany();
    return this.withState(tenantId, rows);
  }

  /** Emitidas y recibidas del mes por tipo: facturas, notas de crédito y complementos de pago. */
  async summary(tenantId: string, fiscalId: string, period: string): Promise<{ issued: SatTypeTotal[]; received: SatTypeTotal[] }> {
    await this.setup.assertFiscal(tenantId, fiscalId);
    const [year, month] = period.split('-').map(Number);
    const range = [`${period}-01`, `${period}-${new Date(Date.UTC(year, month, 0)).getUTCDate()}`];
    type Row = { type: string; currency: string; total: string; cancelled: number; xml: string | null };
    const [issued, received] = await Promise.all([
      // Un complemento emitido se guarda en ceros: lo cobrado solo está en su XML.
      this.dataSource.query(
        `SELECT tipo_comprobante AS type, currency, total, stamp_status = 'cancelled' OR sat_status = 'Cancelado' AS cancelled,
                IF(tipo_comprobante = 'P', xml_stamped, NULL) AS xml
         FROM electronic_invoices
         WHERE tenant_id = ? AND fiscal_configuration_id = ? AND stamped_at IS NOT NULL AND tipo_comprobante IN ('I', 'E', 'P')
           AND ${posCalendarDateSql('stamped_at')} BETWEEN ? AND ?`,
        [tenantId, fiscalId, ...range],
      ) as Promise<Row[]>,
      this.dataSource.query(
        `SELECT type, currency, total, cancelled_at IS NOT NULL AS cancelled, NULL AS xml FROM sat_received_invoices
         WHERE tenant_id = ? AND fiscal_configuration_id = ? AND type IN ('I', 'E', 'P') AND date BETWEEN ? AND ?`,
        [tenantId, fiscalId, ...range],
      ) as Promise<Row[]>,
    ]);
    const totals = (rows: Row[]): SatTypeTotal[] =>
      (['I', 'E', 'P'] as const).map((type) => {
        const result: SatTypeTotal = { type, count: 0, total: 0, foreign: 0, cancelled: 0 };
        for (const row of rows.filter((item) => item.type === type)) {
          if (Number(row.cancelled)) {
            result.cancelled++;
            continue;
          }
          const { currency, total } = row.xml ? readTotal(row.xml, row) : row;
          result.count++;
          if (currency === 'MXN' || currency === 'XXX') result.total = round2(result.total + Number(total));
          else result.foreign++;
        }
        return result;
      });
    return { issued: totals(issued), received: totals(received) };
  }

  /** Mismo resultado que al subir los XML a mano, más la fecha de pago si ya llegó su complemento. */
  async preview(tenantId: string, fiscalId: string, uuids: string[]): Promise<Array<ExpensePreview & { paid_on: string | null }>> {
    const invoices = await this.active(tenantId, fiscalId, uuids);
    const items = await this.expenses.preview(tenantId, fiscalId, invoices.map(asFile));
    return Promise.all(
      items.map(async (item) => ({
        ...item,
        paid_on: item.cfdi && !item.error ? await this.paidOn(fiscalId, item.cfdi) : null,
      })),
    );
  }

  async save(tenantId: string, userId: string | null, fiscalId: string, rawItems: string): Promise<{ entries: number }> {
    let uuids: string[];
    try {
      uuids = (JSON.parse(rawItems) as Array<{ uuid: string }>).map((item) => String(item.uuid));
    } catch {
      throw new BadRequestException('Elige al menos una factura');
    }
    const invoices = await this.active(tenantId, fiscalId, uuids);
    return this.expenses.save(tenantId, userId, fiscalId, invoices.map(asFile), rawItems);
  }

  async dismiss(tenantId: string, fiscalId: string, uuids: string[], dismissed: boolean): Promise<void> {
    await this.repo.update(
      { tenant_id: tenantId, fiscal_configuration_id: fiscalId, uuid: In(uuids.map((uuid) => uuid.toUpperCase())) },
      { dismissed_at: dismissed ? new Date() : null },
    );
  }

  async xml(tenantId: string, fiscalId: string, uuid: string): Promise<{ filename: string; content: string }> {
    const [invoice] = await this.withXml(tenantId, fiscalId, [uuid]);
    return { filename: `${invoice.rfc}_${invoice.uuid}.xml`, content: invoice.xml };
  }

  /** Guarda los XML de un paquete. Repetirlo no duplica nada. */
  async store(connection: SatConnection, rfc: string, files: string[]): Promise<number> {
    const rows: Array<Partial<ReceivedInvoice>> = [];
    for (const xml of files) {
      try {
        const { receiver_rfc, ...summary } = summarizeReceived(xml);
        // Un comprobante de nómina no es un gasto con proveedor.
        if (receiver_rfc !== rfc || summary.type === 'N') continue;
        rows.push({
          ...summary,
          xml,
          tenant_id: connection.tenant_id,
          fiscal_configuration_id: connection.fiscal_configuration_id,
        });
      } catch (error) {
        this.logger.warn(`Comprobante ilegible en ${connection.fiscal_configuration_id}: ${(error as Error).message}`);
      }
    }
    for (let index = 0; index < rows.length; index += CHUNK) {
      await this.repo.createQueryBuilder().insert().values(rows.slice(index, index + CHUNK)).orIgnore().updateEntity(false).execute();
    }
    return rows.length;
  }

  /** Marca las que el proveedor canceló. `lines` es la lista de texto que entrega el SAT. */
  async markCancelled(connection: SatConnection, lines: string[]): Promise<void> {
    const uuids = lines
      .map((line) => line.split('~'))
      .filter((fields) => fields.length > 10 && fields[10].trim() === '0')
      .map((fields) => fields[0].trim().toUpperCase());
    for (let index = 0; index < uuids.length; index += 500) {
      await this.repo
        .createQueryBuilder()
        .update()
        .set({ cancelled_at: new Date() })
        .where('fiscal_configuration_id = :fiscalId AND cancelled_at IS NULL AND uuid IN (:...uuids)', {
          fiscalId: connection.fiscal_configuration_id,
          uuids: uuids.slice(index, index + 500),
        })
        .execute();
    }
  }

  /** Borradores del mes actual y del anterior para proveedores cuya cuenta ya se conoce. Nunca contabiliza. */
  async autoDraft(connection: SatConnection, today: string): Promise<number> {
    const { tenant_id: tenantId, fiscal_configuration_id: fiscalId } = connection;
    if (!(await this.dataSource.getRepository(LedgerSettings).existsBy({ fiscal_configuration_id: fiscalId }))) return 0;
    let drafts = 0;
    for (const period of periodsToGenerate(today)) {
      const pending = (await this.list(tenantId, fiscalId, period)).filter((row) => row.state === 'pending');
      for (let index = 0; index < pending.length; index += CHUNK) {
        const items = await this.preview(tenantId, fiscalId, pending.slice(index, index + CHUNK).map((row) => row.uuid));
        for (const { cfdi, error, account_id, paid_on } of items) {
          if (!cfdi || error || !account_id || !paid_on) continue;
          const choice = {
            uuid: cfdi.uuid,
            account_id,
            paid_on,
            paid_with: cfdi.payment_form === '01' ? 'cash' : 'bank',
            operation: cfdi.tax_detail.operation,
          };
          try {
            await this.save(tenantId, null, fiscalId, JSON.stringify([choice]));
            drafts++;
          } catch (failure) {
            // Por ejemplo, un mes ya cerrado: se queda por registrar.
            this.logger.warn(`Gasto ${cfdi.uuid}: ${(failure as Error).message}`);
          }
        }
      }
    }
    return drafts;
  }

  private get repo() {
    return this.dataSource.getRepository(ReceivedInvoice);
  }

  private async withState(tenantId: string, rows: ReceivedInvoice[]): Promise<ReceivedRow[]> {
    if (!rows.length) return [];
    const [documents, vendors] = await Promise.all([
      this.dataSource.query(
        `SELECT source_id, entry_id FROM gl_entry_documents
         WHERE source_type = 'received_cfdi' AND active_key = 1 AND source_id IN (?)`,
        [rows.map((row) => row.uuid)],
      ) as Promise<Array<{ source_id: string; entry_id: string }>>,
      this.dataSource.query('SELECT DISTINCT UPPER(rfc) AS rfc FROM vendors WHERE tenant_id = ? AND rfc IN (?)', [
        tenantId,
        [...new Set(rows.map((row) => row.rfc))],
      ]) as Promise<Array<{ rfc: string }>>,
    ]);
    const entries = new Map(documents.map((document) => [document.source_id, document.entry_id]));
    const vendorRfcs = new Set(vendors.map((vendor) => vendor.rfc));
    return rows.map((row) => ({
      uuid: row.uuid,
      type: row.type,
      date: row.date,
      folio: row.folio,
      rfc: row.rfc,
      name: row.name,
      description: row.description,
      payment_method: row.payment_method,
      currency: row.currency,
      total: Number(row.total),
      state: stateOf(row, entries.has(row.uuid), vendorRfcs.has(row.rfc)),
      entry_id: entries.get(row.uuid) ?? null,
    }));
  }

  private async withXml(tenantId: string, fiscalId: string, uuids: string[]): Promise<ReceivedInvoice[]> {
    const rows = await this.repo
      .createQueryBuilder('invoice')
      .addSelect('invoice.xml')
      .where('invoice.tenant_id = :tenantId AND invoice.fiscal_configuration_id = :fiscalId', { tenantId, fiscalId })
      .andWhere('invoice.uuid IN (:...uuids)', { uuids: uuids.length ? uuids.map((uuid) => uuid.toUpperCase()) : [''] })
      .getMany();
    if (!rows.length) throw new NotFoundException('No se encontró la factura');
    return rows;
  }

  private async active(tenantId: string, fiscalId: string, uuids: string[]): Promise<ReceivedInvoice[]> {
    const rows = await this.withXml(tenantId, fiscalId, uuids);
    const cancelled = rows.find((row) => row.cancelled_at);
    if (cancelled) throw new BadRequestException(`${cancelled.name} ${cancelled.folio}: el proveedor la canceló`);
    return rows;
  }

  private async paidOn(
    fiscalId: string,
    cfdi: { uuid: string; date: string; rfc: string; payment_method: string },
  ): Promise<string | null> {
    if (cfdi.payment_method !== 'PPD') return cfdi.date;
    const complements = await this.repo
      .createQueryBuilder('invoice')
      .addSelect('invoice.xml')
      .where('invoice.fiscal_configuration_id = :fiscalId AND invoice.type = :type AND invoice.rfc = :rfc', {
        fiscalId,
        type: 'P',
        rfc: cfdi.rfc,
      })
      .andWhere('invoice.cancelled_at IS NULL AND invoice.date >= :date', { date: cfdi.date })
      .andWhere('invoice.xml LIKE :uuid', { uuid: `%${cfdi.uuid}%` })
      .getMany();
    return complements.map((invoice) => settledOn(invoice.xml, cfdi.uuid)).find(Boolean) ?? null;
  }
}

function stateOf(invoice: ReceivedInvoice, recorded: boolean, isVendor: boolean): ReceivedState {
  if (invoice.cancelled_at) return 'cancelled';
  if (recorded) return 'recorded';
  if (invoice.dismissed_at) return 'dismissed';
  if (invoice.type !== 'I') return 'other';
  return isVendor ? 'purchase' : 'pending';
}

const asFile = (invoice: ReceivedInvoice) => ({
  originalname: `${invoice.uuid}.xml`,
  buffer: Buffer.from(invoice.xml, 'utf8'),
});

function readTotal(xml: string, fallback: { currency: string; total: string }): { currency: string; total: number | string } {
  try {
    return summarizeReceived(xml);
  } catch {
    return fallback;
  }
}
