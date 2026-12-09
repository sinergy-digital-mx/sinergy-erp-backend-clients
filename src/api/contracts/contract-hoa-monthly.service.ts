import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Contract } from '../../entities/contracts/contract.entity';
import { QueryMonthlyIncomeDto } from './dto/query-monthly-income.dto';
import {
  buildHoaMonthlyAnalysis,
  HoaMonthlyQuotaInput,
  HoaMonthlyReceiptInput,
} from './utils/contract-hoa-monthly.util';

/** Contratos cuyas cuotas HOA cuentan en el corte (el HOA sigue aunque el contrato esté liquidado). */
const HOA_CONTRACT_STATUSES = `('activo', 'completado', 'suspendido')`;

@Injectable()
export class ContractHoaMonthlyService {
  constructor(
    @InjectRepository(Contract)
    private readonly contractRepo: Repository<Contract>,
  ) {}

  async getHoaMonthly(tenantId: string, query: QueryMonthlyIncomeDto) {
    const [quotas, receipts] = await Promise.all([
      this.loadQuotas(tenantId, query),
      this.loadReceipts(tenantId, query),
    ]);
    return buildHoaMonthlyAnalysis({
      year: query.year,
      month: query.month,
      quotas,
      receipts,
    });
  }

  private monthRange(query: QueryMonthlyIncomeDto): { start: string; end: string } {
    const start = `${query.year}-${String(query.month).padStart(2, '0')}-01`;
    const lastDay = new Date(Date.UTC(query.year, query.month, 0)).getUTCDate();
    const end = `${query.year}-${String(query.month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
    return { start, end };
  }

  private groupFilter(query: QueryMonthlyIncomeDto, params: Array<string | number>): string {
    if (!query.group_id) return '';
    params.push(query.group_id, query.group_id);
    return 'AND (cu.group_id = ? OR pr.group_id = ?)';
  }

  /** Cuotas que vencen en el mes y las de meses anteriores que siguen abiertas. */
  private async loadQuotas(
    tenantId: string,
    query: QueryMonthlyIncomeDto,
  ): Promise<HoaMonthlyQuotaInput[]> {
    const { start, end } = this.monthRange(query);
    const params: Array<string | number> = [tenantId, tenantId, start, end, start];
    const groupClause = this.groupFilter(query, params);

    return this.contractRepo.manager.query(
      `
      SELECT
        c.id AS contract_id,
        c.contract_number,
        h.currency,
        TRIM(CONCAT(COALESCE(cu.name, ''), ' ', COALESCE(cu.lastname, ''))) AS customer_name,
        pr.name AS property_name,
        DATE_FORMAT(h.due_date, '%Y-%m-%d') AS due_date,
        h.amount,
        h.amount_paid,
        h.status
      FROM contract_hoa_payments h
      INNER JOIN contracts c ON c.id = h.contract_id
      LEFT JOIN customers cu ON cu.id = c.customer_id
      LEFT JOIN properties pr ON pr.id = c.property_id
      WHERE h.tenant_id = ?
        AND c.tenant_id = ?
        AND c.status IN ${HOA_CONTRACT_STATUSES}
        AND h.status <> 'cancelado'
        AND (
          (h.due_date >= ? AND h.due_date <= ?)
          OR (h.due_date < ? AND h.status IN ('pendiente', 'parcial'))
        )
        ${groupClause}
      `,
      params,
    );
  }

  /**
   * Cuotas con dinero cobrado y fecha de pago en el mes. La tabla guarda solo la
   * fecha del último abono, así que una cuota pagada en partes cuenta completa en ese mes.
   */
  private async loadReceipts(
    tenantId: string,
    query: QueryMonthlyIncomeDto,
  ): Promise<HoaMonthlyReceiptInput[]> {
    const { start, end } = this.monthRange(query);
    const params: Array<string | number> = [tenantId, tenantId, start, end];
    const groupClause = this.groupFilter(query, params);

    return this.contractRepo.manager.query(
      `
      SELECT
        h.currency,
        DATE_FORMAT(h.due_date, '%Y-%m-%d') AS due_date,
        h.amount_paid
      FROM contract_hoa_payments h
      INNER JOIN contracts c ON c.id = h.contract_id
      LEFT JOIN customers cu ON cu.id = c.customer_id
      LEFT JOIN properties pr ON pr.id = c.property_id
      WHERE h.tenant_id = ?
        AND c.tenant_id = ?
        AND c.status IN ${HOA_CONTRACT_STATUSES}
        AND h.status <> 'cancelado'
        AND h.amount_paid > 0
        AND h.paid_date >= ?
        AND h.paid_date <= ?
        ${groupClause}
      `,
      params,
    );
  }
}
