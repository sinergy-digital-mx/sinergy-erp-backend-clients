import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  forwardRef,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository, SelectQueryBuilder } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { PosDailyShift } from '../../entities/pos/pos-daily-shift.entity';
import { PosPartialShift } from '../../entities/pos/pos-partial-shift.entity';
import { PosPartialShiftDenomination } from '../../entities/pos/pos-partial-shift-denomination.entity';
import { PosDailyShiftStatus } from '../../entities/pos/pos-daily-shift-status.enum';
import { PosSaleCollection } from '../../entities/pos/pos-sale-collection.entity';
import { PosShiftAbono } from '../../entities/pos/pos-shift-abono.entity';
import { PosCashOutflow } from '../../entities/pos/pos-cash-outflow.entity';
import { PosSalePaymentMethod } from '../../entities/pos/pos-sale-payment-method.enum';
import { User } from '../../entities/users/user.entity';
import { UserBillingBranch } from '../../entities/users/user-billing-branch.entity';
import { canCoverPosCaja, canPosCollect, canPosSell } from '../../entities/users/pos-user-type.enum';
import { isActiveUserStatus } from '../users/user-status.constants';
import { SalesOrder } from '../../entities/sales-orders/sales-order.entity';
import { Quotation } from '../../entities/quotations/quotation.entity';
import {
  SalesOrderPosStage,
  isPosStageInCaja,
} from '../../entities/sales-orders/sales-order-pos-stage.enum';
import { Customer } from '../../entities/customers/customer.entity';
import { Warehouse } from '../../entities/warehouse/warehouse.entity';
import { OpenDailyShiftDto } from './dto/open-daily-shift.dto';
import { CreatePartialShiftDto } from './dto/create-partial-shift.dto';
import { CreateCashOutflowDto } from './dto/create-cash-outflow.dto';
import { QueryDailyShiftDto } from './dto/query-daily-shift.dto';
import { CloseDailyShiftDto } from './dto/close-daily-shift.dto';
import { CollectPosSaleDto } from './dto/collect-pos-sale.dto';
import { RegisterPosAbonoDto } from './dto/register-pos-abono.dto';
import { ReplacePosSaleCartDto } from './dto/replace-pos-sale-cart.dto';
import { JwtPermissionUser } from '../rbac/utils/jwt-permission.util';
import { assertPosPriceDiscountAllowed } from './utils/pos-price-discount.util';
import { buildDirectCorteTicketLines } from './utils/direct-sale-corte-ticket.util';
import { buildDailyShiftTicketLines, buildPartialShiftTicketLines } from './utils/shift-ticket.util';
import { PosCajaRecallHub, PosCajaRecallKind } from './pos-caja-recall.hub';
import { resolvePosDocumentCurrency } from '../sales-orders/utils/sales-order-currency.util';
import {
  amountInCreditCurrency,
  creditConversionRate,
  creditRateDate,
  normalizeCreditCurrency,
} from '../customers/utils/credit-currency.util';
import {
  SalesOrderPosReceiptService,
  PosReceiptResult,
} from '../sales-orders/services/sales-order-pos-receipt.service';
import { SalesOrderService } from '../sales-orders/services/sales-order.service';
import {
  formatCustomerDisplayName,
  mapPosCustomer,
  mapPosSaleCollection,
  isWalkInCustomer,
} from './mappers/pos-sale-collection.mapper';
import {
  cashDifference,
  expectedCashInDrawer,
  roundPosMoney,
} from './utils/cash-drawer';
import {
  firstCardReference,
  normalizeCardPayments,
  PosCardPayment,
  sharedCardKind,
  sumCardPayments,
} from './utils/pos-card-payments.util';
import {
  duplicateTransferReference,
  firstTransferReference,
  normalizeTransferPayments,
  PosTransferPayment,
  sumTransferPayments,
  transferReferenceKey,
} from './utils/pos-transfer-payments.util';
import {
  assignPosTenderCashierNotes,
  buildPosTenderPaymentLines,
} from './utils/pos-collection-payment-lines.util';
import {
  cashReceivedEquivalentMxn,
  splitCashPayment,
  usdCentToleranceMxn,
} from './utils/pos-cash-payment.util';
import { PayerContact, resolvePayerContact } from './utils/pos-payer-contact.util';
import {
  normalizeWalkInName,
  normalizeWalkInPhone,
  normalizeWalkInRfc,
} from './utils/walk-in-ticket.util';
import {
  buildUnclosedShiftAlert,
  getTodayDateString,
  isPreviousDayOpenShift,
  toDateOnlyString,
} from './utils/unclosed-shift-alert';
import { CustomerCreditService } from '../customers/services/customer-credit.service';
import { creditChargeUsesExceedWaiver } from '../customers/utils/customer-credit.util';
import { AdvanceShiftPaymentService } from './services/advance-shift-payment.service';
import { PosShiftLedgerService } from './services/pos-shift-ledger.service';
import { ExchangeRateService } from '../exchange-rate/exchange-rate.service';
import { getFiscalInvoiceReadiness } from '../customers/utils/fiscal-invoice-readiness.util';
import { QuotationService } from '../quotations/services/quotation.service';
import { AdvanceCfdiService } from '../electronic-invoicing/services/advance-cfdi.service';
import {
  getQuotationReturnToSalesBlockedReason,
  getQuotationSendToCajaBlockedReason,
} from './utils/quotation-advance-pos.util';
import { SendQuotationToCajaDto } from './dto/send-quotation-to-caja.dto';
import { QueryPosFolioQuotationsDto } from './dto/query-pos-folio-quotations.dto';
import { UpdatePosCustomerDto } from './dto/update-pos-customer.dto';
import { isSubmoduleEnabled, POS_DIRECT_SALE_SUBMODULE } from '../rbac/utils/tenant-submodule.util';

const WALK_IN_FISCAL_NAME = 'VENTA DE MOSTRADOR';
const WALK_IN_DISPLAY_NAME = 'Público en General';

@Injectable()
export class PosShiftsService {
  private readonly logger = new Logger(PosShiftsService.name);

  constructor(
    @InjectRepository(PosDailyShift)
    private readonly dailyShiftRepo: Repository<PosDailyShift>,
    @InjectRepository(PosPartialShift)
    private readonly partialShiftRepo: Repository<PosPartialShift>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(UserBillingBranch)
    private readonly branchAssignmentRepo: Repository<UserBillingBranch>,
    @InjectRepository(SalesOrder)
    private readonly salesOrderRepo: Repository<SalesOrder>,
    @InjectRepository(Quotation)
    private readonly quotationRepo: Repository<Quotation>,
    @InjectRepository(Customer)
    private readonly customerRepo: Repository<Customer>,
    @InjectRepository(Warehouse)
    private readonly warehouseRepo: Repository<Warehouse>,
    @InjectRepository(PosSaleCollection)
    private readonly collectionRepo: Repository<PosSaleCollection>,
    @InjectRepository(PosShiftAbono)
    private readonly abonoRepo: Repository<PosShiftAbono>,
    @Inject(forwardRef(() => SalesOrderPosReceiptService))
    private readonly posReceiptService: SalesOrderPosReceiptService,
    @Inject(forwardRef(() => SalesOrderService))
    private readonly salesOrderService: SalesOrderService,
    @Inject(forwardRef(() => QuotationService))
    private readonly quotationService: QuotationService,
    private readonly advanceCfdi: AdvanceCfdiService,
    private readonly customerCreditService: CustomerCreditService,
    private readonly advanceShiftPayments: AdvanceShiftPaymentService,
    private readonly ledger: PosShiftLedgerService,
    @InjectRepository(PosCashOutflow)
    private readonly outflowRepo: Repository<PosCashOutflow>,
    private readonly exchangeRateService: ExchangeRateService,
    private readonly cajaRecallHub: PosCajaRecallHub,
  ) {}

  notifyCajaArrived(notice: {
    tenantId: string;
    branchId?: string | null;
    id: string;
    kind: 'sale' | 'advance';
    folio?: string | null;
  }): void {
    try {
      this.cajaRecallHub.publishArrived({
        tenantId: notice.tenantId,
        branchId: notice.branchId ?? null,
        id: notice.id,
        kind: notice.kind,
        folio: notice.folio || notice.id,
      });
    } catch (error) {
      this.logger.warn(
        `No se avisó a caja del folio ${notice.folio || notice.id}`,
        error instanceof Error ? error.message : error,
      );
    }
  }

  async validateSellerCode(
    tenantId: string,
    terminalUserId: string,
    code: number,
    billingBranchId?: string,
  ) {
    const terminalUser = await this.requirePosTerminal(tenantId, terminalUserId);
    const branchId = await this.resolveAccessibleBranchId(
      terminalUser,
      billingBranchId,
    );
    const dailyShift = await this.getBranchOpenDailyShift(tenantId, branchId);

    const seller = await this.userRepo.findOne({
      where: {
        tenant_id: tenantId,
        pos_user_code: code,
      },
      relations: ['status'],
    });

    if (!seller) {
      throw new NotFoundException('Código de vendedor no válido');
    }

    return {
      seller: this.mapSeller(seller),
      terminal_user: this.mapTerminalUser(terminalUser),
      daily_shift: dailyShift ? this.mapDailyShiftSummary(dailyShift) : null,
      requires_daily_shift: !dailyShift,
      pos_user_type: terminalUser.pos_user_type,
    };
  }

  async validateCashierCode(
    tenantId: string,
    terminalUserId: string,
    code: number,
    billingBranchId?: string,
  ) {
    const terminalUser = await this.requireCobranzaTerminal(tenantId, terminalUserId);
    const branchId = await this.resolveAccessibleBranchId(terminalUser, billingBranchId);
    const dailyShift = await this.getBranchOpenDailyShift(tenantId, branchId);
    const cashier = await this.findActiveCajaOperatorByCode(tenantId, code);

    return {
      cashier: this.mapSeller(cashier),
      terminal_user: this.mapTerminalUser(terminalUser),
      daily_shift: dailyShift ? this.mapDailyShiftSummary(dailyShift) : null,
    };
  }

  async resolveCollectingUser(
    tenantId: string,
    terminalUserId: string,
    operatorUserId?: string | null,
  ): Promise<User> {
    const terminalUser = await this.requireCobranzaTerminal(tenantId, terminalUserId);
    return this.resolveCajaOperator(tenantId, terminalUser, operatorUserId);
  }

  async getCurrentDailyShift(
    tenantId: string,
    terminalUserId: string,
    billingBranchId?: string,
  ) {
    const terminalUser = await this.requirePosTerminal(tenantId, terminalUserId);
    const branchId = await this.resolveAccessibleBranchId(
      terminalUser,
      billingBranchId,
    );

    return this.getBranchOpenDailyShift(tenantId, branchId);
  }

  async getCurrentDailyShiftResponse(
    tenantId: string,
    terminalUserId: string,
    billingBranchId?: string,
  ) {
    const shift = await this.getCurrentDailyShift(
      tenantId,
      terminalUserId,
      billingBranchId,
    );
    const dailyShift = shift
      ? await this.findDailyShiftById(shift.id, tenantId)
      : null;
    // Venta directa: los cortes se manejan solos; nunca se pide cerrar el anterior.
    const unclosedShiftAlert = (await this.isDirectSale(tenantId, shift?.billing_branch_id ?? billingBranchId))
      ? null
      : buildUnclosedShiftAlert(shift);
    const usdRate = await this.exchangeRateService.getDailyRate(tenantId);

    return {
      daily_shift: dailyShift,
      requires_previous_close: Boolean(unclosedShiftAlert),
      unclosed_shift_alert: unclosedShiftAlert,
      usd_exchange_rate: usdRate ? Number(usdRate.exchange_rate) : null,
      usd_exchange_rate_date: usdRate?.rate_date ?? null,
    };
  }

  private async resolveUsdExchangeRate(tenantId: string): Promise<number | null> {
    const usdRate = await this.exchangeRateService.getDailyRate(tenantId);
    const value = Number(usdRate?.exchange_rate ?? 0);
    return value > 0 ? value : null;
  }

  async resolveOpenDailyShiftId(
    tenantId: string,
    terminalUserId: string,
    billingBranchId?: string,
  ) {
    const terminalUser = await this.requirePosTerminal(tenantId, terminalUserId);
    const branchId = await this.resolveAccessibleBranchId(
      terminalUser,
      billingBranchId,
    );
    const shift = await this.getBranchOpenDailyShift(tenantId, branchId);

    if (!shift) {
      throw new BadRequestException(
        'No hay corte global abierto en la sucursal. La terminal de caja debe abrir el corte del día.',
      );
    }

    return shift.id;
  }

  async resolveBranchCajaShift(
    tenantId: string,
    billingBranchId: string,
  ): Promise<{ shift: PosDailyShift | null; queued: boolean }> {
    const shift = await this.getBranchOpenDailyShift(tenantId, billingBranchId);
    if (!shift || isPreviousDayOpenShift(shift.shift_date)) {
      return { shift: null, queued: true };
    }
    return { shift, queued: false };
  }

  /**
   * Venta directa: submódulo pos_direct_sale prendido para la organización y, si se conoce la
   * sucursal, que esa sucursal no use Ventas y Caja (billing_branches.pos_direct_sale).
   */
  async isDirectSale(tenantId: string, billingBranchId?: string | null): Promise<boolean> {
    const enabled = await isSubmoduleEnabled(
      (sql, params) => this.salesOrderRepo.query(sql, params),
      tenantId,
      POS_DIRECT_SALE_SUBMODULE,
    );
    if (!enabled || !billingBranchId) return enabled;
    const [row] = await this.salesOrderRepo.query(
      `SELECT b.pos_direct_sale FROM billing_branches b
       JOIN fiscal_configurations f ON f.id = b.fiscal_configuration_id
       WHERE b.id = ? AND f.tenant_id = ? LIMIT 1`,
      [billingBranchId, tenantId],
    );
    return !row || Number(row.pos_direct_sale) !== 0;
  }

  /** Venta directa: abre el corte de la sucursal sin pedir nada (fondo en 0). */
  private async autoOpenDirectSaleShift(tenantId: string, terminalUserId: string, billingBranchId: string) {
    const saved = await this.dailyShiftRepo.save(
      this.dailyShiftRepo.create({
        tenant_id: tenantId,
        terminal_user_id: terminalUserId,
        billing_branch_id: billingBranchId,
        shift_date: getTodayDateString(),
        opening_cash_mxn: 0,
        opening_cash_usd: 0,
        status: PosDailyShiftStatus.OPEN,
        notes: 'Abierto automáticamente (venta directa)',
      }),
    );
    return (await this.getBranchOpenDailyShift(tenantId, billingBranchId)) ?? saved;
  }

  async getBranchOpenDailyShift(tenantId: string, billingBranchId: string) {
    return this.dailyShiftRepo
      .createQueryBuilder('shift')
      .leftJoinAndSelect('shift.terminal_user', 'terminal_user')
      .leftJoinAndSelect('shift.billing_branch', 'billing_branch')
      .leftJoinAndSelect('billing_branch.fiscal_configuration', 'fiscal_configuration')
      .leftJoinAndSelect('shift.partial_shifts', 'partial_shifts')
      .leftJoinAndSelect('partial_shifts.denominations', 'denominations')
      .leftJoinAndSelect('partial_shifts.performed_by_user', 'performed_by_user')
      .where('shift.tenant_id = :tenantId', { tenantId })
      .andWhere('shift.billing_branch_id = :billingBranchId', { billingBranchId })
      .andWhere('shift.status = :status', { status: PosDailyShiftStatus.OPEN })
      .orderBy('shift.shift_date', 'ASC')
      .addOrderBy('shift.created_at', 'ASC')
      .addOrderBy('partial_shifts.partial_number', 'ASC')
      .getOne();
  }

  private buildOpenShiftConflictMessage(
    openShift: PosDailyShift,
    requestedShiftDate: string,
  ) {
    if (openShift.shift_date !== requestedShiftDate) {
      return `Hay un corte abierto del ${openShift.shift_date} sin cerrar. Ciérralo antes de abrir otro.`;
    }

    return 'Ya existe un corte global abierto en la sucursal. Ciérralo antes de abrir otro.';
  }

  async openDailyShift(
    tenantId: string,
    terminalUserId: string,
    dto: OpenDailyShiftDto,
  ) {
    const terminalUser = await this.requireCobranzaTerminal(tenantId, terminalUserId);
    const shiftDate = getTodayDateString();
    const billingBranchId = await this.resolveAccessibleBranchId(
      terminalUser,
      dto.billing_branch_id,
    );

    const openShift = await this.getBranchOpenDailyShift(
      tenantId,
      billingBranchId,
    );

    if (openShift) {
      throw new BadRequestException(
        this.buildOpenShiftConflictMessage(openShift, shiftDate),
      );
    }

    const shift = this.dailyShiftRepo.create({
      tenant_id: tenantId,
      terminal_user_id: terminalUserId,
      billing_branch_id: billingBranchId,
      shift_date: shiftDate,
      opening_cash_mxn: dto.opening_cash_mxn,
      opening_cash_usd: dto.opening_cash_usd ?? 0,
      status: PosDailyShiftStatus.OPEN,
      notes: dto.notes ?? null,
    });

    const saved = await this.dailyShiftRepo.save(shift);
    const queuedSalesAssigned = await this.assignQueuedSalesToShift(
      tenantId,
      billingBranchId,
      saved.id,
    );
    const detail = await this.findDailyShiftById(saved.id, tenantId);
    return { shift: detail, queued_sales_assigned: queuedSalesAssigned };
  }

  async findDailyShiftById(id: string, tenantId: string) {
    const shift = await this.dailyShiftRepo.findOne({
      where: { id, tenant_id: tenantId },
      relations: [
        'terminal_user',
        'billing_branch',
        'billing_branch.fiscal_configuration',
        'partial_shifts',
        'partial_shifts.denominations',
        'partial_shifts.performed_by_user',
      ],
      order: {
        partial_shifts: { partial_number: 'ASC' },
      },
    });

    if (!shift) {
      throw new NotFoundException('Corte global no encontrado');
    }

    return this.mapDailyShiftDetail(shift);
  }

  /** Ticket del corte de caja: el global, o el de un parcial si llega su número. */
  async getDailyShiftTicket(id: string, tenantId: string, partialNumber?: number) {
    const detail = await this.findDailyShiftById(id, tenantId);
    const body = partialNumber == null
      ? buildDailyShiftTicketLines(detail)
      : buildPartialShiftTicketLines(detail, partialNumber);
    if (!body) {
      throw new NotFoundException('Corte parcial no encontrado');
    }
    const fiscal = detail.billing_branch?.fiscal_configuration;
    const escposBase64 = await this.posReceiptService.buildCorteTicketBase64(
      tenantId,
      fiscal?.id ?? null,
      detail.billing_branch_id,
      body,
      fiscal?.razon_social ?? '',
    );
    return { escpos_base64: escposBase64, print_mode: 'raw_escpos_base64' as const };
  }

  async findDailyShifts(tenantId: string, query: QueryDailyShiftDto) {
    const qb = this.dailyShiftRepo
      .createQueryBuilder('shift')
      .leftJoinAndSelect('shift.terminal_user', 'terminal_user')
      .leftJoinAndSelect('shift.billing_branch', 'billing_branch')
      .leftJoinAndSelect('billing_branch.fiscal_configuration', 'fiscal_configuration')
      .leftJoinAndSelect('shift.partial_shifts', 'partial_shifts')
      .where('shift.tenant_id = :tenantId', { tenantId })
      .orderBy('shift.shift_date', 'DESC')
      .addOrderBy('partial_shifts.partial_number', 'ASC');

    if (query.terminal_user_id) {
      qb.andWhere('shift.terminal_user_id = :terminalUserId', {
        terminalUserId: query.terminal_user_id,
      });
    }

    if (query.billing_branch_id) {
      qb.andWhere('shift.billing_branch_id = :billingBranchId', {
        billingBranchId: query.billing_branch_id,
      });
    }

    if (query.shift_date) {
      qb.andWhere('shift.shift_date = :shiftDate', { shiftDate: query.shift_date });
    }

    if (query.status) {
      qb.andWhere('shift.status = :status', { status: query.status });
    }

    const shifts = await qb.getMany();
    return Promise.all(shifts.map((shift) => this.mapDailyShiftDetail(shift)));
  }

  async createPartialShift(
    tenantId: string,
    terminalUserId: string,
    dailyShiftId: string,
    dto: CreatePartialShiftDto,
  ) {
    const shift = await this.requireOpenDailyShift(
      tenantId,
      terminalUserId,
      dailyShiftId,
    );

    if (!dto.denominations?.length) {
      throw new BadRequestException('Debe indicar al menos una denominación');
    }

    const { removedTotalMxn, removedTotalUsd, denominationRows } =
      this.computeDenominations(dto.denominations);

    const salesStats = await this.getShiftSalesStats(shift.id);
    const performer = await this.resolveCollectingUser(
      tenantId,
      terminalUserId,
      dto.performed_by_user_id,
    );

    const lastPartial = await this.partialShiftRepo.findOne({
      where: { daily_shift_id: shift.id },
      order: { partial_number: 'DESC' },
    });
    const usdExchangeRate = await this.resolveUsdExchangeRate(tenantId);

    const partial = this.partialShiftRepo.create({
      usd_exchange_rate: usdExchangeRate,
      tenant_id: tenantId,
      daily_shift_id: shift.id,
      partial_number: (lastPartial?.partial_number ?? 0) + 1,
      removed_total_mxn: removedTotalMxn,
      removed_total_usd: removedTotalUsd,
      sales_total_mxn: salesStats.total,
      sales_count: salesStats.count,
      performed_by_user_id: performer.id,
      notes: dto.notes ?? null,
    });

    const saved = await this.partialShiftRepo.save(partial);

    for (const row of denominationRows) {
      await this.partialShiftRepo.manager.save(PosPartialShiftDenomination, {
        ...row,
        partial_shift_id: saved.id,
      });
    }

    const full = await this.partialShiftRepo.findOne({
      where: { id: saved.id },
      relations: ['denominations', 'performed_by_user'],
    });

    return this.mapPartialShift(full!);
  }

  async closeDailyShift(
    tenantId: string,
    terminalUserId: string,
    dailyShiftId: string,
    dto: CloseDailyShiftDto,
  ) {
    const shift = await this.requireOpenDailyShift(
      tenantId,
      terminalUserId,
      dailyShiftId,
    );

    const cashTotals = await this.getShiftCashTotals(shift.id);
    const removedPartials = await this.getShiftRemovedTotals(shift.id);
    const outflowTotals = await this.ledger.outflowTotals(shift.id);
    // Lo que salió de la caja: cortes parciales + salidas de dinero (Gasto / Vale).
    const removed = {
      mxn: removedPartials.mxn + outflowTotals.mxn,
      usd: removedPartials.usd + outflowTotals.usd,
    };

    const countedFromDenoms = dto.denominations?.length
      ? this.computeDenominations(dto.denominations)
      : null;
    // Se guarda lo que hay en la caja. Si solo contaron lo que entregan, el fondo se quedó adentro y se suma.
    const fundLeft = dto.count_excludes_fund
      ? { mxn: Number(shift.opening_cash_mxn), usd: Number(shift.opening_cash_usd) }
      : { mxn: 0, usd: 0 };
    const closingCashMxn = roundPosMoney(
      (countedFromDenoms ? countedFromDenoms.removedTotalMxn : dto.closing_cash_mxn) + fundLeft.mxn,
    );
    const closingCashUsd = roundPosMoney(
      (countedFromDenoms ? countedFromDenoms.removedTotalUsd : dto.closing_cash_usd ?? 0) + fundLeft.usd,
    );

    const expectedMxn = expectedCashInDrawer({
      opening: Number(shift.opening_cash_mxn),
      collectedCash: cashTotals.cash_mxn,
      removed: removed.mxn,
    });
    const expectedUsd = expectedCashInDrawer({
      opening: Number(shift.opening_cash_usd),
      collectedCash: cashTotals.cash_usd,
      removed: removed.usd,
    });

    shift.status = PosDailyShiftStatus.CLOSED;
    shift.closed_at = new Date();
    shift.closing_cash_mxn = closingCashMxn;
    shift.closing_cash_usd = closingCashUsd;
    shift.expected_cash_mxn = expectedMxn;
    shift.expected_cash_usd = expectedUsd;
    shift.cash_difference_mxn = cashDifference(closingCashMxn, expectedMxn);
    shift.cash_difference_usd = cashDifference(closingCashUsd, expectedUsd);
    shift.closing_denominations = countedFromDenoms
      ? countedFromDenoms.denominationRows
      : null;
    if (dto.notes) {
      shift.notes = [shift.notes, dto.notes].filter(Boolean).join('\n');
    }

    await this.dailyShiftRepo.save(shift);
    return this.findDailyShiftById(shift.id, tenantId);
  }

  async resolvePosSaleContext(
    tenantId: string,
    terminalUserId: string,
    sellerUserId: string,
    dailyShiftId?: string,
    billingBranchId?: string,
  ) {
    const terminalUser = await this.requirePosTerminal(tenantId, terminalUserId);
    await this.requireSellerUser(tenantId, sellerUserId);
    let shift: PosDailyShift | null = null;
    if (dailyShiftId) {
      shift = await this.dailyShiftRepo.findOne({
        where: {
          id: dailyShiftId,
          tenant_id: tenantId,
          status: PosDailyShiftStatus.OPEN,
        },
        relations: ['terminal_user'],
      });
      if (!shift) {
        throw new BadRequestException('No hay un corte global abierto válido para esta sucursal');
      }
      const canAccessShift = await this.userCanAccessBranch(terminalUser, shift.billing_branch_id);
      if (!canAccessShift) {
        throw new BadRequestException('Este corte no pertenece a una sucursal asignada a tu usuario');
      }
      if (!canPosCollect(shift.terminal_user?.pos_user_type)) {
        throw new BadRequestException('El corte global debe pertenecer a una terminal de caja');
      }
    }
    else {
      const branchId = await this.resolveAccessibleBranchId(terminalUser, billingBranchId);
      shift = await this.getBranchOpenDailyShift(tenantId, branchId);
      // Venta directa: no hay cortes que abrir ni cerrar. Se usa el abierto (aunque sea de otro día)
      // o se abre uno solo; la venta nunca queda en cola.
      if (await this.isDirectSale(tenantId, branchId)) {
        shift = shift ?? (await this.autoOpenDirectSaleShift(tenantId, terminalUser.id, branchId));
        return { shift, terminalUser, queued: false };
      }
    }
    if (!shift) {
      if (!canPosCollect(terminalUser.pos_user_type)) {
        return { shift: null, terminalUser, queued: true };
      }
      throw new BadRequestException('No hay corte global abierto en la sucursal. La terminal de caja debe abrir el corte del día.');
    }
    if (isPreviousDayOpenShift(shift.shift_date)) {
      if (!canPosCollect(terminalUser.pos_user_type)) {
        return { shift: null, terminalUser, queued: true };
      }
      throw new BadRequestException('Hay un corte abierto de un día anterior. Ciérralo antes de continuar.');
    }
    return { shift, terminalUser, queued: false };
  }

  async assertPosWarehouseForTerminal(
    tenantId: string,
    terminalUserId: string,
    warehouseId: string,
    billingBranchId?: string,
  ): Promise<void> {
    const terminalUser = await this.requirePosTerminal(tenantId, terminalUserId);
    const branchId = await this.resolveAccessibleBranchId(terminalUser, billingBranchId);
    const warehouse = await this.warehouseRepo.findOne({
      where: { id: warehouseId, tenant_id: tenantId },
    });
    if (!warehouse) {
      throw new BadRequestException('Almacén no encontrado');
    }
    if (warehouse.billing_branch_id !== branchId) {
      throw new BadRequestException(`El almacén "${warehouse.name}" no pertenece a la sucursal seleccionada`);
    }
  }

  async assertOpenShiftForSale(
    tenantId: string,
    terminalUserId: string,
    sellerUserId: string,
    dailyShiftId?: string,
  ) {
    const { shift, terminalUser } = await this.resolvePosSaleContext(
      tenantId,
      terminalUserId,
      sellerUserId,
      dailyShiftId,
    );

    if (!shift) {
      throw new BadRequestException(
        'No hay corte global abierto en la sucursal. La terminal de caja debe abrir el corte del día.',
      );
    }

    return { shift, terminalUser };
  }

  async resolveWalkInCustomerId(tenantId: string): Promise<number> {
    const walkIn =
      (await this.customerRepo.findOne({
        where: { tenant_id: tenantId, fiscal_razon_social: WALK_IN_FISCAL_NAME },
      })) ??
      (await this.customerRepo.findOne({
        where: { tenant_id: tenantId, name: WALK_IN_DISPLAY_NAME },
      }));

    if (!walkIn) {
      throw new BadRequestException(
        `No existe cliente de mostrador. Cree un cliente "${WALK_IN_DISPLAY_NAME}" o con razón social "${WALK_IN_FISCAL_NAME}".`,
      );
    }

    return walkIn.id;
  }

  async getPendingSales(tenantId: string, terminalUserId: string, billingBranchId?: string) {
    const terminalUser = await this.requireCobranzaTerminal(tenantId, terminalUserId);
    return this.listPendingCajaTickets(tenantId, terminalUser, billingBranchId);
  }

  async getSalesAwaitingCaja(tenantId: string, terminalUserId: string, billingBranchId?: string) {
    const terminalUser = await this.requireVentasTerminal(tenantId, terminalUserId);
    return this.listPendingCajaTickets(tenantId, terminalUser, billingBranchId);
  }

  private mapCajaLines(
    lines: Array<{
      quantity?: number | string | null;
      unit_price?: number | string | null;
      discount_unit?: number | string | null;
      iva_unit?: number | string | null;
      ieps_unit?: number | string | null;
      iva_percentage?: number | string | null;
      ieps_percentage?: number | string | null;
      custom_description?: string | null;
      product?: { name?: string | null; sku?: string | null } | null;
      product_uom?: { uom?: { name?: string | null } | null } | null;
      discount_percentage?: number | string | null;
    }> | null | undefined,
  ) {
    return (lines ?? []).map((line) => {
      const quantity = Number(line.quantity) || 0;
      const unitPrice = Number(line.unit_price) || 0;
      const unitTaxable = unitPrice - (Number(line.discount_unit) || 0);
      // Con el porcentaje se calcula sobre la base (iva_unit tiene 2 decimales y desvía centavos).
      const hasRates = line.iva_percentage != null || line.ieps_percentage != null;
      const unitNet = hasRates
        ? unitTaxable * (1 + ((Number(line.iva_percentage) || 0) + (Number(line.ieps_percentage) || 0)) / 100)
        : unitTaxable + (Number(line.iva_unit) || 0) + (Number(line.ieps_unit) || 0);
      return {
        product_name: line.custom_description?.trim() || line.product?.name || 'Producto',
        product_sku: line.product?.sku || '',
        quantity,
        uom_name: line.product_uom?.uom?.name || '',
        unit_price: unitPrice,
        discount_percentage: Number(line.discount_percentage ?? 0) || 0,
        line_total: Math.round(quantity * unitNet * 100) / 100,
      };
    });
  }

  private async listPendingCajaTickets(
    tenantId: string,
    terminalUser: User,
    billingBranchId?: string,
  ) {
    const branchId = await this.resolveAccessibleBranchId(terminalUser, billingBranchId);
    const openShift = await this.getBranchOpenDailyShift(tenantId, branchId);
    if (openShift) {
      await this.assignQueuedSalesToShift(tenantId, branchId, openShift.id);
    }
    const qb = this.salesOrderRepo
      .createQueryBuilder('so')
      .leftJoinAndSelect('so.seller_user', 'seller_user')
      .leftJoinAndSelect('so.terminal_user', 'terminal_user')
      .leftJoinAndSelect('so.customer', 'customer')
      .leftJoinAndSelect('so.line_items', 'so_line')
      .leftJoinAndSelect('so_line.product', 'so_line_product')
      .leftJoinAndSelect('so_line.product_uom', 'so_line_pu')
      .leftJoinAndSelect('so_line_pu.uom', 'so_line_uom')
      .where('so.tenant_id = :tenantId', { tenantId })
      .andWhere('so.sales_order_type = :type', { type: 'POS' })
      .andWhere('so.general_status = :generalStatus', { generalStatus: 'Surtida' })
      .andWhere('so.payment_status = :paymentStatus', { paymentStatus: 'Pendiente' })
      .andWhere('(so.pos_stage IS NULL OR so.pos_stage = :posStage)', {
      posStage: SalesOrderPosStage.Caja,
    })
      .andWhere(`NOT EXISTS (
          SELECT 1 FROM pos_sale_collections col
          WHERE col.sales_order_id = so.id
        )`);
    if (openShift) {
      qb.andWhere('so.pos_daily_shift_id = :shiftId', { shiftId: openShift.id });
    }
    else {
      this.applySalesOrderBranchScope(qb, branchId);
    }
    const orders = await qb.orderBy('so.updated_at', 'DESC').addOrderBy('so_line.created_at', 'ASC').getMany();
    const quotationIds = [
      ...new Set(orders
        .map((order) => order.converted_from_quotation_id)
        .filter((value) => !!value)),
    ];
    const quotationFolio = new Map<string, string>();
    if (quotationIds.length) {
      const rows = await this.salesOrderRepo.manager
        .createQueryBuilder()
        .select('q.id', 'id')
        .addSelect('q.folio', 'folio')
        .from('inv_s_quotations', 'q')
        .where('q.id IN (:...ids)', { ids: quotationIds })
        .getRawMany();
      for (const row of rows) {
        quotationFolio.set(row.id, row.folio);
      }
    }
    const pendingByOrder = await this.salesOrderService.getAmountPendingMap(orders, tenantId);
    const exchangeRateByOrder = await this.exchangeRateByOrderMoment(tenantId, orders);
    const creditEnabledByFiscal = await this.customerCreditService.getEnabledByFiscalMap(tenantId, orders
      .filter((order) => order.customer_id && order.fiscal_configuration_id)
      .map((order) => ({
      customerId: order.customer_id,
      fiscalConfigurationId: order.fiscal_configuration_id,
    })));
    const sales = orders.map((order) => ({
      kind: 'sale',
      id: order.id,
      folio: order.folio,
      quotation_folio: order.converted_from_quotation_id
        ? quotationFolio.get(order.converted_from_quotation_id) ?? null
        : null,
      // La venta descuenta un anticipo cobrado: cancelarla también cancela el anticipo.
      advance_collected: !!order.advance_invoice_id,
      total: Number(order.total),
      subtotal: Number(order.subtotal),
      discount_total: Number(order.discount_total ?? 0),
      iva_total: Number(order.iva_total ?? 0),
      ieps_total: Number(order.ieps_total ?? 0),
      global_discount_amount: Number(order.global_discount_amount ?? 0),
      lines: this.mapCajaLines(order.line_items),
      currency: order.currency === 'USD' ? 'USD' : 'MXN',
      exchange_rate: exchangeRateByOrder.get(order.id) ?? null,
      amount_pending: pendingByOrder.get(order.id) ?? Number(order.total),
      created_at: order.created_at,
      updated_at: order.updated_at,
      notes: order.notes,
      walk_in_name: order.walk_in_name,
      walk_in_rfc: order.walk_in_rfc,
      for_shipping: !!order.for_shipping,
      fiscal_configuration_id: order.fiscal_configuration_id,
      customer: order.customer
        ? {
          id: order.customer.id,
          name: order.customer.name,
          lastname: order.customer.lastname,
          company_name: order.customer.company_name,
          fiscal_razon_social: order.customer.fiscal_razon_social,
          display_name: formatCustomerDisplayName(order.customer),
          is_walk_in: isWalkInCustomer(order.customer),
          credit_enabled: Boolean(order.fiscal_configuration_id &&
            creditEnabledByFiscal.get(`${order.customer.id}:${order.fiscal_configuration_id}`)),
        }
        : null,
      caja_open: this.cajaHasItOpen(order.pos_caja_opened_at),
      seller_user: order.seller_user
        ? {
          id: order.seller_user.id,
          first_name: order.seller_user.first_name,
          last_name: order.seller_user.last_name,
          pos_user_code: order.seller_user.pos_user_code,
        }
        : null,
      terminal_user: order.terminal_user
        ? {
          id: order.terminal_user.id,
          first_name: order.terminal_user.first_name,
          last_name: order.terminal_user.last_name,
          pos_user_type: order.terminal_user.pos_user_type,
        }
        : null,
    }));
    const advances = await this.listPendingAdvanceQuotations(tenantId, branchId);
    return [...sales, ...advances].sort(
      (a, b) => new Date(b.updated_at || b.created_at).getTime() - new Date(a.updated_at || a.created_at).getTime(),
    );
  }

  private async listPendingAdvanceQuotations(tenantId: string, billingBranchId: string) {
    let rows: Quotation[] = [];
    try {
      rows = await this.quotationRepo
        .createQueryBuilder('q')
        .leftJoinAndSelect('q.customer', 'customer')
        .leftJoinAndSelect('q.seller_user', 'seller_user')
        .leftJoinAndSelect('q.line_items', 'q_line')
        .leftJoinAndSelect('q_line.product', 'q_line_product')
        .leftJoinAndSelect('q_line.product_uom', 'q_line_pu')
        .leftJoinAndSelect('q_line_pu.uom', 'q_line_uom')
        .leftJoin('q.warehouse', 'q_warehouse')
        .where('q.tenant_id = :tenantId', { tenantId })
        .andWhere(
          '(q.billing_branch_id = :billingBranchId OR q_warehouse.billing_branch_id = :billingBranchId)',
          { billingBranchId },
        )
        .andWhere('q.general_status IN (:...statuses)', { statuses: ['Creada', 'Convertida'] })
        .andWhere('q.advance_requested_total > 0')
        .andWhere('(q.pos_stage IS NULL OR q.pos_stage = :posStage)', {
        posStage: SalesOrderPosStage.Caja,
      })
        // Si la venta de la cotización ya se cobró completa, su anticipo ya no está pendiente.
        .andWhere(`NOT EXISTS (
          SELECT 1 FROM pos_sale_collections col
          WHERE col.sales_order_id = q.converted_to_sales_order_id
        )`)
        .andWhere(`NOT EXISTS (
          SELECT 1 FROM electronic_invoices inv
          WHERE inv.tenant_id = q.tenant_id
            AND inv.source_module = 'quotations'
            AND inv.source_id = q.id
            AND inv.invoice_role = 'advance'
            AND (inv.sat_status IS NULL OR inv.sat_status <> 'Cancelado')
            AND (
              inv.sat_status = 'Vigente'
              OR inv.stamp_status IN ('stamped', 'cancel_pending', 'cancel_error')
            )
        )`)
        .orderBy('q.updated_at', 'DESC')
        .getMany();
    }
    catch (error) {
      this.logger.error('No se pudieron listar anticipos por cobrar. Corre la migración 1793300000000-add-quotation-pos-stage.', error instanceof Error ? error.stack : error);
    }
    return rows.map((quotation) => ({
      kind: 'advance',
      id: quotation.id,
      folio: quotation.folio,
      quotation_folio: null,
      total: Number(quotation.total),
      subtotal: Number(quotation.subtotal),
      discount_total: Number(quotation.discount_total ?? 0),
      iva_total: Number(quotation.iva_total ?? 0),
      ieps_total: Number(quotation.ieps_total ?? 0),
      global_discount_amount: Number(quotation.global_discount_amount ?? 0),
      lines: this.mapCajaLines(quotation.line_items),
      amount_pending: Number(quotation.advance_requested_total),
      advance_uso_cfdi: quotation.advance_uso_cfdi ?? 'G03',
      advance_metodo_pago: quotation.advance_metodo_pago ?? 'PUE',
      created_at: quotation.created_at,
      updated_at: quotation.updated_at,
      notes: quotation.notes,
      walk_in_name: quotation.walk_in_name ?? null,
      walk_in_rfc: null,
      fiscal_configuration_id: quotation.fiscal_configuration_id,
      customer: quotation.customer
        ? {
          id: quotation.customer.id,
          name: quotation.customer.name,
          lastname: quotation.customer.lastname,
          company_name: quotation.customer.company_name,
          fiscal_razon_social: quotation.customer.fiscal_razon_social,
          display_name: formatCustomerDisplayName(quotation.customer),
          is_walk_in: isWalkInCustomer(quotation.customer),
          credit_enabled: false,
        }
        : null,
      seller_user: quotation.seller_user
        ? {
          id: quotation.seller_user.id,
          first_name: quotation.seller_user.first_name,
          last_name: quotation.seller_user.last_name,
          pos_user_code: quotation.seller_user.pos_user_code,
        }
        : null,
      terminal_user: null,
      caja_open: this.cajaHasItOpen(quotation.pos_caja_opened_at),
    }));
  }

  async getCollectedSales(
    tenantId: string,
    terminalUserId: string,
    dailyShiftId?: string,
    billingBranchId?: string,
  ) {
    const terminalUser = await this.requireCobranzaTerminal(tenantId, terminalUserId);
    let shift;
    if (dailyShiftId) {
      shift = await this.dailyShiftRepo.findOne({
        where: {
          id: dailyShiftId,
          tenant_id: tenantId,
        },
      });
      if (!shift) {
        throw new NotFoundException('Corte global no encontrado en esta sucursal');
      }
      const canAccessShift = await this.userCanAccessBranch(terminalUser, shift.billing_branch_id);
      if (!canAccessShift) {
        throw new NotFoundException('Corte global no encontrado en esta sucursal');
      }
    }
    else {
      const branchId = await this.resolveAccessibleBranchId(terminalUser, billingBranchId);
      shift = await this.getBranchOpenDailyShift(tenantId, branchId);
    }
    if (!shift) {
      return {
        daily_shift: null,
        collected_sales: [],
        summary: this.buildCollectedSalesSummary([]),
      };
    }
    const collections = await this.collectionRepo.find({
      where: { tenant_id: tenantId, pos_daily_shift_id: shift.id },
      relations: [
        'sales_order',
        'sales_order.seller_user',
        'sales_order.terminal_user',
        'customer',
        'collected_by_user',
      ],
      order: { created_at: 'DESC' },
    });
    const collectedSales = collections.map((row) => this.mapCollectedSaleRow(row));
    return {
      daily_shift: this.mapDailyShiftSummary(shift),
      collected_sales: collectedSales,
      summary: this.buildCollectedSalesSummary(collections),
    };
  }

  /**
   * Venta directa (submódulo pos_direct_sale): la terminal de ventas marca la venta como pagada
   * en efectivo por el saldo completo, sin pasar por caja. Usa el mismo cobro que caja, así el
   * corte, el ticket y los reportes no cambian.
   */
  async directCollectSale(
    tenantId: string,
    userId: string,
    salesOrderId: string,
    billingBranchId?: string,
  ) {
    const { terminalUser, branchId } = await this.requireDirectSaleBranch(tenantId, userId, billingBranchId);
    if (!(await this.getBranchOpenDailyShift(tenantId, branchId))) {
      await this.autoOpenDirectSaleShift(tenantId, terminalUser.id, branchId);
    }
    const amountPending = await this.salesOrderService.getAmountPending(salesOrderId, tenantId);
    if (amountPending <= 0) {
      throw new BadRequestException('La orden ya no tiene saldo pendiente');
    }
    const amount = Math.round(amountPending * 100) / 100;
    return this.collectSale(
      tenantId,
      userId,
      salesOrderId,
      {
        billing_branch_id: branchId,
        payment_method: PosSalePaymentMethod.CASH,
        amount_cash_mxn: amount,
        received_cash_mxn: amount,
      } as CollectPosSaleDto,
      { directSale: true },
    );
  }

  async collectSale(
    tenantId: string,
    cobranzaUserId: string,
    salesOrderId: string,
    dto: CollectPosSaleDto,
    options: { directSale?: boolean } = {},
  ) {
    const cobranzaUser = options.directSale
      ? await this.requireVentasTerminal(tenantId, cobranzaUserId)
      : await this.requireCobranzaTerminal(tenantId, cobranzaUserId);
    const collector = await this.resolveCajaOperator(
      tenantId,
      cobranzaUser,
      dto.collected_by_user_id,
    );
    const collectorId = collector.id;
    const order = await this.salesOrderRepo.findOne({
      where: { id: salesOrderId, tenant_id: tenantId },
      relations: ['warehouse', 'seller_user', 'terminal_user', 'customer'],
    });
    if (!order) {
      throw new NotFoundException('Orden de venta no encontrada');
    }
    if (order.sales_order_type !== 'POS') {
      throw new BadRequestException('Solo se pueden cobrar órdenes POS');
    }
    if (!isPosStageInCaja(order.pos_stage)) {
      throw new BadRequestException(this.cajaRecallHub.messageFor(tenantId, 'sale', order.id, order.folio));
    }
    if (order.general_status !== 'Surtida' || order.payment_status !== 'Pendiente') {
      throw new BadRequestException('La orden no está pendiente de cobro (debe estar Surtida y Pendiente)');
    }
    const branchId = await this.resolveAccessibleBranchId(cobranzaUser, dto.billing_branch_id);
    const shift = await this.getBranchOpenDailyShift(tenantId, branchId);
    if (!shift) {
      throw new BadRequestException('Debe haber un corte global abierto para cobrar ventas');
    }
    const belongsToOpenShift = order.pos_daily_shift_id === shift.id;
    const orderBranchId = order.billing_branch_id || order.warehouse?.billing_branch_id;
    const belongsToBranch = orderBranchId === branchId;
    if (!belongsToOpenShift && !belongsToBranch) {
      throw new BadRequestException('La orden no pertenece a la sucursal de esta terminal de caja');
    }
    const existingCollection = await this.collectionRepo.findOne({
      where: { sales_order_id: order.id },
    });
    if (existingCollection) {
      throw new ConflictException('Esta orden ya fue cobrada');
    }
    const stillInCaja = await this.salesOrderRepo.findOne({
      where: { id: order.id, tenant_id: tenantId },
      select: { id: true, pos_stage: true },
    });
    if (!stillInCaja || !isPosStageInCaja(stillInCaja.pos_stage)) {
      throw new ConflictException(this.cajaRecallHub.messageFor(tenantId, 'sale', order.id, order.folio));
    }
    const orderTotal = Number(order.total);
    const amountPending = await this.salesOrderService.getAmountPending(order.id, tenantId);
    if (amountPending <= 0) {
      throw new BadRequestException('La orden ya no tiene saldo pendiente');
    }
    const customerId = await this.resolveCollectionCustomerId(tenantId, order, dto.customer_id);
    const customer = await this.customerRepo.findOne({
      where: { id: customerId, tenant_id: tenantId },
    });
    if (!customer) {
      throw new BadRequestException('Cliente no válido');
    }
    const isCredit = dto.payment_method === PosSalePaymentMethod.CREDIT;
    const creditCharge = isCredit
      ? await this.assertCustomerCanUseCredit(customer, amountPending, order)
      : null;
    const creditWaiverUsed = creditCharge?.usesWaiver ?? false;
    const fiscal = getFiscalInvoiceReadiness(customer);
    // Venta con anticipo aplicado: la factura de mercancía ya se timbró en Ventas; no se pide otra.
    if (order.advance_invoice_id) {
      dto.generate_invoice = false;
    }
    // A público en general no se piden datos fiscales del cliente.
    if (dto.generate_invoice && !dto.invoice_as_public) {
      if (isWalkInCustomer(customer) || !fiscal.fiscal_ready_for_invoice) {
        throw new BadRequestException(`No se puede generar factura: faltan ${fiscal.fiscal_missing_fields.join(', ') || 'datos fiscales'}`);
      }
    }
    const payment = await this.validateAndNormalizePayment(tenantId, dto, amountPending, order.id);
    const tenderLines = isCredit
      ? null
      : buildPosTenderPaymentLines(
          {
            amountCashMxn: payment.amountCashMxn,
            amountCashUsd: payment.amountCashUsd,
            usdExchangeRate: payment.usdExchangeRate,
            amountTransferMxn: payment.amountTransferMxn,
            transferReference: payment.transferReference,
            transferPayments: payment.transferPayments,
            amountCardMxn: payment.amountCardMxn,
            cardReference: payment.cardReference,
            cardPayments: payment.cardPayments,
            amountCheckMxn: payment.amountCheckMxn,
            amountCheckUsd: payment.amountCheckUsd,
            checkReference: payment.checkReference,
          },
          amountPending,
        );
    if (
      !isCredit &&
      dto.payment_method === PosSalePaymentMethod.MIXED &&
      (!tenderLines || tenderLines.length < 2)
    ) {
      throw new BadRequestException('No se pudo separar el cobro mixto en pagos');
    }
    const creditDocumentRate =
      isCredit && dto.order_currency === 'USD'
        ? await this.creditDocumentExchangeRate(tenantId, dto, creditCharge?.exchangeRate ?? null)
        : null;
    const documentCurrency = resolvePosDocumentCurrency({
      requested: dto.order_currency,
      isCredit,
      amountCashMxn: payment.amountCashMxn,
      amountCashUsd: payment.amountCashUsd,
      usdExchangeRate: isCredit ? creditDocumentRate : payment.usdExchangeRate,
      amountTransferMxn: payment.amountTransferMxn,
      amountCardMxn: payment.amountCardMxn,
      amountCheckMxn: payment.amountCheckMxn,
      amountCheckUsd: payment.amountCheckUsd,
      amountCreditMxn: payment.amountCreditMxn,
    });
    if (documentCurrency.error) {
      throw new BadRequestException(documentCurrency.error);
    }
    const collection = this.collectionRepo.create({
      id: uuidv4(),
      tenant_id: tenantId,
      sales_order_id: order.id,
      pos_daily_shift_id: shift.id,
      customer_id: customerId,
      payment_method: dto.payment_method,
      order_total_mxn: amountPending,
      amount_cash_mxn: payment.amountCashMxn,
      amount_cash_usd: payment.amountCashUsd,
      usd_exchange_rate: payment.usdExchangeRate,
      amount_transfer_mxn: payment.amountTransferMxn,
      transfer_reference: payment.transferReference,
      transfer_payments: payment.transferPayments.length > 0 ? payment.transferPayments : null,
      amount_card_mxn: payment.amountCardMxn,
      card_kind: sharedCardKind(payment.cardPayments),
      amount_check_mxn: payment.amountCheckMxn,
      amount_check_usd: payment.amountCheckUsd,
      check_reference: payment.checkReference ?? null,
      amount_credit_mxn: payment.amountCreditMxn,
      card_reference: payment.cardReference ?? null,
      card_payments: payment.cardPayments.length > 0 ? payment.cardPayments : null,
      transfer_payer_name: payment.payer.transferPayerName,
      transfer_payer_business_name: payment.payer.transferPayerBusinessName,
      card_payer_name: payment.payer.cardPayerName,
      card_payer_phone: payment.payer.cardPayerPhone,
      check_payer_name: payment.payer.checkPayerName,
      check_payer_phone: payment.payer.checkPayerPhone,
      received_cash_mxn: payment.receivedCashMxn,
      received_cash_usd: payment.receivedCashUsd,
      change_cash_mxn: payment.changeCashMxn,
      change_cash_usd: payment.changeCashUsd,
      collected_by_user_id: collectorId,
      notes: dto.notes ?? null,
    });
    const stageNow = await this.salesOrderRepo.findOne({
      where: { id: order.id, tenant_id: tenantId },
      select: { id: true, pos_stage: true, payment_status: true },
    });
    if (!stageNow || !isPosStageInCaja(stageNow.pos_stage) || stageNow.payment_status !== 'Pendiente') {
      throw new ConflictException(this.cajaRecallHub.messageFor(tenantId, 'sale', order.id, order.folio));
    }
    await this.collectionRepo.save(collection);
    if (!isCredit && tenderLines && tenderLines.length >= 2) {
      await this.salesOrderService.createPosTenderPayments(
        order.id,
        assignPosTenderCashierNotes(tenderLines, dto.notes),
        getTodayDateString(),
        tenantId,
        collectorId,
      );
    } else if (!isCredit) {
      const referenceNumber = payment.transferReference ||
        payment.checkReference ||
        payment.cardReference ||
        null;
      await this.salesOrderService.createPayment(order.id, {
        amount: amountPending,
        payment_date: getTodayDateString(),
        payment_method: dto.payment_method,
        currency: 'MXN',
        reference_number: referenceNumber ?? undefined,
        notes: dto.notes,
      }, tenantId, collectorId, 'pos_cobranza');
    }
    const paymentStatus = isCredit ? 'Pendiente' : 'Pagado';
    const creditInUsd = isCredit && documentCurrency.currency === 'USD';
    const storedCurrency = isCredit && !creditInUsd
      ? normalizeCreditCurrency(order.currency)
      : documentCurrency.currency;
    const storedExchangeRate = isCredit && !creditInUsd
      ? this.creditExchangeRateToStore(order, creditCharge?.exchangeRate ?? null)
      : documentCurrency.exchangeRate;
    await this.salesOrderRepo.update({ id: order.id, tenant_id: tenantId }, {
      payment_status: paymentStatus,
      is_credit: isCredit,
      currency: storedCurrency,
      exchange_rate: storedExchangeRate,
      invoice_requested: Boolean(dto.generate_invoice),
      collected_by_user_id: collectorId,
      customer_id: customerId,
      pos_daily_shift_id: shift.id,
      walk_in_name: isWalkInCustomer(customer)
        ? dto.walk_in_name !== undefined
          ? normalizeWalkInName(dto.walk_in_name)
          : order.walk_in_name
        : null,
      walk_in_phone: isWalkInCustomer(customer)
        ? dto.walk_in_phone !== undefined
          ? normalizeWalkInPhone(dto.walk_in_phone)
          : order.walk_in_phone
        : null,
      walk_in_rfc: isWalkInCustomer(customer)
        ? dto.walk_in_rfc !== undefined
          ? normalizeWalkInRfc(dto.walk_in_rfc)
          : order.walk_in_rfc
        : null,
    });
    if (isCredit) {
      await this.salesOrderService.captureCreditCharge(order.id, tenantId, collectorId);
      if (creditWaiverUsed && order.fiscal_configuration_id) {
        await this.customerCreditService.consumeExceedWaiver(tenantId, customer.id, order.fiscal_configuration_id);
      }
    }
    collection.customer = customer;
    collection.collected_by_user = collector;
    let receipt: PosReceiptResult | null = null;
    let receipt_error: string | null = null;
    try {
      receipt = await this.posReceiptService.generateAndSavePosTicket(tenantId, order.id, collectorId);
    }
    catch (error) {
      receipt_error =
        error instanceof Error ? error.message : 'Error desconocido al generar ticket';
      this.logger.error(`Venta cobrada pero fallo generacion de ticket ${order.id}: ${receipt_error}`);
    }
    return {
      message: isCredit
        ? 'Venta registrada a crédito correctamente'
        : 'Venta cobrada correctamente',
      collection: mapPosSaleCollection(collection),
      receipt,
      receipt_error,
      invoice: {
        requested: Boolean(dto.generate_invoice),
        fiscal_ready: fiscal.fiscal_ready_for_invoice,
        fiscal_missing_fields: fiscal.fiscal_missing_fields,
        stamp_path: dto.generate_invoice
          ? `/tenant/sales-orders/${order.id}/invoices/stamp`
          : null,
      },
      sales_order: {
        id: order.id,
        folio: order.folio,
        payment_status: paymentStatus,
        is_credit: isCredit,
        invoice_requested: Boolean(dto.generate_invoice),
        collected_by_user_id: collectorId,
        customer_id: customerId,
        customer: mapPosCustomer(customer),
        pos_daily_shift_id: shift.id,
        total: orderTotal,
        currency: storedCurrency,
        exchange_rate: storedExchangeRate,
        amount_collected: isCredit ? 0 : amountPending,
        amount_on_credit: isCredit ? amountPending : 0,
      },
    };
  }

  private async assignQueuedSalesToShift(
    tenantId: string,
    billingBranchId: string,
    shiftId: string,
  ): Promise<number> {
    const shift = await this.dailyShiftRepo.findOne({
      where: { id: shiftId, tenant_id: tenantId },
    });
    if (!shift) {
      return 0;
    }
    const queued = await this.salesOrderRepo
      .createQueryBuilder('so')
      .where('so.tenant_id = :tenantId', { tenantId })
      .andWhere('so.sales_order_type = :type', { type: 'POS' })
      .andWhere('so.general_status = :queued', { queued: 'En cola' })
      .andWhere('so.payment_status = :pending', { pending: 'Pendiente' })
      .andWhere('(so.pos_stage IS NULL OR so.pos_stage = :posStage)', {
      posStage: SalesOrderPosStage.Caja,
    })
      .andWhere(this.uncollectedSaleSql())
      .andWhere(this.applySalesOrderBranchScopeSql());
    this.bindSalesOrderBranch(queued, billingBranchId);
    const queuedOrders = await queued.getMany();
    const leftoverUnpaid = await this.salesOrderRepo
      .createQueryBuilder('so')
      .leftJoin('so.pos_daily_shift', 'linked_shift')
      .where('so.tenant_id = :tenantId', { tenantId })
      .andWhere('so.sales_order_type = :type', { type: 'POS' })
      .andWhere('so.general_status = :surtida', { surtida: 'Surtida' })
      .andWhere('so.payment_status = :pending', { pending: 'Pendiente' })
      .andWhere('(so.pos_stage IS NULL OR so.pos_stage = :posStage)', {
      posStage: SalesOrderPosStage.Caja,
    })
      .andWhere('(so.pos_daily_shift_id IS NULL OR linked_shift.status = :closedStatus)', { closedStatus: PosDailyShiftStatus.CLOSED })
      .andWhere(this.uncollectedSaleSql())
      .andWhere(this.applySalesOrderBranchScopeSql());
    this.bindSalesOrderBranch(leftoverUnpaid, billingBranchId);
    const leftoverOrders = await leftoverUnpaid.getMany();
    const toAssign = [...queuedOrders, ...leftoverOrders];
    if (!toAssign.length) {
      return 0;
    }
    const seen = new Set<string>();
    const unique = toAssign.filter((order) => {
      if (seen.has(order.id)) {
        return false;
      }
      seen.add(order.id);
      return true;
    });
    await this.salesOrderRepo.update({ id: In(unique.map((order) => order.id)) }, {
      general_status: 'Surtida',
      pos_daily_shift_id: shiftId,
    });
    return unique.length;
  }

  private applySalesOrderBranchScopeSql(): string {
    return '(so.billing_branch_id = :billingBranchId OR warehouse.billing_branch_id = :billingBranchId)';
  }

  private applySalesOrderBranchScope(
    qb: SelectQueryBuilder<SalesOrder>,
    billingBranchId: string,
  ): void {
    qb.leftJoin('so.warehouse', 'warehouse').andWhere(this.applySalesOrderBranchScopeSql(), {
      billingBranchId,
    });
  }

  private bindSalesOrderBranch(
    qb: SelectQueryBuilder<SalesOrder>,
    billingBranchId: string,
  ): void {
    qb.leftJoin('so.warehouse', 'warehouse').setParameter('billingBranchId', billingBranchId);
  }

  private uncollectedSaleSql(): string {
    return `NOT EXISTS (
      SELECT 1 FROM pos_sale_collections col
      WHERE col.sales_order_id = so.id
    )`;
  }

  private async requireSellerUser(tenantId: string, sellerUserId: string) {
    const seller = await this.userRepo.findOne({
      where: {
        id: sellerUserId,
        tenant_id: tenantId,
      },
    });

    if (!seller) {
      throw new BadRequestException('Vendedor no válido para venta POS');
    }

    if (seller.pos_user_code == null) {
      throw new BadRequestException(
        'El vendedor debe tener un código POS para operar en ventas',
      );
    }

    return seller;
  }

  private async resolveCollectionCustomerId(
    tenantId: string,
    order: SalesOrder,
    customerId?: number,
  ): Promise<number> {
    const normalizedCustomerId =
      customerId === undefined || customerId === null ? undefined : Number(customerId);

    if (
      normalizedCustomerId !== undefined &&
      !Number.isNaN(normalizedCustomerId) &&
      normalizedCustomerId > 0
    ) {
      const customer = await this.customerRepo.findOne({
        where: { id: normalizedCustomerId, tenant_id: tenantId },
      });
      if (!customer) {
        throw new BadRequestException('Cliente no válido');
      }
      return customer.id;
    }

    return order.customer_id;
  }

  normalizeCollectPayment(tenantId: string, dto: CollectPosSaleDto, orderTotal: number) {
    return this.validateAndNormalizePayment(tenantId, dto, orderTotal);
  }

  private async validateAndNormalizePayment(
    tenantId: string,
    dto: CollectPosSaleDto,
    orderTotal: number,
    salesOrderId?: string,
  ) {
    const amountCashMxn = Number(dto.amount_cash_mxn ?? 0);
    const amountCashUsd = Number(dto.amount_cash_usd ?? 0);
    const transferPayments = normalizeTransferPayments({
      transfer_payments: dto.transfer_payments,
      amount_transfer_mxn: dto.amount_transfer_mxn,
      transfer_reference: dto.transfer_reference,
    });
    const amountTransferMxn = sumTransferPayments(transferPayments);
    if (transferPayments.some((item) => !item.reference)) {
      throw new BadRequestException(
        transferPayments.length > 1
          ? 'Cada transferencia necesita su referencia'
          : 'transfer_reference es obligatorio para pagos por transferencia',
      );
    }
    const repeatedTransferReference = duplicateTransferReference(transferPayments);
    if (repeatedTransferReference) {
      throw new BadRequestException(
        `La referencia ${repeatedTransferReference} está repetida en esta venta`,
      );
    }
    if (
      dto.amount_transfer_mxn != null &&
      transferPayments.length > 0 &&
      Math.abs(amountTransferMxn - Number(dto.amount_transfer_mxn)) > 0.01
    ) {
      throw new BadRequestException(
        'amount_transfer_mxn debe coincidir con la suma de transfer_payments',
      );
    }
    await this.assertTransferReferencesAreNew(tenantId, transferPayments, salesOrderId);
    const cardPayments = normalizeCardPayments({
      card_payments: dto.card_payments,
      amount_card_mxn: dto.amount_card_mxn,
      card_reference: dto.card_reference,
      card_kind: dto.card_kind,
    });
    const amountCardMxn = sumCardPayments(cardPayments);
    if (amountCardMxn > 0 && cardPayments.some((item) => !item.card_kind)) {
      throw new BadRequestException('Indica si la tarjeta es de débito o crédito');
    }
    if (dto.amount_card_mxn != null &&
      cardPayments.length > 0 &&
      Math.abs(amountCardMxn - Number(dto.amount_card_mxn)) > 0.01) {
      throw new BadRequestException('amount_card_mxn debe coincidir con la suma de card_payments');
    }
    const amountCheckMxn = Number(dto.amount_check_mxn ?? 0);
    const amountCheckUsd = Number(dto.amount_check_usd ?? 0);
    const amountCreditMxn = dto.payment_method === PosSalePaymentMethod.CREDIT
      ? Number(dto.amount_credit_mxn ?? orderTotal)
      : Number(dto.amount_credit_mxn ?? 0);
    const receivedCashMxn = Number(dto.received_cash_mxn ?? amountCashMxn);
    const receivedCashUsd = Number(dto.received_cash_usd ?? amountCashUsd);
    const needsUsdRate = amountCashUsd > 0 || receivedCashUsd > 0 || amountCheckUsd > 0;
    let usdExchangeRate = needsUsdRate ? Number(dto.usd_exchange_rate ?? 0) : null;
    if (needsUsdRate && (!usdExchangeRate || usdExchangeRate <= 0)) {
      usdExchangeRate = await this.resolveUsdExchangeRate(tenantId);
    }
    if (needsUsdRate && (!usdExchangeRate || usdExchangeRate <= 0)) {
      throw new BadRequestException('No hay tipo de cambio. Captúralo en Tipo de Cambio o indícalo al cobrar en USD');
    }
    if ((amountCheckMxn > 0 || amountCheckUsd > 0) && !dto.check_reference?.trim()) {
      throw new BadRequestException('check_reference es obligatorio para pagos con cheque');
    }
    const payer = resolvePayerContact(dto, {
      transferMxn: amountTransferMxn,
      cardMxn: amountCardMxn,
      checkMxn: amountCheckMxn,
      checkUsd: amountCheckUsd,
    });
    if (payer.error) {
      throw new BadRequestException(payer.error);
    }
    let appliedCashMxn = amountCashMxn;
    let appliedCashUsd = amountCashUsd;
    let changeCashMxn = Math.max(0, roundPosMoney(receivedCashMxn - amountCashMxn));
    let changeCashUsd = Math.max(0, roundPosMoney(receivedCashUsd - amountCashUsd));
    if (dto.payment_method === PosSalePaymentMethod.CASH) {
      const split = splitCashPayment(orderTotal, receivedCashMxn, receivedCashUsd, usdExchangeRate ?? 0);
      if (!split.covers) {
        const receivedEq = cashReceivedEquivalentMxn(receivedCashMxn, receivedCashUsd, usdExchangeRate ?? 0);
        throw new BadRequestException(`El efectivo recibido (${receivedEq.toFixed(2)}) no cubre el total de la orden (${orderTotal.toFixed(2)})`);
      }
      appliedCashMxn = split.amountCashMxn;
      appliedCashUsd = split.amountCashUsd;
      changeCashMxn = split.changeCashMxn;
      changeCashUsd = split.changeCashUsd;
    }
    else {
      const paidMxn = amountCashMxn +
        amountCashUsd * (usdExchangeRate ?? 0) +
        amountTransferMxn +
        amountCardMxn +
        amountCheckMxn +
        amountCheckUsd * (usdExchangeRate ?? 0) +
        amountCreditMxn;
      const usdLegs = (amountCashUsd > 0 ? 1 : 0) + (amountCheckUsd > 0 ? 1 : 0);
      const tolerance = usdLegs > 0 ? usdCentToleranceMxn(usdExchangeRate ?? 0) * usdLegs : 0.01;
      if (Math.abs(paidMxn - orderTotal) > tolerance + 0.001) {
        throw new BadRequestException(`El monto cubierto (${paidMxn.toFixed(2)}) debe coincidir con el total de la orden (${orderTotal.toFixed(2)})`);
      }
    }
    this.assertPaymentMethodShape(dto.payment_method, {
      amountCashMxn: appliedCashMxn,
      amountCashUsd: appliedCashUsd,
      amountTransferMxn,
      amountCardMxn,
      amountCheckMxn,
      amountCheckUsd,
      amountCreditMxn,
      cardPaymentCount: cardPayments.length,
      transferPaymentCount: transferPayments.length,
    });
    if (receivedCashMxn + 0.0001 < appliedCashMxn) {
      throw new BadRequestException('received_cash_mxn es menor al monto en efectivo MXN');
    }
    if (receivedCashUsd + 0.0001 < appliedCashUsd) {
      throw new BadRequestException('received_cash_usd es menor al monto en efectivo USD');
    }
    return {
      amountCashMxn: appliedCashMxn,
      amountCashUsd: appliedCashUsd,
      usdExchangeRate,
      amountTransferMxn,
      transferReference: firstTransferReference(transferPayments),
      transferPayments,
      amountCardMxn,
      amountCheckMxn,
      amountCheckUsd,
      checkReference: dto.check_reference?.trim() ?? null,
      amountCreditMxn,
      cardReference: firstCardReference(cardPayments) ?? dto.card_reference?.trim() ?? null,
      cardPayments,
      receivedCashMxn,
      receivedCashUsd,
      changeCashMxn,
      changeCashUsd,
      payer: payer.contact,
    };
  }

  async assertTransferReferencesAreNew(
    tenantId: string,
    payments: PosTransferPayment[],
    salesOrderId?: string,
  ): Promise<void> {
    const keys = [...new Set(payments.map((item) => transferReferenceKey(item.reference)).filter(Boolean))];
    if (keys.length === 0) return;
    const placeholders = keys.map(() => '?').join(', ');
    const params = [tenantId, ...keys];
    const collectionScope = salesOrderId ? 'AND sales_order_id <> ?' : '';
    const collectionParams = salesOrderId ? [...params, salesOrderId] : params;
    const [salePayments, collections, collectionLines, abonos, advances] = await Promise.all([
      this.collectionRepo.query(
        `SELECT UPPER(TRIM(reference_number)) AS ref
         FROM inv_s_sales_order_payments
         WHERE tenant_id = ?
           AND payment_method = 'transfer'
           AND reference_number IS NOT NULL
           AND TRIM(reference_number) <> ''
           AND UPPER(TRIM(reference_number)) IN (${placeholders})`,
        params,
      ),
      this.collectionRepo.query(
        `SELECT UPPER(TRIM(transfer_reference)) AS ref
         FROM pos_sale_collections
         WHERE tenant_id = ?
           AND transfer_reference IS NOT NULL
           AND TRIM(transfer_reference) <> ''
           AND UPPER(TRIM(transfer_reference)) IN (${placeholders})
           ${collectionScope}`,
        collectionParams,
      ),
      this.collectionRepo.query(
        `SELECT UPPER(TRIM(jt.spei_reference)) AS ref
         FROM pos_sale_collections collection
         JOIN JSON_TABLE(
           collection.transfer_payments,
           '$[*]' COLUMNS (spei_reference VARCHAR(120) PATH '$.reference')
         ) jt
         WHERE collection.tenant_id = ?
           AND collection.transfer_payments IS NOT NULL
           AND jt.spei_reference IS NOT NULL
           AND TRIM(jt.spei_reference) <> ''
           AND UPPER(TRIM(jt.spei_reference)) IN (${placeholders})
           ${salesOrderId ? 'AND collection.sales_order_id <> ?' : ''}`,
        collectionParams,
      ),
      this.collectionRepo.query(
        `SELECT UPPER(TRIM(reference_number)) AS ref
         FROM pos_shift_abonos
         WHERE tenant_id = ?
           AND payment_method = 'transfer'
           AND reference_number IS NOT NULL
           AND TRIM(reference_number) <> ''
           AND UPPER(TRIM(reference_number)) IN (${placeholders})`,
        params,
      ),
      this.collectionRepo.query(
        `SELECT UPPER(TRIM(jt.spei_reference)) AS ref
         FROM advance_shift_payments payment
         JOIN JSON_TABLE(
           payment.transfer_payments,
           '$[*]' COLUMNS (spei_reference VARCHAR(120) PATH '$.reference')
         ) jt
         WHERE payment.tenant_id = ?
           AND payment.voided_at IS NULL
           AND payment.transfer_payments IS NOT NULL
           AND jt.spei_reference IS NOT NULL
           AND TRIM(jt.spei_reference) <> ''
           AND UPPER(TRIM(jt.spei_reference)) IN (${placeholders})`,
        params,
      ),
    ]);
    const used = new Set<string>();
    for (const row of [...salePayments, ...collections, ...collectionLines, ...abonos, ...advances]) {
      const raw = row?.ref ?? row?.REF;
      const ref = transferReferenceKey(String(raw ?? ''));
      if (ref) used.add(ref);
    }
    const hit = payments.find((item) => used.has(transferReferenceKey(item.reference)));
    if (hit) {
      throw new BadRequestException(`La referencia ${hit.reference} ya está registrada`);
    }
  }

  private assertPaymentMethodShape(
    method: PosSalePaymentMethod,
    amounts: {
      amountCashMxn: number;
      amountCashUsd: number;
      amountTransferMxn: number;
      amountCardMxn: number;
      amountCheckMxn: number;
      amountCheckUsd: number;
      amountCreditMxn: number;
      cardPaymentCount: number;
      transferPaymentCount: number;
    },
  ) {
    const { amountCashMxn, amountCashUsd, amountTransferMxn, amountCardMxn, amountCheckMxn, amountCheckUsd, amountCreditMxn, cardPaymentCount, transferPaymentCount, } = amounts;
    const cashTotal = amountCashMxn + amountCashUsd;
    const checkTotal = amountCheckMxn + amountCheckUsd;
    const cardParts = cardPaymentCount > 0 ? cardPaymentCount : amountCardMxn > 0 ? 1 : 0;
    const transferParts = transferPaymentCount > 0 ? transferPaymentCount : amountTransferMxn > 0 ? 1 : 0;
    const mixedParts = [cashTotal > 0, checkTotal > 0].filter(Boolean).length +
      cardParts +
      transferParts;
    switch (method) {
      case PosSalePaymentMethod.CASH:
        if (cashTotal <= 0 ||
          amountTransferMxn > 0 ||
          amountCardMxn > 0 ||
          checkTotal > 0 ||
          amountCreditMxn > 0) {
          throw new BadRequestException('payment_method cash requiere montos en efectivo MXN y/o USD');
        }
        break;
      case PosSalePaymentMethod.TRANSFER:
        if (transferParts > 1) {
          throw new BadRequestException(
            'Varias transferencias se cobran en mixto. Envía payment_method mixed con transfer_payments',
          );
        }
        if (amountTransferMxn <= 0 ||
          cashTotal > 0 ||
          amountCardMxn > 0 ||
          checkTotal > 0 ||
          amountCreditMxn > 0) {
          throw new BadRequestException('payment_method transfer requiere amount_transfer_mxn');
        }
        break;
      case PosSalePaymentMethod.CARD:
        if (cardParts > 1) {
          throw new BadRequestException('Varias tarjetas se cobran en mixto. Envía payment_method mixed con card_payments');
        }
        if (amountCardMxn <= 0 ||
          cashTotal > 0 ||
          amountTransferMxn > 0 ||
          checkTotal > 0 ||
          amountCreditMxn > 0) {
          throw new BadRequestException('payment_method card requiere amount_card_mxn');
        }
        break;
      case PosSalePaymentMethod.CHECK:
        if (checkTotal <= 0 ||
          cashTotal > 0 ||
          amountTransferMxn > 0 ||
          amountCardMxn > 0 ||
          amountCreditMxn > 0) {
          throw new BadRequestException('payment_method check requiere amount_check_mxn o amount_check_usd');
        }
        break;
      case PosSalePaymentMethod.MIXED:
        if (mixedParts < 2 || amountCreditMxn > 0) {
          throw new BadRequestException('payment_method mixed requiere al menos dos formas de pago (efectivo, transferencia, cheque, dos o más tarjetas o dos o más transferencias)');
        }
        break;
      case PosSalePaymentMethod.CREDIT:
        if (amountCreditMxn <= 0 ||
          cashTotal > 0 ||
          amountTransferMxn > 0 ||
          amountCardMxn > 0 ||
          checkTotal > 0) {
          throw new BadRequestException('payment_method credit requiere amount_credit_mxn y no admite otras formas de pago');
        }
        break;
      default:
        throw new BadRequestException('Método de pago no válido');
    }
  }

  private async assertCustomerCanUseCredit(
    customer: Customer,
    amount: number,
    order: SalesOrder,
  ): Promise<{ usesWaiver: boolean; exchangeRate: number | null }> {
    if (isWalkInCustomer(customer)) {
      throw new BadRequestException('El cliente de mostrador no puede pagar a crédito');
    }
    if (!order.fiscal_configuration_id) {
      throw new BadRequestException('La orden no tiene razón social para aplicar crédito');
    }
    const snapshot = await this.customerCreditService.getSnapshotForFiscal(customer, order.fiscal_configuration_id);
    if (!snapshot.credit_enabled) {
      throw new BadRequestException('El cliente no tiene crédito activo con esta razón social');
    }
    const storedRate = Number(order.exchange_rate);
    const momentRate = storedRate > 0
      ? storedRate
      : await this.exchangeRateForOrderDate(customer.tenant_id, order.created_at);
    // Los importes de la orden siempre están en MXN; `currency` solo indica la moneda del documento.
    const exchangeRate = creditConversionRate({
      orderCurrency: 'MXN',
      creditCurrency: snapshot.credit_currency,
      orderExchangeRate: storedRate,
      dailyExchangeRate: momentRate,
    });
    const converted = amountInCreditCurrency({
      amount,
      orderCurrency: 'MXN',
      creditCurrency: snapshot.credit_currency,
      exchangeRate,
    });
    if (converted.error || converted.amount == null) {
      throw new BadRequestException(converted.error || 'No hay tipo de cambio para convertir el crédito de la orden');
    }
    const usesWaiver = creditChargeUsesExceedWaiver(converted.amount, snapshot.credit_available, snapshot.allow_credit_exceed);
    if (converted.amount - snapshot.credit_available > 0.01 && !usesWaiver) {
      throw new BadRequestException(`Crédito insuficiente. Disponible: ${snapshot.credit_available.toFixed(2)} ${snapshot.credit_currency}`);
    }
    return {
      usesWaiver,
      exchangeRate: snapshot.credit_currency === 'MXN' ? null : exchangeRate,
    };
  }

  private async exchangeRateByOrderMoment(
    tenantId: string,
    orders: SalesOrder[],
  ): Promise<Map<string, number | null>> {
    const rates = new Map<string, number | null>();
    const byDate = new Map<string, number | null>();
    for (const order of orders) {
      const stored = Number(order.exchange_rate);
      if (stored > 0) {
        rates.set(order.id, stored);
        continue;
      }
      const date = creditRateDate(order.created_at);
      if (!date) {
        rates.set(order.id, null);
        continue;
      }
      if (!byDate.has(date)) {
        byDate.set(date, await this.exchangeRateForOrderDate(tenantId, order.created_at));
      }
      rates.set(order.id, byDate.get(date) ?? null);
    }
    return rates;
  }

  private async exchangeRateForOrderDate(
    tenantId: string,
    createdAt: Date | string | null | undefined,
  ): Promise<number | null> {
    const date = creditRateDate(createdAt);
    const row = await this.exchangeRateService.getDailyRate(tenantId, date ?? undefined);
    const value = Number(row?.exchange_rate ?? 0);
    return value > 0 ? value : null;
  }

  /** T.C. para dejar en USD una venta a crédito: el usado para el crédito, el del cobro o el del día. */
  private async creditDocumentExchangeRate(
    tenantId: string,
    dto: CollectPosSaleDto,
    creditRate: number | null,
  ): Promise<number | null> {
    if (creditRate != null && creditRate > 0) {
      return creditRate;
    }
    const requested = Number(dto.usd_exchange_rate ?? 0);
    if (requested > 0) {
      return requested;
    }
    const daily = await this.resolveUsdExchangeRate(tenantId);
    return daily && daily > 0 ? daily : null;
  }

  private creditExchangeRateToStore(order: SalesOrder, creditRate: number | null): number | null {
    if (normalizeCreditCurrency(order.currency) === 'USD') {
      const stored = Number(order.exchange_rate);
      return stored > 0 ? stored : creditRate;
    }
    return creditRate;
  }

  private mapCollectedSaleRow(collection: PosSaleCollection) {
    const order = collection.sales_order;

    return {
      collection_id: collection.id,
      collected_at: collection.created_at,
      payment: mapPosSaleCollection(collection),
      sales_order: order
        ? {
            id: order.id,
            folio: order.folio,
            total: Number(order.total),
            subtotal: Number(order.subtotal),
            created_at: order.created_at,
            walk_in_name: order.walk_in_name,
            walk_in_rfc: order.walk_in_rfc,
            for_shipping: !!order.for_shipping,
            seller_user: order.seller_user
              ? {
                  id: order.seller_user.id,
                  first_name: order.seller_user.first_name,
                  last_name: order.seller_user.last_name,
                  pos_user_code: order.seller_user.pos_user_code,
                }
              : null,
            terminal_user: order.terminal_user
              ? {
                  id: order.terminal_user.id,
                  first_name: order.terminal_user.first_name,
                  last_name: order.terminal_user.last_name,
                  pos_user_type: order.terminal_user.pos_user_type,
                }
              : null,
          }
        : null,
      customer: collection.customer
        ? {
            id: collection.customer.id,
            name: collection.customer.name,
            lastname: collection.customer.lastname,
            company_name: collection.customer.company_name,
            fiscal_razon_social: collection.customer.fiscal_razon_social,
            is_walk_in: isWalkInCustomer(collection.customer),
          }
        : null,
      collected_by_user: collection.collected_by_user
        ? {
            id: collection.collected_by_user.id,
            first_name: collection.collected_by_user.first_name,
            last_name: collection.collected_by_user.last_name,
          }
        : null,
    };
  }

  private buildCollectedSalesSummary(collections: PosSaleCollection[]) {
    const summary = {
      count: collections.length,
      total_mxn: 0,
      cash_mxn: 0,
      cash_usd: 0,
      transfer_mxn: 0,
      card_mxn: 0,
      check_mxn: 0,
      check_usd: 0,
      credit_mxn: 0,
    };

    for (const collection of collections) {
      summary.total_mxn += Number(collection.order_total_mxn);
      summary.cash_mxn += Number(collection.amount_cash_mxn);
      summary.cash_usd += Number(collection.amount_cash_usd);
      summary.transfer_mxn += Number(collection.amount_transfer_mxn);
      summary.card_mxn += Number(collection.amount_card_mxn);
      summary.check_mxn += Number(collection.amount_check_mxn ?? 0);
      summary.check_usd += Number(collection.amount_check_usd ?? 0);
      summary.credit_mxn += Number(collection.amount_credit_mxn ?? 0);
    }

    return summary;
  }

  async getSaleReceipt(tenantId: string, salesOrderId: string, userId: string) {
    try {
      return {
        receipt: await this.posReceiptService.getPosTicket(tenantId, salesOrderId),
      };
    }
    catch (error) {
      if (!(error instanceof NotFoundException) ||
        error.message !== 'Ticket de recibo no generado para esta orden') {
        throw error;
      }
      return {
        receipt: await this.posReceiptService.generateAndSavePosTicket(tenantId, salesOrderId, userId),
      };
    }
  }

  async getSaleReceiptRaw(tenantId: string, salesOrderId: string, res: any) {
    const { buffer, fileName } = await this.posReceiptService.getPosTicketRawBuffer(
      tenantId,
      salesOrderId,
    );
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Disposition', `inline; filename="${fileName}"`);
    res.send(buffer);
  }

  async getSaleCollection(tenantId: string, salesOrderId: string) {
    const collection = await this.collectionRepo.findOne({
      where: { tenant_id: tenantId, sales_order_id: salesOrderId },
      relations: ['customer', 'collected_by_user'],
    });

    if (!collection) {
      throw new NotFoundException('Cobro no encontrado para esta orden');
    }

    return { collection: mapPosSaleCollection(collection) };
  }

  async returnSaleToVentas(
    tenantId: string,
    terminalUserId: string,
    salesOrderId: string,
  ) {
    const cajaUser = await this.requireCobranzaTerminal(tenantId, terminalUserId);
    const order = await this.salesOrderRepo.findOne({
      where: { id: salesOrderId, tenant_id: tenantId },
      relations: ['warehouse', 'seller_user', 'terminal_user', 'customer'],
    });
    if (!order) {
      throw new NotFoundException('Orden de venta no encontrada');
    }

    await this.assertOrderBelongsToTerminalBranch(order, cajaUser);

    const blocked = await this.salesOrderService.getPosReturnBlockedReason(
      order,
      tenantId,
    );
    if (blocked) {
      throw new BadRequestException(blocked);
    }

    order.pos_stage = SalesOrderPosStage.Ventas;
    order.updated_by = terminalUserId;
    await this.salesOrderRepo.save(order);
    this.cajaRecallHub.publish({
      tenantId,
      branchId: order.billing_branch_id || order.warehouse?.billing_branch_id || cajaUser.billing_branch_id || null,
      id: order.id,
      kind: 'sale',
      folio: order.folio || order.id,
      recalledByName: this.personName(cajaUser) || 'Caja',
    });

    return {
      message: 'El ticket se regresó a ventas',
      sales_order: this.mapPosTicketSummary(order),
    };
  }

  async returnQuotationToVentas(
    tenantId: string,
    terminalUserId: string,
    quotationId: string,
  ) {
    const cajaUser = await this.requireCobranzaTerminal(tenantId, terminalUserId);
    const quotation = await this.quotationRepo.findOne({
      where: { id: quotationId, tenant_id: tenantId },
      relations: ['customer', 'seller_user', 'warehouse'],
    });
    if (!quotation) {
      throw new NotFoundException('Cotización no encontrada');
    }
    await this.assertQuotationBelongsToTerminalBranch(quotation, cajaUser);
    const vigente = await this.advanceCfdi.findVigenteAdvance(tenantId, 'quotations', quotation.id);
    const blocked = getQuotationReturnToSalesBlockedReason({
      generalStatus: quotation.general_status,
      advanceRequestedTotal: quotation.advance_requested_total,
      posStage: quotation.pos_stage,
      hasVigenteAdvance: Boolean(vigente),
      hasConvertedSale: Boolean(quotation.converted_to_sales_order_id),
    });
    if (blocked) {
      throw new BadRequestException(blocked);
    }
    await this.releaseConvertedAdvanceSale(quotation, tenantId, terminalUserId);
    quotation.pos_stage = SalesOrderPosStage.Ventas;
    quotation.updated_by = terminalUserId;
    await this.quotationRepo.save(quotation);
    this.cajaRecallHub.publish({
      tenantId,
      branchId: quotation.billing_branch_id || quotation.warehouse?.billing_branch_id || cajaUser.billing_branch_id || null,
      id: quotation.id,
      kind: 'advance',
      folio: quotation.folio || quotation.id,
      recalledByName: this.personName(cajaUser) || 'Caja',
    });
    return {
      message: 'El anticipo se regresó a ventas',
      quotation: this.mapQuotationTicketSummary(quotation),
    };
  }

  async recallSaleFromCaja(
    tenantId: string,
    terminalUserId: string,
    salesOrderId: string,
    sellerUserId?: string,
  ) {
    const ventasUser = await this.requireVentasTerminal(tenantId, terminalUserId);
    const order = await this.salesOrderRepo.findOne({
      where: { id: salesOrderId, tenant_id: tenantId },
      relations: ['warehouse', 'seller_user', 'terminal_user', 'customer'],
    });
    if (!order) {
      throw new NotFoundException('Orden de venta no encontrada');
    }
    await this.assertOrderBelongsToTerminalBranch(order, ventasUser);
    const existingCollection = await this.collectionRepo.findOne({
      where: { sales_order_id: order.id },
    });
    if (existingCollection) {
      throw new ConflictException('Esta orden ya fue cobrada');
    }
    const blocked = await this.salesOrderService.getPosReturnBlockedReason(order, tenantId);
    if (blocked) {
      throw new BadRequestException(blocked);
    }
    const cajaWasOpen = this.cajaHasItOpen(order.pos_caja_opened_at);
    order.pos_stage = SalesOrderPosStage.Ventas;
    order.pos_caja_opened_at = null;
    order.pos_caja_opened_by = null;
    order.updated_by = terminalUserId;
    await this.salesOrderRepo.save(order);
    const recalledByName = await this.resolveRecallActorName(tenantId, ventasUser, sellerUserId);
    const notice = this.cajaRecallHub.publish({
      tenantId,
      branchId: order.billing_branch_id || order.warehouse?.billing_branch_id || ventasUser.billing_branch_id || null,
      id: order.id,
      kind: 'sale',
      folio: order.folio || order.id,
      recalledByName,
    });
    return {
      message: cajaWasOpen
        ? `${notice.recalledByName} regresó ${notice.folio} a POS Ventas. Caja la tenía abierta.`
        : 'El ticket se regresó a ventas',
      caja_was_open: cajaWasOpen,
      recalled_by_name: notice.recalledByName,
      sales_order: this.mapPosTicketSummary(order),
    };
  }

  async recallQuotationFromCaja(
    tenantId: string,
    terminalUserId: string,
    quotationId: string,
    sellerUserId?: string,
  ) {
    const ventasUser = await this.requireVentasTerminal(tenantId, terminalUserId);
    const quotation = await this.quotationRepo.findOne({
      where: { id: quotationId, tenant_id: tenantId },
      relations: ['customer', 'seller_user', 'warehouse'],
    });
    if (!quotation) {
      throw new NotFoundException('Cotización no encontrada');
    }
    await this.assertQuotationBelongsToTerminalBranch(quotation, ventasUser);
    const vigente = await this.advanceCfdi.findVigenteAdvance(tenantId, 'quotations', quotation.id);
    const blocked = getQuotationReturnToSalesBlockedReason({
      generalStatus: quotation.general_status,
      advanceRequestedTotal: quotation.advance_requested_total,
      posStage: quotation.pos_stage,
      hasVigenteAdvance: Boolean(vigente),
      hasConvertedSale: Boolean(quotation.converted_to_sales_order_id),
    });
    if (blocked) {
      throw new BadRequestException(blocked);
    }
    await this.releaseConvertedAdvanceSale(quotation, tenantId, terminalUserId);
    const cajaWasOpen = this.cajaHasItOpen(quotation.pos_caja_opened_at);
    quotation.pos_stage = SalesOrderPosStage.Ventas;
    quotation.pos_caja_opened_at = null;
    quotation.pos_caja_opened_by = null;
    quotation.updated_by = terminalUserId;
    await this.quotationRepo.save(quotation);
    const recalledByName = await this.resolveRecallActorName(tenantId, ventasUser, sellerUserId);
    const notice = this.cajaRecallHub.publish({
      tenantId,
      branchId: quotation.billing_branch_id || quotation.warehouse?.billing_branch_id || ventasUser.billing_branch_id || null,
      id: quotation.id,
      kind: 'advance',
      folio: quotation.folio || quotation.id,
      recalledByName,
    });
    return {
      message: cajaWasOpen
        ? `${notice.recalledByName} regresó ${notice.folio} a POS Ventas. Caja la tenía abierta.`
        : 'El anticipo se regresó a ventas',
      caja_was_open: cajaWasOpen,
      recalled_by_name: notice.recalledByName,
      quotation: this.mapQuotationTicketSummary(quotation),
    };
  }

  async touchSaleCajaPresence(tenantId: string, terminalUserId: string, salesOrderId: string) {
    const cajaUser = await this.requireCobranzaTerminal(tenantId, terminalUserId);
    const order = await this.salesOrderRepo.findOne({
      where: { id: salesOrderId, tenant_id: tenantId },
      relations: ['warehouse'],
    });
    if (!order) {
      throw new NotFoundException('Orden de venta no encontrada');
    }
    await this.assertOrderBelongsToTerminalBranch(order, cajaUser);
    return this.markCajaPresence(order, terminalUserId, true);
  }

  async releaseSaleCajaPresence(tenantId: string, terminalUserId: string, salesOrderId: string) {
    const cajaUser = await this.requireCobranzaTerminal(tenantId, terminalUserId);
    const order = await this.salesOrderRepo.findOne({
      where: { id: salesOrderId, tenant_id: tenantId },
      relations: ['warehouse'],
    });
    if (!order) {
      return { released: false };
    }
    await this.assertOrderBelongsToTerminalBranch(order, cajaUser);
    if (order.pos_caja_opened_by === terminalUserId) {
      order.pos_caja_opened_at = null;
      order.pos_caja_opened_by = null;
      await this.salesOrderRepo.save(order);
    }
    return { released: true };
  }

  async touchQuotationCajaPresence(tenantId: string, terminalUserId: string, quotationId: string) {
    const cajaUser = await this.requireCobranzaTerminal(tenantId, terminalUserId);
    const quotation = await this.quotationRepo.findOne({
      where: { id: quotationId, tenant_id: tenantId },
      relations: ['warehouse'],
    });
    if (!quotation) {
      throw new NotFoundException('Cotización no encontrada');
    }
    await this.assertQuotationBelongsToTerminalBranch(quotation, cajaUser);
    return this.markCajaPresence(quotation, terminalUserId, false);
  }

  async releaseQuotationCajaPresence(tenantId: string, terminalUserId: string, quotationId: string) {
    const cajaUser = await this.requireCobranzaTerminal(tenantId, terminalUserId);
    const quotation = await this.quotationRepo.findOne({
      where: { id: quotationId, tenant_id: tenantId },
      relations: ['warehouse'],
    });
    if (!quotation) {
      return { released: false };
    }
    await this.assertQuotationBelongsToTerminalBranch(quotation, cajaUser);
    if (quotation.pos_caja_opened_by === terminalUserId) {
      quotation.pos_caja_opened_at = null;
      quotation.pos_caja_opened_by = null;
      await this.quotationRepo.save(quotation);
    }
    return { released: true };
  }

  /** Sucursal en la que trabaja el usuario; si pide otra, debe tenerla asignada. */
  async resolveUserBranchId(tenantId: string, userId: string, requested?: string): Promise<string> {
    return this.resolveAccessibleBranchId(await this.requirePosTerminal(tenantId, userId), requested);
  }

  /**
   * Cancela un ticket que está esperando en caja. Si es la venta de un anticipo (con su factura),
   * cancela todo el anticipo: nota de crédito, mercancía, anticipo, cobro y cotización.
   */
  /** Cancela un anticipo desde POS (caja o Ventas). No filtra por vendedor: el cajero no suele serlo. */
  async cancelPendingQuotation(tenantId: string, userId: string, quotationId: string) {
    const quotation = await this.quotationService.cancelAdvance(quotationId, tenantId, userId, '03');
    return { cancelled: true, folio: quotation.folio, advance: true };
  }

  async cancelPendingSale(tenantId: string, userId: string, salesOrderId: string) {
    const order = await this.salesOrderRepo.findOne({
      where: { id: salesOrderId, tenant_id: tenantId },
    });
    if (!order) {
      throw new NotFoundException('Orden de venta no encontrada');
    }
    if (order.advance_invoice_id && order.converted_from_quotation_id) {
      const quotation = await this.quotationRepo.findOne({
        where: { id: order.converted_from_quotation_id, tenant_id: tenantId },
      });
      if (quotation && quotation.general_status !== 'Cancelada') {
        await this.quotationService.cancelAdvance(quotation.id, tenantId, userId, '03');
        return { cancelled: true, folio: order.folio, advance: true };
      }
    }
    await this.salesOrderService.cancel(salesOrderId, tenantId, userId);
    return { cancelled: true, folio: order.folio, advance: false };
  }

  async updateSaleCustomer(
    tenantId: string,
    terminalUserId: string,
    salesOrderId: string,
    dto: UpdatePosCustomerDto,
  ) {
    const terminalUser = await this.requirePosTerminal(tenantId, terminalUserId);
    const order = await this.salesOrderRepo.findOne({
      where: { id: salesOrderId, tenant_id: tenantId },
      relations: ['warehouse', 'customer'],
    });
    if (!order) {
      throw new NotFoundException('Orden de venta no encontrada');
    }
    await this.assertOrderBelongsToTerminalBranch(order, terminalUser);
    this.assertCanEditPosCustomer(terminalUser, order.pos_stage);
    if (order.sales_order_type !== 'POS') {
      throw new BadRequestException('Solo se puede cambiar el cliente de una orden POS');
    }
    if (order.payment_status !== 'Pendiente' || order.general_status === 'Cancelada') {
      throw new BadRequestException('La orden ya no se puede modificar');
    }
    const existingCollection = await this.collectionRepo.findOne({
      where: { sales_order_id: order.id },
    });
    if (existingCollection) {
      throw new ConflictException('Esta orden ya fue cobrada');
    }
    const requestedId = dto.customer_id == null ? null : Number(dto.customer_id);
    // La factura de la mercancía se relaciona con el anticipo: el SAT pide el mismo receptor.
    if (order.advance_invoice_id && requestedId !== order.customer_id) {
      const name = order.customer?.fiscal_razon_social || order.customer?.company_name || order.customer?.name || 'el cliente del anticipo';
      throw new BadRequestException(
        `Esta venta trae un anticipo facturado a ${name}. El cliente no se puede cambiar.`,
      );
    }
    const customerId = await this.resolvePosCustomerUpdateId(tenantId, dto.customer_id);
    const customer = await this.customerRepo.findOne({
      where: { id: customerId, tenant_id: tenantId },
    });
    if (!customer) {
      throw new BadRequestException('Cliente no válido');
    }
    const walkIn = isWalkInCustomer(customer);
    order.customer_id = customer.id;
    order.customer = customer;
    order.walk_in_name = walkIn ? normalizeWalkInName(dto.walk_in_name) : null;
    order.walk_in_phone = walkIn ? normalizeWalkInPhone(dto.walk_in_phone) : null;
    order.walk_in_rfc = walkIn ? normalizeWalkInRfc(dto.walk_in_rfc) : null;
    order.updated_by = terminalUserId;
    await this.salesOrderRepo.save(order);
    return {
      message: 'Cliente actualizado',
      customer_id: customer.id,
      customer: mapPosCustomer(customer),
      walk_in_name: order.walk_in_name,
      walk_in_rfc: order.walk_in_rfc,
    };
  }

  async updateQuotationCustomer(
    tenantId: string,
    terminalUserId: string,
    quotationId: string,
    dto: UpdatePosCustomerDto,
  ) {
    const terminalUser = await this.requirePosTerminal(tenantId, terminalUserId);
    const quotation = await this.quotationRepo.findOne({
      where: { id: quotationId, tenant_id: tenantId },
      relations: ['warehouse', 'customer'],
    });
    if (!quotation) {
      throw new NotFoundException('Cotización no encontrada');
    }
    await this.assertQuotationBelongsToTerminalBranch(quotation, terminalUser);
    this.assertCanEditPosCustomer(terminalUser, quotation.pos_stage);
    if (quotation.general_status !== 'Creada') {
      throw new BadRequestException('La cotización ya no se puede modificar');
    }
    const vigente = await this.advanceCfdi.findVigenteAdvance(tenantId, 'quotations', quotation.id);
    if (vigente) {
      throw new BadRequestException('Ese anticipo ya fue cobrado');
    }
    if (dto.customer_id == null) {
      throw new BadRequestException('El anticipo necesita un cliente del catálogo');
    }
    const customer = await this.customerRepo.findOne({
      where: { id: Number(dto.customer_id), tenant_id: tenantId },
    });
    if (!customer) {
      throw new BadRequestException('Cliente no válido');
    }
    quotation.customer_id = customer.id;
    quotation.customer = customer;
    quotation.updated_by = terminalUserId;
    await this.quotationRepo.save(quotation);
    return {
      message: 'Cliente actualizado',
      customer_id: customer.id,
      customer: mapPosCustomer(customer),
    };
  }

  async listFolioQuotations(
    tenantId: string,
    terminalUserId: string,
    query: QueryPosFolioQuotationsDto,
  ) {
    const terminalUser = await this.requireVentasTerminal(tenantId, terminalUserId);
    const branchId = await this.resolveAccessibleBranchId(
      terminalUser,
      query.billing_branch_id,
    );
    return this.quotationService.findForPosBranch(tenantId, {
      billing_branch_id: branchId,
      fiscal_configuration_id: query.fiscal_configuration_id,
      search: query.search,
      has_advance: query.has_advance,
      page: query.page ?? 1,
      limit: query.limit ?? 200,
    });
  }

  async getSalesInProgress(
    tenantId: string,
    terminalUserId: string,
    billingBranchId?: string,
  ) {
    const terminalUser = await this.requireVentasTerminal(tenantId, terminalUserId);
    const branchId = await this.resolveAccessibleBranchId(terminalUser, billingBranchId);
    const orders = await this.salesOrderRepo
      .createQueryBuilder('so')
      .leftJoinAndSelect('so.seller_user', 'seller_user')
      .leftJoinAndSelect('so.terminal_user', 'terminal_user')
      .leftJoinAndSelect('so.customer', 'customer')
      .leftJoinAndSelect('so.global_discount', 'global_discount')
      .leftJoinAndSelect('so.line_items', 'line_items')
      .leftJoinAndSelect('line_items.product', 'product')
      .leftJoinAndSelect('line_items.product_uom', 'product_uom')
      .leftJoinAndSelect('product_uom.uom', 'uom')
      .leftJoinAndSelect('line_items.product_discount', 'product_discount')
      .leftJoin('so.warehouse', 'warehouse')
      .where('so.tenant_id = :tenantId', { tenantId })
      .andWhere('so.sales_order_type = :type', { type: 'POS' })
      .andWhere('so.pos_stage = :posStage', { posStage: SalesOrderPosStage.Ventas })
      .andWhere('so.payment_status = :paymentStatus', { paymentStatus: 'Pendiente' })
      .andWhere('so.general_status != :cancelled', { cancelled: 'Cancelada' })
      .andWhere('(so.billing_branch_id = :branchId OR warehouse.billing_branch_id = :branchId)', { branchId })
      .orderBy('so.updated_at', 'DESC')
      .addOrderBy('line_items.created_at', 'ASC')
      .getMany();
    const quotations = await this.listQuotationTicketsInVentas(tenantId, branchId);
    const collected = await this.listCollectedAdvanceQuotations(tenantId, branchId);
    const advanceByOrder = await this.advanceContextForOrders(tenantId, orders);
    return [
      ...orders.map((order) => {
        const advance = advanceByOrder.get(order.id);
        return {
          ...this.mapPosTicketForVentas(order),
          ...(advance
            ? {
                advance_collected: true,
                quotation_id: advance.quotationId,
                quotation_folio: advance.quotationFolio,
                amount_pending: advance.paid,
                advance_stamp_environment: advance.environment,
              }
            : {}),
        };
      }),
      ...quotations.map((quotation) => this.mapQuotationTicketForVentas(quotation)),
      ...collected.map((quotation) => ({
        ...this.mapQuotationTicketForVentas(quotation),
        advance_collected: true,
        quotation_id: quotation.id,
        quotation_folio: quotation.folio,
        advance_stamp_environment: quotation.advance_stamp_environment,
        amount_pending: Number(quotation.advance_requested_total ?? 0),
      })),
    ].sort((a, b) => new Date(b.updated_at ?? b.created_at ?? 0).getTime() -
      new Date(a.updated_at ?? a.created_at ?? 0).getTime());
  }

  private async advanceContextForOrders(
    tenantId: string,
    orders: SalesOrder[],
  ): Promise<Map<string, {
    quotationId: string;
    quotationFolio: string;
    paid: number;
    environment: 'demo' | 'production' | null;
  }>> {
    const linked = orders.filter((order) => order.converted_from_quotation_id);
    const result = new Map<string, {
      quotationId: string;
      quotationFolio: string;
      paid: number;
      environment: 'demo' | 'production' | null;
    }>();
    for (const order of linked) {
      const quotationId = order.converted_from_quotation_id;
      if (!quotationId) continue;
      const invoice = await this.advanceCfdi.findVigenteAdvance(
        tenantId,
        'quotations',
        quotationId,
      );
      if (!invoice?.uuid) continue;
      const summary = await this.advanceCfdi.summarize(tenantId, invoice);
      if (summary?.applied) continue;
      const quotation = await this.quotationRepo.findOne({
        where: { id: quotationId, tenant_id: tenantId },
        select: ['id', 'folio', 'advance_stamp_environment', 'advance_requested_total'],
      });
      result.set(order.id, {
        quotationId,
        quotationFolio: quotation?.folio || '',
        paid: Number(invoice.total || quotation?.advance_requested_total || 0),
        environment: quotation?.advance_stamp_environment ?? null,
      });
    }
    return result;
  }

  /** Anticipo ya cobrado y timbrado, todavía sin venta de productos. */
  private async listCollectedAdvanceQuotations(
    tenantId: string,
    branchId: string,
  ): Promise<Quotation[]> {
    try {
      return await this.quotationRepo
        .createQueryBuilder('q')
        .leftJoinAndSelect('q.seller_user', 'seller_user')
        .leftJoinAndSelect('q.terminal_user', 'terminal_user')
        .leftJoinAndSelect('q.customer', 'customer')
        .leftJoinAndSelect('q.global_discount', 'global_discount')
        .leftJoinAndSelect('q.line_items', 'line_items')
        .leftJoinAndSelect('line_items.product', 'product')
        .leftJoinAndSelect('line_items.product_uom', 'product_uom')
        .leftJoinAndSelect('product_uom.uom', 'uom')
        .leftJoinAndSelect('line_items.product_discount', 'product_discount')
        .leftJoin('q.warehouse', 'warehouse')
        .where('q.tenant_id = :tenantId', { tenantId })
        .andWhere('q.quotation_type = :type', { type: 'POS' })
        .andWhere('q.general_status = :status', { status: 'Creada' })
        .andWhere('(q.billing_branch_id = :branchId OR warehouse.billing_branch_id = :branchId)', {
          branchId,
        })
        .andWhere(`EXISTS (
          SELECT 1 FROM electronic_invoices inv
          WHERE inv.tenant_id = q.tenant_id
            AND inv.source_module = 'quotations'
            AND inv.source_id = q.id
            AND inv.invoice_role = 'advance'
            AND (inv.sat_status IS NULL OR inv.sat_status <> 'Cancelado')
            AND (
              inv.sat_status = 'Vigente'
              OR inv.stamp_status IN ('stamped', 'cancel_pending', 'cancel_error')
            )
        )`)
        .orderBy('q.updated_at', 'DESC')
        .addOrderBy('line_items.created_at', 'ASC')
        .getMany();
    }
    catch (error) {
      this.logger.error(
        'No se pudieron listar anticipos cobrados.',
        error instanceof Error ? error.stack : error,
      );
      return [];
    }
  }

  private async listQuotationTicketsInVentas(
    tenantId: string,
    branchId: string,
  ): Promise<Quotation[]> {
    try {
      return await this.quotationRepo
        .createQueryBuilder('q')
        .leftJoinAndSelect('q.seller_user', 'seller_user')
        .leftJoinAndSelect('q.terminal_user', 'terminal_user')
        .leftJoinAndSelect('q.customer', 'customer')
        .leftJoinAndSelect('q.global_discount', 'global_discount')
        .leftJoinAndSelect('q.line_items', 'line_items')
        .leftJoinAndSelect('line_items.product', 'product')
        .leftJoinAndSelect('line_items.product_uom', 'product_uom')
        .leftJoinAndSelect('product_uom.uom', 'uom')
        .leftJoinAndSelect('line_items.product_discount', 'product_discount')
        .leftJoin('q.warehouse', 'warehouse')
        .where('q.tenant_id = :tenantId', { tenantId })
        .andWhere('q.quotation_type = :type', { type: 'POS' })
        .andWhere('q.pos_stage = :posStage', { posStage: SalesOrderPosStage.Ventas })
        .andWhere('q.general_status = :status', { status: 'Creada' })
        .andWhere(`NOT EXISTS (
          SELECT 1 FROM electronic_invoices inv
          WHERE inv.tenant_id = q.tenant_id
            AND inv.source_module = 'quotations'
            AND inv.source_id = q.id
            AND inv.invoice_role = 'advance'
            AND (inv.sat_status IS NULL OR inv.sat_status <> 'Cancelado')
            AND (
              inv.sat_status = 'Vigente'
              OR inv.stamp_status IN ('stamped', 'cancel_pending', 'cancel_error')
            )
        )`)
        .andWhere('(q.billing_branch_id = :branchId OR warehouse.billing_branch_id = :branchId)', { branchId })
        .orderBy('q.updated_at', 'DESC')
        .addOrderBy('line_items.created_at', 'ASC')
        .getMany();
    }
    catch (error) {
      this.logger.error('No se pudieron listar cotizaciones en ventas. Corre la migración 1793300000000-add-quotation-pos-stage.', error instanceof Error ? error.stack : error);
      return [];
    }
  }

  async replaceSaleCart(
    tenantId: string,
    terminalUserId: string,
    salesOrderId: string,
    dto: ReplacePosSaleCartDto,
    actor?: JwtPermissionUser,
  ) {
    const terminalUser = await this.requireVentasTerminal(tenantId, terminalUserId);
    const order = await this.salesOrderRepo.findOne({
      where: { id: salesOrderId, tenant_id: tenantId },
      relations: ['warehouse', 'line_items'],
    });
    if (!order) {
      throw new NotFoundException('Orden de venta no encontrada');
    }
    await this.assertOrderBelongsToTerminalBranch(order, terminalUser);
    if (order.pos_stage !== SalesOrderPosStage.Ventas) {
      throw new BadRequestException(
        'La orden no está en ventas. Caja debe regresarla antes de editar productos.',
      );
    }
    assertPosPriceDiscountAllowed(actor, dto.line_items, order.line_items);

    const updated = await this.salesOrderService.replacePosCart(
      salesOrderId,
      dto,
      tenantId,
      terminalUserId,
    );
    return this.mapPosTicketForVentas(updated);
  }

  async sendSaleToCaja(
    tenantId: string,
    terminalUserId: string,
    salesOrderId: string,
  ) {
    const terminalUser = await this.requireVentasTerminal(tenantId, terminalUserId);
    const order = await this.salesOrderRepo.findOne({
      where: { id: salesOrderId, tenant_id: tenantId },
      relations: ['warehouse', 'seller_user', 'terminal_user', 'customer', 'line_items'],
    });
    if (!order) {
      throw new NotFoundException('Orden de venta no encontrada');
    }
    await this.assertOrderBelongsToTerminalBranch(order, terminalUser);

    if (order.sales_order_type !== 'POS') {
      throw new BadRequestException('Solo se pueden enviar a caja órdenes POS');
    }
    if (order.pos_stage !== SalesOrderPosStage.Ventas) {
      throw new BadRequestException('La orden no está en ventas');
    }
    if (order.payment_status !== 'Pendiente' || order.general_status === 'Cancelada') {
      throw new BadRequestException('La orden ya no se puede enviar a caja');
    }
    if (!order.line_items?.length) {
      throw new BadRequestException('La orden debe tener al menos un producto');
    }
    if (!order.seller_user_id) {
      throw new BadRequestException('Las ventas POS requieren vendedor');
    }

    const orderBranchId =
      order.billing_branch_id || order.warehouse?.billing_branch_id || undefined;
    const { shift, queued } = await this.resolvePosSaleContext(
      tenantId,
      terminalUserId,
      order.seller_user_id,
      undefined,
      orderBranchId,
    );

    order.pos_stage = SalesOrderPosStage.Caja;
    order.general_status = queued ? 'En cola' : 'Surtida';
    order.pos_daily_shift_id = queued ? null : (shift?.id ?? null);
    order.updated_by = terminalUserId;
    await this.salesOrderRepo.save(order);
    if (!queued) {
      this.notifyCajaArrived({
        tenantId,
        branchId: orderBranchId || terminalUser.billing_branch_id || null,
        id: order.id,
        kind: 'sale',
        folio: order.folio,
      });
    }

    return {
      message: queued
        ? 'Venta en cola hasta que caja abra el corte del día'
        : 'Venta enviada a caja',
      sales_order: this.mapPosTicketSummary(order),
    };
  }

  /**
   * Anticipo con productos sin cobrar: la venta se creó al guardar la cotización. Para
   * regresarlo a ventas se cancela esa venta (libera lo apartado por FIFO) y la cotización
   * vuelve a Creada. Si la venta ya tiene cobros, cancel() lo impide (eso es cancelación).
   */
  private async releaseConvertedAdvanceSale(quotation: Quotation, tenantId: string, userId: string) {
    if (quotation.general_status !== 'Convertida' || !quotation.converted_to_sales_order_id) {
      return;
    }
    await this.salesOrderService.cancel(quotation.converted_to_sales_order_id, tenantId, userId);
    // cancel() ya regresó la cotización a Creada en la base; se refleja aquí para no pisarlo al guardar.
    quotation.general_status = 'Creada';
    quotation.converted_to_sales_order_id = null;
  }

  async sendQuotationToCaja(
    tenantId: string,
    terminalUserId: string,
    quotationId: string,
    dto: SendQuotationToCajaDto = {},
    actor?: JwtPermissionUser,
  ) {
    const terminalUser = await this.requireVentasTerminal(tenantId, terminalUserId);
    const quotation = await this.quotationRepo.findOne({
      where: { id: quotationId, tenant_id: tenantId },
      relations: ['warehouse', 'seller_user', 'customer', 'line_items'],
    });
    if (!quotation) {
      throw new NotFoundException('Cotización no encontrada');
    }
    await this.assertQuotationBelongsToTerminalBranch(quotation, terminalUser);
    const vigente = await this.advanceCfdi.findVigenteAdvance(tenantId, 'quotations', quotation.id);
    const blocked = getQuotationSendToCajaBlockedReason({
      generalStatus: quotation.general_status,
      posStage: quotation.pos_stage,
      hasVigenteAdvance: Boolean(vigente),
    });
    if (blocked) {
      throw new BadRequestException(blocked);
    }
    if (dto.line_items?.length) {
      assertPosPriceDiscountAllowed(actor, dto.line_items, quotation.line_items);
      const deliveryDate = this.toIsoDate(quotation.expected_delivery_date);
      await this.quotationService.replace(quotation.id, {
        fiscal_configuration_id: quotation.fiscal_configuration_id,
        warehouse_id: dto.warehouse_id ?? quotation.warehouse_id ?? undefined,
        customer_id: dto.customer_id ?? quotation.customer_id,
        expected_delivery_date: deliveryDate,
        quotation_type: 'POS',
        seller_user_id: quotation.seller_user_id ?? undefined,
        notes: dto.notes ?? quotation.notes ?? undefined,
        global_discount_id: dto.global_discount_id,
        line_items: dto.line_items,
      }, tenantId, terminalUserId);
    }
    if (dto.walk_in_name !== undefined) {
      await this.quotationRepo.update(
        { id: quotation.id, tenant_id: tenantId },
        { walk_in_name: dto.walk_in_name.trim() || null },
      );
    }
    const advanceAmount = dto.advance_amount ?? Number(quotation.advance_requested_total ?? 0);
    if (advanceAmount > 0) {
      await this.quotationService.requestAdvanceFromPos(quotation.id, tenantId, advanceAmount, {
        usoCfdi: dto.advance_uso_cfdi ?? quotation.advance_uso_cfdi ?? undefined,
        metodoPago: dto.advance_metodo_pago ?? quotation.advance_metodo_pago ?? undefined,
        stampEnvironment:
          dto.advance_stamp_environment ?? quotation.advance_stamp_environment ?? undefined,
      });
    }
    else {
      throw new BadRequestException('El anticipo debe ser mayor a 0 para enviarlo otra vez a caja');
    }
    if (quotation.advance_case === 'products') {
      // Igual que al guardar: la venta se abre con los productos y aparta existencia.
      await this.quotationService.convert(
        quotation.id,
        { send_to_pos_caja: true, hold_available: true },
        tenantId,
        terminalUserId,
      );
    }
    const updated = await this.quotationRepo.findOne({
      where: { id: quotation.id, tenant_id: tenantId },
      relations: ['customer', 'seller_user'],
    });
    return {
      message: 'Anticipo enviado a caja',
      quotation: this.mapQuotationTicketSummary(updated ?? quotation),
    };
  }

  private async assertOrderBelongsToTerminalBranch(order: SalesOrder, terminalUser: User) {
    const orderBranch =
      order.billing_branch_id || order.warehouse?.billing_branch_id || null;
    if (!orderBranch) {
      return;
    }
    const canAccess = await this.userCanAccessBranch(terminalUser, orderBranch);
    if (!canAccess) {
      throw new BadRequestException(
        'La orden no pertenece a una sucursal asignada a esta terminal',
      );
    }
  }

  private async assertQuotationBelongsToTerminalBranch(quotation: Quotation, terminalUser: User) {
    const quotationBranch = quotation.billing_branch_id || quotation.warehouse?.billing_branch_id || null;
    if (!quotationBranch) {
      return;
    }
    const canAccess = await this.userCanAccessBranch(terminalUser, quotationBranch);
    if (!canAccess) {
      throw new BadRequestException('La cotización no pertenece a una sucursal asignada a esta terminal');
    }
  }

  private toIsoDate(value: Date | string | null | undefined): string {
    if (value instanceof Date && !Number.isNaN(value.getTime())) {
      return value.toISOString().slice(0, 10);
    }
    const raw = String(value ?? '').slice(0, 10);
    return raw || new Date().toISOString().slice(0, 10);
  }

  private mapPosTicketSummary(order: SalesOrder) {
    return {
      kind: 'sale' as const,
      id: order.id,
      folio: order.folio,
      total: Number(order.total),
      subtotal: Number(order.subtotal),
      created_at: order.created_at,
      updated_at: order.updated_at,
      general_status: order.general_status,
      payment_status: order.payment_status,
      pos_stage: order.pos_stage,
      notes: order.notes,
      walk_in_name: order.walk_in_name,
      walk_in_rfc: order.walk_in_rfc,
      for_shipping: !!order.for_shipping,
      fiscal_configuration_id: order.fiscal_configuration_id,
      customer: order.customer
        ? {
            id: order.customer.id,
            name: order.customer.name,
            lastname: order.customer.lastname,
            company_name: order.customer.company_name,
            fiscal_razon_social: order.customer.fiscal_razon_social,
            display_name: formatCustomerDisplayName(order.customer),
            is_walk_in: isWalkInCustomer(order.customer),
          }
        : null,
      seller_user: order.seller_user
        ? {
            id: order.seller_user.id,
            first_name: order.seller_user.first_name,
            last_name: order.seller_user.last_name,
            pos_user_code: order.seller_user.pos_user_code,
          }
        : null,
    };
  }

  private mapQuotationTicketSummary(quotation: Quotation) {
    return {
      kind: 'advance',
      id: quotation.id,
      folio: quotation.folio,
      total: Number(quotation.total),
      subtotal: Number(quotation.subtotal),
      amount_pending: Number(quotation.advance_requested_total ?? 0),
      walk_in_name: quotation.walk_in_name ?? null,
      advance_uso_cfdi: quotation.advance_uso_cfdi ?? 'G03',
      advance_metodo_pago: quotation.advance_metodo_pago ?? 'PUE',
      created_at: quotation.created_at,
      updated_at: quotation.updated_at,
      general_status: quotation.general_status,
      pos_stage: quotation.pos_stage,
      notes: quotation.notes,
      fiscal_configuration_id: quotation.fiscal_configuration_id,
      customer: quotation.customer
        ? {
          id: quotation.customer.id,
          name: quotation.customer.name,
          lastname: quotation.customer.lastname,
          company_name: quotation.customer.company_name,
          fiscal_razon_social: quotation.customer.fiscal_razon_social,
          display_name: formatCustomerDisplayName(quotation.customer),
          is_walk_in: isWalkInCustomer(quotation.customer),
        }
        : null,
      seller_user: quotation.seller_user
        ? {
          id: quotation.seller_user.id,
          first_name: quotation.seller_user.first_name,
          last_name: quotation.seller_user.last_name,
          pos_user_code: quotation.seller_user.pos_user_code,
        }
        : null,
    };
  }

  private mapQuotationTicketForVentas(quotation: Quotation) {
    return {
      ...this.mapQuotationTicketSummary(quotation),
      customer_id: quotation.customer_id,
      global_discount_id: quotation.global_discount_id,
      global_discount: quotation.global_discount
        ? {
          id: quotation.global_discount.id,
          name: quotation.global_discount.name,
          discount_type: quotation.global_discount.discount_type,
          value: Number(quotation.global_discount.value),
          is_active: quotation.global_discount.is_active,
        }
        : null,
      line_items: (quotation.line_items ?? []).map((line) => ({
        id: line.id,
        product_id: line.product_id,
        product_name: line.product?.name ?? '',
        product_sku: line.product?.sku ?? '',
        product_uom_id: line.product_uom_id,
        uom_id: line.base_uom_id ?? line.product_uom_id,
        uom_name: line.product_uom?.uom?.name ?? line.base_uom?.name ?? '',
        quantity: Number(line.quantity),
        measure: line.measure != null ? Number(line.measure) : null,
        freight_list_id: line.freight_list_id ?? null,
        unit_price: Number(line.unit_price),
        iva_percentage: Number(line.iva_percentage ?? 0),
        ieps_percentage: Number(line.ieps_percentage ?? 0),
        discount_percentage: Number(line.discount_percentage ?? 0),
        product_discount_id: line.product_discount_id,
        selected_discount: line.product_discount
          ? {
            id: line.product_discount.id,
            name: line.product_discount.name,
            discount_type: line.product_discount.discount_type,
            value: Number(line.product_discount.value),
            product_uom_id: line.product_discount.product_uom_id ?? null,
          }
          : null,
      })),
    };
  }

  private mapPosTicketForVentas(order: SalesOrder) {
    return {
      ...this.mapPosTicketSummary(order),
      customer_id: order.customer_id,
      global_discount_id: order.global_discount_id,
      global_discount: order.global_discount
        ? {
            id: order.global_discount.id,
            name: order.global_discount.name,
            discount_type: order.global_discount.discount_type,
            value: Number(order.global_discount.value),
            is_active: order.global_discount.is_active,
          }
        : null,
      line_items: (order.line_items ?? []).map((line) => ({
        id: line.id,
        product_id: line.product_id,
        product_name: line.product?.name ?? '',
        product_sku: line.product?.sku ?? '',
        product_uom_id: line.product_uom_id,
        uom_id: line.base_uom_id ?? line.product_uom?.uom_catalog_id ?? line.product_uom_id,
        uom_name: line.product_uom?.uom?.name ?? line.base_uom?.name ?? '',
        quantity: Number(line.quantity),
        measure: line.measure != null ? Number(line.measure) : null,
        freight_list_id: line.freight_list_id ?? null,
        unit_price: Number(line.unit_price),
        iva_percentage: Number(line.iva_percentage ?? 0),
        ieps_percentage: Number(line.ieps_percentage ?? 0),
        discount_percentage: Number(line.discount_percentage ?? 0),
        product_discount_id: line.product_discount_id,
        selected_discount: line.product_discount
          ? {
              id: line.product_discount.id,
              name: line.product_discount.name,
              discount_type: line.product_discount.discount_type,
              value: Number(line.product_discount.value),
              product_uom_id: line.product_discount.product_uom_id ?? null,
            }
          : null,
      })),
    };
  }

  private personName(user: {
    first_name?: string | null;
    last_name?: string | null;
    email?: string | null;
  }): string {
    const name = `${user.first_name ?? ''} ${user.last_name ?? ''}`.trim();
    return name || user.email || 'Ventas';
  }

  private async resolveRecallActorName(
    tenantId: string,
    terminal: User,
    sellerUserId?: string,
  ): Promise<string> {
    const sellerId = sellerUserId?.trim();
    if (sellerId) {
      const seller = await this.userRepo.findOne({
        where: { id: sellerId, tenant_id: tenantId },
        select: { id: true, first_name: true, last_name: true, email: true },
      });
      if (seller) {
        return this.personName(seller);
      }
    }
    return this.personName(terminal);
  }

  private cajaHasItOpen(openedAt: Date | string | null | undefined): boolean {
    if (!openedAt) return false;
    const time = new Date(openedAt).getTime();
    return Number.isFinite(time) && Date.now() - time <= 20_000;
  }

  private async markCajaPresence(
    row: SalesOrder | Quotation,
    terminalUserId: string,
    isSale: boolean,
  ) {
    const inCaja = isPosStageInCaja(row.pos_stage);
    if (!inCaja) {
      const collected = isSale
        ? await this.collectionRepo.findOne({ where: { sales_order_id: row.id } })
        : null;
      const kind: PosCajaRecallKind = isSale ? 'sale' : 'advance';
      return {
        in_caja: false,
        reason: collected ? 'collected' : 'recalled',
        recalled_by_name: collected
          ? null
          : this.cajaRecallHub.find(row.tenant_id, kind, row.id)?.recalledByName ?? null,
        message: collected
          ? 'Esta venta ya se cobró'
          : this.cajaRecallHub.messageFor(row.tenant_id, kind, row.id, row.folio),
      };
    }
    row.pos_caja_opened_at = new Date();
    row.pos_caja_opened_by = terminalUserId;
    if (isSale) {
      await this.salesOrderRepo.save(row as SalesOrder);
    } else {
      await this.quotationRepo.save(row as Quotation);
    }
    return { in_caja: true, reason: null, message: null };
  }

  private assertCanEditPosCustomer(user: User, posStage: SalesOrderPosStage | null) {
    if (isPosStageInCaja(posStage)) {
      if (!canPosCollect(user.pos_user_type)) {
        throw new ForbiddenException('Esta operación solo está disponible en terminales de caja');
      }
      return;
    }
    if (posStage === SalesOrderPosStage.Ventas) {
      if (!canPosSell(user.pos_user_type)) {
        throw new ForbiddenException('Esta operación solo está disponible en terminales de ventas');
      }
      return;
    }
    throw new BadRequestException('La orden no está en punto de venta');
  }

  private async resolvePosCustomerUpdateId(
    tenantId: string,
    customerId?: number | null,
  ): Promise<number> {
    if (customerId != null && !Number.isNaN(Number(customerId)) && Number(customerId) > 0) {
      return Number(customerId);
    }
    return this.resolveWalkInCustomerId(tenantId);
  }

  private async findActiveCajaOperatorByCode(tenantId: string, code: number): Promise<User> {
    const cashier = await this.userRepo.findOne({
      where: { tenant_id: tenantId, pos_user_code: code },
      relations: ['status'],
    });
    if (!cashier) {
      throw new NotFoundException('Código de caja no válido');
    }
    this.assertCanCoverCaja(cashier);
    return cashier;
  }

  private assertCanCoverCaja(user: User): void {
    if (user.status?.code && !isActiveUserStatus(user.status.code)) {
      throw new ForbiddenException('Ese usuario no está activo');
    }
    if (!canCoverPosCaja(user)) {
      throw new ForbiddenException(
        'Ese código no puede cobrar. Necesita permiso de ventas o de caja.',
      );
    }
  }

  private async resolveCajaOperator(
    tenantId: string,
    terminalUser: User,
    operatorUserId?: string | null,
  ): Promise<User> {
    const requested = operatorUserId?.trim();
    if (!requested || requested === terminalUser.id) {
      return terminalUser;
    }
    const operator = await this.userRepo.findOne({
      where: { id: requested, tenant_id: tenantId },
      relations: ['status'],
    });
    if (!operator) {
      throw new BadRequestException('La persona de caja no es válida');
    }
    this.assertCanCoverCaja(operator);
    return operator;
  }

  private async requireCobranzaTerminal(tenantId: string, userId: string) {
    const user = await this.requirePosTerminal(tenantId, userId);

    if (!canPosCollect(user.pos_user_type)) {
      throw new ForbiddenException(
        'Esta operación solo está disponible en terminales de caja',
      );
    }

    return user;
  }

  private async requireVentasTerminal(tenantId: string, userId: string) {
    const user = await this.requirePosTerminal(tenantId, userId);

    if (!canPosSell(user.pos_user_type)) {
      throw new ForbiddenException(
        'Esta operación solo está disponible en terminales de ventas',
      );
    }

    return user;
  }

  private async requirePosTerminal(tenantId: string, userId: string) {
    const user = await this.userRepo.findOne({
      where: { id: userId, tenant_id: tenantId },
      relations: ['billing_branch', 'billing_branch.fiscal_configuration'],
    });

    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }

    if (!user.is_pos_user) {
      throw new ForbiddenException('Solo usuarios de tipo POS pueden operar la terminal');
    }

    if (!user.billing_branch_id) {
      throw new BadRequestException(
        'El usuario POS debe tener una sucursal asignada',
      );
    }

    if (!user.pos_user_type) {
      throw new BadRequestException(
        'El usuario POS debe tener un tipo asignado (VENTAS, COBRANZA o AMBOS)',
      );
    }

    return user;
  }

  private async requireOpenDailyShift(
    tenantId: string,
    terminalUserId: string,
    dailyShiftId: string,
  ) {
    const terminalUser = await this.requireCobranzaTerminal(tenantId, terminalUserId);

    const shift = await this.dailyShiftRepo.findOne({
      where: {
        id: dailyShiftId,
        tenant_id: tenantId,
        status: PosDailyShiftStatus.OPEN,
      },
    });

    if (!shift) {
      throw new NotFoundException('Corte global abierto no encontrado');
    }

    const canAccess = await this.userCanAccessBranch(
      terminalUser,
      shift.billing_branch_id,
    );
    if (!canAccess) {
      throw new BadRequestException(
        'Este corte no pertenece a una sucursal asignada a tu usuario',
      );
    }

    return shift;
  }

  private async resolveAccessibleBranchId(
    user: User,
    requestedBranchId?: string,
  ) {
    const requested = requestedBranchId?.trim();
    if (!requested) {
      return user.billing_branch_id!;
    }

    const canAccess = await this.userCanAccessBranch(user, requested);
    if (!canAccess) {
      throw new BadRequestException(
        'La sucursal no está asignada a este usuario',
      );
    }

    return requested;
  }

  private async userCanAccessBranch(user: User, billingBranchId: string) {
    if (user.billing_branch_id === billingBranchId) {
      return true;
    }

    const rows = await this.branchAssignmentRepo.find({
      where: { tenant_id: user.tenant_id, user_id: user.id },
    });

    if (!rows.length) {
      return user.billing_branch_id == null;
    }

    return rows.some((row) => row.billing_branch_id === billingBranchId);
  }

  private async getShiftRemovedTotals(dailyShiftId: string) {
    const result = await this.partialShiftRepo
      .createQueryBuilder('partial')
      .select('COALESCE(SUM(partial.removed_total_mxn), 0)', 'mxn')
      .addSelect('COALESCE(SUM(partial.removed_total_usd), 0)', 'usd')
      .where('partial.daily_shift_id = :dailyShiftId', { dailyShiftId })
      .getRawOne<{ mxn: string; usd: string }>();

    return {
      mxn: Number(result?.mxn ?? 0),
      usd: Number(result?.usd ?? 0),
    };
  }

  /** Terminal de caja, quién cobra y sucursal, ya validados. */
  async cajaContext(tenantId: string, userId: string, branchId?: string, operatorId?: string) {
    const terminal = await this.requireCobranzaTerminal(tenantId, userId);
    return {
      collector: await this.resolveCajaOperator(tenantId, terminal, operatorId),
      branchId: await this.resolveAccessibleBranchId(terminal, branchId),
    };
  }

  openShiftOfBranch(tenantId: string, branchId: string) {
    return this.getBranchOpenDailyShift(tenantId, branchId);
  }

  async registerAbono(
    tenantId: string,
    cobranzaUserId: string,
    salesOrderId: string,
    dto: RegisterPosAbonoDto,
  ) {
    const cobranzaUser = await this.requireCobranzaTerminal(tenantId, cobranzaUserId);
    const collector = await this.resolveCajaOperator(
      tenantId,
      cobranzaUser,
      dto.collected_by_user_id,
    );
    const branchId = await this.resolveAccessibleBranchId(cobranzaUser, dto.billing_branch_id);
    const shift = await this.getBranchOpenDailyShift(tenantId, branchId);
    if (!shift) {
      throw new BadRequestException('No hay corte abierto. El abono no se registró.');
    }

    const order = await this.salesOrderRepo.findOne({
      where: { id: salesOrderId, tenant_id: tenantId },
      relations: ['warehouse'],
    });
    if (!order) {
      throw new NotFoundException('Orden de venta no encontrada');
    }

    const orderBranchId = order.billing_branch_id || order.warehouse?.billing_branch_id;
    if (orderBranchId !== branchId) {
      throw new BadRequestException('La orden no pertenece a la sucursal de esta caja');
    }

    const fiscalId = cobranzaUser.billing_branch?.fiscal_configuration_id;
    if (fiscalId && order.fiscal_configuration_id !== fiscalId) {
      throw new BadRequestException('La orden no pertenece a la razón social de esta caja');
    }

    if (order.currency && order.currency !== 'MXN') {
      throw new BadRequestException('El abono de caja solo aplica a órdenes en pesos');
    }

    const amount = Math.round(Number(dto.amount) * 100) / 100;
    const result = await this.salesOrderService.createPayment(
      salesOrderId,
      {
        amount,
        payment_date: dto.payment_date,
        payment_method: dto.payment_method,
        currency: 'MXN',
        reference_number: dto.reference_number,
      },
      tenantId,
      collector.id,
      'pos_cobranza',
    );

    const paymentId = result.payment?.id;
    if (!paymentId) {
      throw new BadRequestException('No se pudo registrar el pago de la orden');
    }

    const abono = this.abonoRepo.create({
      id: uuidv4(),
      tenant_id: tenantId,
      sales_order_id: order.id,
      pos_daily_shift_id: shift.id,
      sales_order_payment_id: paymentId,
      payment_method: dto.payment_method,
      amount_mxn: amount,
      amount_cash_mxn: dto.payment_method === PosSalePaymentMethod.CASH ? amount : 0,
      amount_transfer_mxn: dto.payment_method === PosSalePaymentMethod.TRANSFER ? amount : 0,
      amount_card_mxn: dto.payment_method === PosSalePaymentMethod.CARD ? amount : 0,
      amount_check_mxn: dto.payment_method === PosSalePaymentMethod.CHECK ? amount : 0,
      reference_number: dto.reference_number?.trim() || null,
      created_by: collector.id,
    });
    await this.abonoRepo.save(abono);

    return {
      folio: order.folio,
      abono_id: abono.id,
      payment_id: paymentId,
      amount,
      payment_status: result.summary.payment_status,
      amount_pending: result.summary.amount_pending,
    };
  }

  private async getShiftCashTotals(dailyShiftId: string) {
    const result = await this.collectionRepo
      .createQueryBuilder('collection')
      .select(`COALESCE(SUM(CASE
          WHEN collection.received_cash_mxn = 0 AND collection.change_cash_mxn = 0
          THEN collection.amount_cash_mxn
          ELSE collection.received_cash_mxn - collection.change_cash_mxn
        END), 0)`, 'cash_mxn')
            .addSelect(`COALESCE(SUM(CASE
          WHEN collection.received_cash_usd = 0 AND collection.change_cash_usd = 0
          THEN collection.amount_cash_usd
          ELSE collection.received_cash_usd - collection.change_cash_usd
        END), 0)`, 'cash_usd')
      .addSelect('COALESCE(SUM(collection.amount_transfer_mxn), 0)', 'transfer_mxn')
      .addSelect('COALESCE(SUM(collection.amount_card_mxn), 0)', 'card_mxn')
      .addSelect('COALESCE(SUM(collection.amount_check_mxn), 0)', 'check_mxn')
      .addSelect('COALESCE(SUM(collection.amount_check_usd), 0)', 'check_usd')
      .addSelect('COALESCE(SUM(collection.amount_credit_mxn), 0)', 'credit_mxn')
      .where('collection.pos_daily_shift_id = :dailyShiftId', { dailyShiftId })
      .getRawOne();
    const advances = await this.advanceShiftPayments.sumActiveByShift(dailyShiftId);
    const abonos = await this.abonoRepo
      .createQueryBuilder('abono')
      .select(
        `COALESCE(SUM(CASE WHEN abono.received_currency = 'USD' THEN 0 ELSE abono.amount_cash_mxn END), 0)`,
        'cash_mxn',
      )
      .addSelect(
        `COALESCE(SUM(CASE WHEN abono.received_currency = 'USD' AND abono.payment_method = 'cash'
           THEN abono.received_amount ELSE 0 END), 0)`,
        'cash_usd',
      )
      .addSelect('COALESCE(SUM(abono.amount_mxn), 0)', 'total_mxn')
      .addSelect('COALESCE(SUM(abono.amount_transfer_mxn), 0)', 'transfer_mxn')
      .addSelect('COALESCE(SUM(abono.amount_card_mxn), 0)', 'card_mxn')
      .addSelect('COALESCE(SUM(abono.amount_check_mxn), 0)', 'check_mxn')
      .where('abono.pos_daily_shift_id = :dailyShiftId', { dailyShiftId })
      .getRawOne<{
        cash_mxn: string;
        cash_usd: string;
        total_mxn: string;
        transfer_mxn: string;
        card_mxn: string;
        check_mxn: string;
      }>();
    // Los abonos a crédito se guardan aparte: no suman al efectivo ni a los totales del corte.
    return {
      cash_mxn: Number(result?.cash_mxn ?? 0) + advances.cash_mxn,
      cash_usd: Number(result?.cash_usd ?? 0),
      transfer_mxn: Number(result?.transfer_mxn ?? 0) + advances.transfer_mxn,
      card_mxn: Number(result?.card_mxn ?? 0) + advances.card_mxn,
      check_mxn: Number(result?.check_mxn ?? 0) + advances.check_mxn,
      check_usd: Number(result?.check_usd ?? 0),
      credit_mxn: Number(result?.credit_mxn ?? 0),
      abonos_cash_mxn: roundPosMoney(Number(abonos?.cash_mxn ?? 0)),
      abonos_cash_usd: roundPosMoney(Number(abonos?.cash_usd ?? 0)),
      abonos_total_mxn: roundPosMoney(Number(abonos?.total_mxn ?? 0)),
      abonos_other_mxn: roundPosMoney(
        Number(abonos?.transfer_mxn ?? 0) + Number(abonos?.card_mxn ?? 0) + Number(abonos?.check_mxn ?? 0),
      ),
    };
  }

  private async getShiftSalesStats(dailyShiftId: string) {
    const result = await this.salesOrderRepo
      .createQueryBuilder('so')
      .select('COALESCE(SUM(so.total), 0)', 'total')
      .addSelect('COUNT(so.id)', 'count')
      .where('so.pos_daily_shift_id = :dailyShiftId', { dailyShiftId })
      .andWhere('so.sales_order_type = :type', { type: 'POS' })
      .andWhere('so.general_status != :cancelled', { cancelled: 'Cancelada' })
      .getRawOne<{ total: string; count: string }>();

    return {
      total: Number(result?.total ?? 0),
      count: Number(result?.count ?? 0),
    };
  }

  private async getShiftSellerUserIds(dailyShiftId: string) {
    const rows = await this.salesOrderRepo
      .createQueryBuilder('so')
      .select('DISTINCT so.seller_user_id', 'seller_user_id')
      .where('so.pos_daily_shift_id = :dailyShiftId', { dailyShiftId })
      .andWhere('so.seller_user_id IS NOT NULL')
      .getRawMany<{ seller_user_id: string }>();

    return rows.map((row) => row.seller_user_id);
  }

  private computeDenominations(
    denominations: CreatePartialShiftDto['denominations'],
  ) {
    let removedTotalMxn = 0;
    let removedTotalUsd = 0;
    const denominationRows: Array<{
      currency: 'MXN' | 'USD';
      denomination: number;
      bill_count: number;
      amount: number;
    }> = [];

    for (const item of denominations) {
      const amount = roundPosMoney(Number(item.denomination) * item.bill_count);
      denominationRows.push({
        currency: item.currency,
        denomination: Number(item.denomination),
        bill_count: item.bill_count,
        amount,
      });

      if (item.currency === 'MXN') {
        removedTotalMxn += amount;
      } else {
        removedTotalUsd += amount;
      }
    }

    return {
      removedTotalMxn: roundPosMoney(removedTotalMxn),
      removedTotalUsd: roundPosMoney(removedTotalUsd),
      denominationRows,
    };
  }

  private mapSeller(user: User) {
    return {
      id: user.id,
      first_name: user.first_name,
      last_name: user.last_name,
      email: user.email,
      pos_user_code: user.pos_user_code,
    };
  }

  private mapTerminalUser(user: User) {
    return {
      id: user.id,
      first_name: user.first_name,
      last_name: user.last_name,
      email: user.email,
      billing_branch_id: user.billing_branch_id,
      pos_user_type: user.pos_user_type,
      billing_branch: user.billing_branch
        ? {
            id: user.billing_branch.id,
            code: user.billing_branch.code,
            fiscal_configuration: user.billing_branch.fiscal_configuration
              ? {
                  id: user.billing_branch.fiscal_configuration.id,
                  razon_social: user.billing_branch.fiscal_configuration.razon_social,
                  rfc: user.billing_branch.fiscal_configuration.rfc,
                }
              : null,
          }
        : null,
    };
  }

  private mapDailyShiftSummary(shift: PosDailyShift) {
    return {
      id: shift.id,
      shift_date: toDateOnlyString(shift.shift_date),
      status: shift.status,
      opening_cash_mxn: Number(shift.opening_cash_mxn),
      opening_cash_usd: Number(shift.opening_cash_usd),
    };
  }

  private async mapDailyShiftDetail(shift: PosDailyShift) {
    const salesStats = await this.getShiftSalesStats(shift.id);
    const sellerIds = await this.getShiftSellerUserIds(shift.id);
    const partialShifts = (shift.partial_shifts ?? []).map((partial) =>
      this.mapPartialShift(partial),
    );

    const removedMxn = partialShifts.reduce(
      (sum, partial) => sum + partial.removed_total_mxn,
      0,
    );
    const removedUsd = partialShifts.reduce(
      (sum, partial) => sum + partial.removed_total_usd,
      0,
    );

    const cashTotals = await this.getShiftCashTotals(shift.id);
    const ledger = await this.ledger.build(
      {
        id: shift.id,
        opening_cash_mxn: Number(shift.opening_cash_mxn),
        opening_cash_usd: Number(shift.opening_cash_usd),
        created_at: shift.created_at,
        closed_at: shift.closed_at,
        closing_cash_mxn: shift.closing_cash_mxn == null ? null : Number(shift.closing_cash_mxn),
        closing_cash_usd: shift.closing_cash_usd == null ? null : Number(shift.closing_cash_usd),
      },
      partialShifts.map((partial) => ({
        partial_number: partial.partial_number,
        created_at: partial.created_at,
        removed_total_mxn: partial.removed_total_mxn,
        removed_total_usd: partial.removed_total_usd,
        notes: partial.notes,
        performed_by_name: [partial.performed_by_user?.first_name, partial.performed_by_user?.last_name].filter(Boolean).join(' ') || null,
      })),
    );
    const outflowMxn = ledger.outflow_total_mxn;
    const outflowUsd = ledger.outflow_total_usd;
    const expectedMxn = expectedCashInDrawer({
      opening: Number(shift.opening_cash_mxn),
      collectedCash: cashTotals.cash_mxn,
      removed: removedMxn + outflowMxn,
    });
    const expectedUsd = expectedCashInDrawer({
      opening: Number(shift.opening_cash_usd),
      collectedCash: cashTotals.cash_usd,
      removed: removedUsd + outflowUsd,
    });
    // Tipo de cambio del día del corte: para mostrar todo en pesos (USD × tipo de cambio).
    const dayRate = await this.exchangeRateService.getDailyRate(
      shift.tenant_id,
      toDateOnlyString(shift.shift_date) ?? undefined,
    );
    const usdRate = Number(dayRate?.exchange_rate ?? 0) > 0 ? Number(dayRate!.exchange_rate) : null;
    const toMxn = (mxn: number, usd: number) => roundPosMoney(mxn + usd * (usdRate ?? 0));
    // Saldo de caja SIN el fondo inicial: cobrado − parciales − salidas.
    const balanceMxn = roundPosMoney(cashTotals.cash_mxn - removedMxn - outflowMxn);
    const balanceUsd = roundPosMoney(cashTotals.cash_usd - removedUsd - outflowUsd);
    const closingMxn =
      shift.closing_cash_mxn == null ? null : Number(shift.closing_cash_mxn);
    const closingUsd =
      shift.closing_cash_usd == null ? null : Number(shift.closing_cash_usd);

    return {
      id: shift.id,
      shift_date: toDateOnlyString(shift.shift_date),
      status: shift.status,
      is_previous_day:
        shift.status === PosDailyShiftStatus.OPEN &&
        isPreviousDayOpenShift(shift.shift_date),
      opening_cash_mxn: Number(shift.opening_cash_mxn),
      opening_cash_usd: Number(shift.opening_cash_usd),
      closed_at: shift.closed_at,
      notes: shift.notes,
      created_at: shift.created_at,
      updated_at: shift.updated_at,
      terminal_user: shift.terminal_user
        ? this.mapTerminalUser(shift.terminal_user)
        : null,
      billing_branch_id: shift.billing_branch_id,
      billing_branch: shift.billing_branch
        ? {
            id: shift.billing_branch.id,
            code: shift.billing_branch.code,
            display_name: [shift.billing_branch.code, shift.billing_branch.city]
              .filter(Boolean)
              .join(' — '),
            fiscal_configuration: shift.billing_branch.fiscal_configuration
              ? {
                  id: shift.billing_branch.fiscal_configuration.id,
                  razon_social: shift.billing_branch.fiscal_configuration.razon_social,
                  rfc: shift.billing_branch.fiscal_configuration.rfc,
                }
              : null,
          }
        : null,
      sales_summary: {
        total_mxn: salesStats.total,
        sales_count: salesStats.count,
        seller_user_ids: sellerIds,
        sellers_count: sellerIds.length,
      },
      partial_shifts: partialShifts,
      totals: {
        partial_shifts_count: partialShifts.length,
        removed_total_mxn: removedMxn,
        removed_total_usd: removedUsd,
        sales_total_mxn: salesStats.total,
      },
      cash_drawer: {
        opening_cash_mxn: Number(shift.opening_cash_mxn),
        opening_cash_usd: Number(shift.opening_cash_usd),
        collected_cash_mxn: cashTotals.cash_mxn,
        collected_cash_usd: cashTotals.cash_usd,
        collected_transfer_mxn: cashTotals.transfer_mxn,
        collected_card_mxn: cashTotals.card_mxn,
        collected_check_mxn: cashTotals.check_mxn,
        collected_check_usd: cashTotals.check_usd,
        collected_credit_mxn: cashTotals.credit_mxn,
        removed_total_mxn: removedMxn,
        removed_total_usd: removedUsd,
        expected_cash_mxn:
          shift.expected_cash_mxn == null
            ? expectedMxn
            : Number(shift.expected_cash_mxn),
        expected_cash_usd:
          shift.expected_cash_usd == null
            ? expectedUsd
            : Number(shift.expected_cash_usd),
        closing_cash_mxn: closingMxn,
        closing_cash_usd: closingUsd,
        cash_difference_mxn:
          shift.cash_difference_mxn == null
            ? null
            : Number(shift.cash_difference_mxn),
        cash_difference_usd:
          shift.cash_difference_usd == null
            ? null
            : Number(shift.cash_difference_usd),
        closing_denominations: shift.closing_denominations ?? null,
        outflow_total_mxn: outflowMxn,
        outflow_total_usd: outflowUsd,
      },
      usd_exchange_rate: usdRate,
      /** Fondo de caja: aparte, no cuenta para el saldo. */
      opening_fund: {
        mxn: Number(shift.opening_cash_mxn),
        usd: Number(shift.opening_cash_usd),
        total_in_mxn: toMxn(Number(shift.opening_cash_mxn), Number(shift.opening_cash_usd)),
      },
      /** Saldo de caja sin el fondo: cobrado en efectivo − parciales − salidas de dinero. */
      cash_balance: {
        collected_mxn: roundPosMoney(cashTotals.cash_mxn),
        collected_usd: roundPosMoney(cashTotals.cash_usd),
        collected_in_mxn: toMxn(cashTotals.cash_mxn, cashTotals.cash_usd),
        removed_mxn: roundPosMoney(removedMxn),
        removed_usd: roundPosMoney(removedUsd),
        removed_in_mxn: toMxn(removedMxn, removedUsd),
        outflow_mxn: outflowMxn,
        outflow_usd: outflowUsd,
        outflow_in_mxn: toMxn(outflowMxn, outflowUsd),
        mxn: balanceMxn,
        usd: balanceUsd,
        total_in_mxn: toMxn(balanceMxn, balanceUsd),
      },
      /** Al cierre: lo contado menos el fondo = lo que se entrega. */
      closing_summary:
        closingMxn == null
          ? null
          : {
              counted_mxn: closingMxn,
              counted_usd: closingUsd ?? 0,
              counted_in_mxn: toMxn(closingMxn, closingUsd ?? 0),
              delivered_mxn: roundPosMoney(closingMxn - Number(shift.opening_cash_mxn)),
              delivered_usd: roundPosMoney((closingUsd ?? 0) - Number(shift.opening_cash_usd)),
              delivered_in_mxn: toMxn(
                closingMxn - Number(shift.opening_cash_mxn),
                (closingUsd ?? 0) - Number(shift.opening_cash_usd),
              ),
              /** Una sola diferencia, en pesos (USD × tipo de cambio). */
              difference_in_mxn: toMxn(
                Number(shift.cash_difference_mxn ?? 0),
                Number(shift.cash_difference_usd ?? 0),
              ),
            },
      /** Parciales con lo que recogió cada uno (por hora) y el tramo actual (`partial_number` null). */
      segments: ledger.segments.map((segment) => {
        const partial = partialShifts.find((item) => item.partial_number === segment.partial_number) ?? null;
        const rate = partial?.usd_exchange_rate ?? usdRate;
        return {
          ...segment,
          cash_in_total_mxn: roundPosMoney(segment.cash_in_mxn + segment.cash_in_usd * (rate ?? 0)),
          usd_exchange_rate: rate,
        };
      }),
      abonos: ledger.abonos,
      /** Abonos a crédito del corte: aparte, no suman al saldo de caja. */
      abonos_totals: {
        cash_mxn: cashTotals.abonos_cash_mxn,
        /** Dólares recibidos en efectivo; su equivalente ya va en `total_mxn`. */
        cash_usd: cashTotals.abonos_cash_usd,
        other_mxn: cashTotals.abonos_other_mxn,
        total_mxn: cashTotals.abonos_total_mxn,
      },
      outflows: ledger.outflows,
      cancellations: ledger.cancellations,
      movements: ledger.movements,
      advance_payments: await this.advanceShiftPayments.listActive(shift.id),
    };
  }

  /** Salida de dinero de la caja (Gasto o Vale, con comentario). Resta del saldo del corte. */
  async createCashOutflow(
    tenantId: string,
    terminalUserId: string,
    dailyShiftId: string,
    dto: CreateCashOutflowDto,
    userId: string,
  ) {
    const shift = await this.requireOpenDailyShift(tenantId, terminalUserId, dailyShiftId);
    const comment = String(dto.comment ?? '').trim();
    if (comment.length < 3) {
      throw new BadRequestException('Escribe un comentario (para qué fue el dinero).');
    }
    const saved = await this.outflowRepo.save(
      this.outflowRepo.create({
        tenant_id: tenantId,
        pos_daily_shift_id: shift.id,
        currency: dto.currency === 'USD' ? 'USD' : 'MXN',
        amount: roundPosMoney(Number(dto.amount)),
        reason: dto.reason === 'voucher' ? 'voucher' : 'expense',
        comment,
        created_by: userId,
      }),
    );
    return {
      id: saved.id,
      currency: saved.currency,
      amount: Number(saved.amount),
      reason: saved.reason,
      reason_label: saved.reason === 'voucher' ? 'Vale' : 'Gasto',
      comment: saved.comment,
      created_at: saved.created_at,
    };
  }

  private mapPartialShift(partial: PosPartialShift) {
    const denominations = (partial.denominations ?? []).map((denom) => ({
      id: denom.id,
      currency: denom.currency,
      denomination: Number(denom.denomination),
      bill_count: denom.bill_count,
      amount: Number(denom.amount),
    }));

    const removedTotalMxn = Number(partial.removed_total_mxn);
    const removedTotalUsd = Number(partial.removed_total_usd);
    const mxnFromDenominations = denominations
      .filter((denom) => denom.currency === 'MXN')
      .reduce((sum, denom) => sum + denom.amount, 0);
    const usdFromDenominations = denominations
      .filter((denom) => denom.currency === 'USD')
      .reduce((sum, denom) => sum + denom.amount, 0);

    const totalMxn = removedTotalMxn > 0 ? removedTotalMxn : mxnFromDenominations;
    const totalUsd = removedTotalUsd > 0 ? removedTotalUsd : usdFromDenominations;

    return {
      id: partial.id,
      partial_number: partial.partial_number,
      removed_total_mxn: totalMxn,
      removed_total_usd: totalUsd,
      total_mxn: totalMxn,
      total_usd: totalUsd,
      usd_exchange_rate: partial.usd_exchange_rate == null ? null : Number(partial.usd_exchange_rate),
      /** Pesos + dólares convertidos al tipo de cambio del parcial (como el ticket de retiro). */
      total_in_mxn:
        partial.usd_exchange_rate == null
          ? null
          : roundPosMoney(totalMxn + totalUsd * Number(partial.usd_exchange_rate)),
      sales_total_mxn: Number(partial.sales_total_mxn),
      sales_count: partial.sales_count,
      notes: partial.notes,
      created_at: partial.created_at,
      performed_by_user: partial.performed_by_user
        ? this.mapSeller(partial.performed_by_user)
        : null,
      denominations,
    };
  }

  // ===== Cortes de venta directa (botón «Cortes» del POS Ventas) =====
  // Cada corte es un pos_daily_shifts: se inicia, las ventas cobradas se ligan a él y al cerrarlo se
  // imprime un ticket con todas. Puede haber varios en el día (uno después de otro).

  private async requireDirectSaleBranch(tenantId: string, userId: string, billingBranchId?: string) {
    const terminalUser = await this.requireVentasTerminal(tenantId, userId);
    const branchId = await this.resolveAccessibleBranchId(terminalUser, billingBranchId);
    if (!(await this.isDirectSale(tenantId, branchId))) {
      throw new ForbiddenException('La venta directa no está activada para esta sucursal');
    }
    return { terminalUser, branchId };
  }

  /** Número del corte dentro de su día y sucursal (1, 2, 3…). */
  private async directCorteNumber(shift: PosDailyShift): Promise<number> {
    const [row] = await this.dailyShiftRepo.query(
      `SELECT COUNT(*) AS n FROM pos_daily_shifts
       WHERE tenant_id = ? AND billing_branch_id = ? AND shift_date = ? AND created_at <= ?`,
      [shift.tenant_id, shift.billing_branch_id, shift.shift_date, shift.created_at],
    );
    return Math.max(1, Number(row?.n ?? 1));
  }

  private async directCorteSales(tenantId: string, shiftId: string) {
    const rows: Array<{ folio: string; created_at: Date; total: string }> = await this.salesOrderRepo.query(
      `SELECT folio, created_at, total FROM inv_s_sales_orders
       WHERE tenant_id = ? AND pos_daily_shift_id = ? AND payment_status = 'Pagado' AND general_status <> 'Cancelada'
       ORDER BY created_at ASC`,
      [tenantId, shiftId],
    );
    return rows.map((row) => ({ folio: row.folio, created_at: row.created_at, total: Number(row.total || 0) }));
  }

  private async directCorteSummary(shift: PosDailyShift, number?: number) {
    const sales = await this.directCorteSales(shift.tenant_id, shift.id);
    return {
      id: shift.id,
      number: number ?? (await this.directCorteNumber(shift)),
      status: shift.status,
      shift_date: shift.shift_date,
      opened_at: shift.created_at,
      closed_at: shift.closed_at ?? null,
      sales_count: sales.length,
      total: roundPosMoney(sales.reduce((sum, sale) => sum + sale.total, 0)),
    };
  }

  /** Cortes del día (y el abierto, aunque sea de otro día), del más viejo al más nuevo. */
  async listDirectSaleCortes(tenantId: string, userId: string, billingBranchId?: string, date?: string) {
    const { branchId } = await this.requireDirectSaleBranch(tenantId, userId, billingBranchId);
    const shiftDate = /^\d{4}-\d{2}-\d{2}$/.test(date ?? '') ? String(date) : getTodayDateString();
    const shifts = await this.dailyShiftRepo
      .createQueryBuilder('shift')
      .where('shift.tenant_id = :tenantId', { tenantId })
      .andWhere('shift.billing_branch_id = :branchId', { branchId })
      .andWhere('(shift.shift_date = :shiftDate OR shift.status = :open)', {
        shiftDate,
        open: PosDailyShiftStatus.OPEN,
      })
      .orderBy('shift.created_at', 'ASC')
      .getMany();
    const cortes: Array<Awaited<ReturnType<PosShiftsService['directCorteSummary']>>> = [];
    for (const shift of shifts) cortes.push(await this.directCorteSummary(shift));
    return { date: shiftDate, billing_branch_id: branchId, cortes };
  }

  async openDirectSaleCorte(tenantId: string, userId: string, billingBranchId?: string) {
    const { terminalUser, branchId } = await this.requireDirectSaleBranch(tenantId, userId, billingBranchId);
    if (await this.getBranchOpenDailyShift(tenantId, branchId)) {
      throw new BadRequestException('Ya hay un corte abierto. Ciérralo antes de iniciar otro.');
    }
    const saved = await this.dailyShiftRepo.save(
      this.dailyShiftRepo.create({
        tenant_id: tenantId,
        terminal_user_id: terminalUser.id,
        billing_branch_id: branchId,
        shift_date: getTodayDateString(),
        opening_cash_mxn: 0,
        opening_cash_usd: 0,
        status: PosDailyShiftStatus.OPEN,
        notes: 'Corte iniciado (venta directa)',
      }),
    );
    return { corte: await this.directCorteSummary(saved) };
  }

  async closeDirectSaleCorte(tenantId: string, userId: string, shiftId: string) {
    await this.requireDirectSaleBranch(tenantId, userId);
    const shift = await this.dailyShiftRepo.findOne({ where: { id: shiftId, tenant_id: tenantId } });
    if (!shift) throw new NotFoundException('Corte no encontrado');
    if (shift.status !== PosDailyShiftStatus.OPEN) {
      throw new BadRequestException('Este corte ya está cerrado.');
    }
    const sales = await this.directCorteSales(tenantId, shift.id);
    const total = roundPosMoney(sales.reduce((sum, sale) => sum + sale.total, 0));
    // Todo se cobra en efectivo: lo esperado es lo contado y no hay diferencia.
    shift.status = PosDailyShiftStatus.CLOSED;
    shift.closed_at = new Date();
    shift.closing_cash_mxn = total;
    shift.closing_cash_usd = 0;
    shift.expected_cash_mxn = total;
    shift.expected_cash_usd = 0;
    shift.cash_difference_mxn = 0;
    shift.cash_difference_usd = 0;
    const saved = await this.dailyShiftRepo.save(shift);
    const number = await this.directCorteNumber(saved);
    return {
      corte: await this.directCorteSummary(saved, number),
      ticket: await this.buildDirectCorteTicket(saved, number, sales),
    };
  }

  async getDirectSaleCorteTicket(tenantId: string, userId: string, shiftId: string) {
    await this.requireDirectSaleBranch(tenantId, userId);
    const shift = await this.dailyShiftRepo.findOne({ where: { id: shiftId, tenant_id: tenantId } });
    if (!shift) throw new NotFoundException('Corte no encontrado');
    const number = await this.directCorteNumber(shift);
    return { ticket: await this.buildDirectCorteTicket(shift, number) };
  }

  private async buildDirectCorteTicket(
    shift: PosDailyShift,
    number: number,
    sales?: Array<{ folio: string; created_at: Date; total: number }>,
  ) {
    const saleRows = sales ?? (await this.directCorteSales(shift.tenant_id, shift.id));
    const products: Array<{ name: string; quantity: string; total: string }> = await this.salesOrderRepo.query(
      `SELECT COALESCE(NULLIF(TRIM(d.custom_description), ''), p.name, 'Producto') AS name,
              SUM(d.quantity) AS quantity,
              SUM(d.quantity * (d.unit_price - COALESCE(d.discount_unit, 0) + COALESCE(d.iva_unit, 0) + COALESCE(d.ieps_unit, 0))) AS total
       FROM inv_s_sales_order_details d
       JOIN inv_s_sales_orders o ON o.id = d.sales_order_id
       LEFT JOIN products p ON p.id = d.product_id
       WHERE o.tenant_id = ? AND o.pos_daily_shift_id = ? AND o.payment_status = 'Pagado' AND o.general_status <> 'Cancelada'
       GROUP BY name
       ORDER BY total DESC`,
      [shift.tenant_id, shift.id],
    );
    const [branch] = await this.dailyShiftRepo.query(
      `SELECT b.fiscal_configuration_id, fc.razon_social
       FROM billing_branches b LEFT JOIN fiscal_configurations fc ON fc.id = b.fiscal_configuration_id
       WHERE b.id = ? LIMIT 1`,
      [shift.billing_branch_id],
    );
    const body = buildDirectCorteTicketLines({
      number,
      shiftDate: String(shift.shift_date),
      openedAt: shift.created_at,
      closedAt: shift.closed_at ?? null,
      sales: saleRows,
      products: products.map((row) => ({
        name: row.name,
        quantity: Number(row.quantity || 0),
        total: roundPosMoney(Number(row.total || 0)),
      })),
    });
    const escposBase64 = await this.posReceiptService.buildCorteTicketBase64(
      shift.tenant_id,
      branch?.fiscal_configuration_id ?? null,
      shift.billing_branch_id,
      body,
      branch?.razon_social ?? '',
    );
    return { escpos_base64: escposBase64, print_mode: 'raw_escpos_base64' as const };
  }
}
