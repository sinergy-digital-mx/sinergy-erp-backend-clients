import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { ControlDeskSettingsService } from '../../realtime/control-desk-settings.service';
import { openTripBlock, removeFromOpenTrips } from '../utils/order-trip.util';
import { liveComplementFolio } from '../utils/live-complement.util';
import { loadOrderDocuments } from '../../delivery-billing/utils/order-documents.util';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, In, QueryRunner, Repository, SelectQueryBuilder } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { SalesOrder } from '../../../entities/sales-orders/sales-order.entity';
import { Quotation } from '../../../entities/quotations/quotation.entity';
import { SalesOrderSaleScope } from '../../../entities/sales-orders/sales-order-sale-scope.enum';
import { SalesOrderPosStage } from '../../../entities/sales-orders/sales-order-pos-stage.enum';
import { SalesOrderDetail } from '../../../entities/sales-orders/sales-order-detail.entity';
import { Product } from '../../../entities/products/product.entity';
import { ProductItemKind } from '../../../entities/products/product-item-kind.enum';
import {
  POS_NO_INVENTORY_SUBMODULE,
  SPECIAL_ORDERS_SUBMODULE,
  POS_CREDIT_PAYMENTS_SUBMODULE,
  isSubmoduleEnabled,
} from '../../rbac/utils/tenant-submodule.util';
import { RealtimeGateway } from '../../realtime/realtime.gateway';
import { SalesOrderBatchAllocation } from '../../../entities/sales-orders/sales-order-batch-allocation.entity';
import { SalesOrderPayment } from '../../../entities/sales-orders/sales-order-payment.entity';
import { SalesOrderPaymentDocument } from '../../../entities/sales-orders/sales-order-payment-document.entity';
import {
  ResolvedProductUom,
  resolveProductUomForLine,
} from '../../products/utils/resolve-product-uom.util';
import { CreateSalesOrderDto, CreateSalesOrderLineItemDto } from '../dto/create-sales-order.dto';
import { CloneSalesOrderDto } from '../dto/clone-sales-order.dto';
import { ApplySalesOrderChangesDto, ChangedSalesOrderLineDto } from '../dto/apply-sales-order-changes.dto';
import { formatChangeDate, formatChangeTime } from '../utils/sales-order-change-message.util';
import { readSalesOrderRules, SalesOrderRules } from '../utils/sales-order-rules.util';
import {
  buildCloneSalesOrderDto,
  carryOverCustomDescriptions,
} from '../utils/sales-order-clone.util';
import {
  buildPurchaseTrend,
  rollingWindowStart,
} from '../../customers/utils/customer-purchase-trend.util';
import { UpdateSalesOrderLineItemDto } from '../dto/update-sales-order-line-item.dto';
import { QuerySalesOrderDto } from '../dto/query-sales-order.dto';
import {
  buildSalesOrderListStats,
  SalesOrderListStats,
} from '../utils/sales-order-list-stats.util';
import { loadGroupedInvoiceLinks, spreadGroupedInvoices } from '../../electronic-invoicing/utils/grouped-invoice.util';
import {
  buildOperationStats,
  operationToday,
  salesOrderFocusFilter,
  SalesOrderOperationRow,
  SalesOrderOperationStats,
} from '../utils/sales-order-operation-stats.util';
import { FulfillSalesOrderDto } from '../dto/fulfill-sales-order.dto';
import { UpdateSalesOrderNotesDto } from '../dto/update-sales-order-notes.dto';
import { CreateSalesOrderPaymentDto } from '../dto/create-sales-order-payment.dto';
import { PosSalePaymentMethod } from '../../../entities/pos/pos-sale-payment-method.enum';
import { User } from '../../../entities/users/user.entity';
import { Customer } from '../../../entities/customers/customer.entity';
import { CustomerDebtLedgerService } from '../../accounting/services/customer-debt-ledger.service';
import { CustomerCreditService } from '../../customers/services/customer-credit.service';
import { advanceCreditPending } from '../../customers/utils/advance-credit.util';
import {
  appliedToBalance,
  orderPaymentRate,
  pendingInUsd,
  pendingToday,
  usdDebtRate,
  usdDebtRates,
} from '../../pos-shifts/utils/credit-payment.util';
import { ExchangeRateService } from '../../exchange-rate/exchange-rate.service';
import { normalizeSalesOrderCurrency } from '../utils/sales-order-currency.util';
import { S3Service } from '../../../common/services/s3.service';
import { buildSelfInvoicePortalUrl } from '../../../common/utils/public-invoice-code.util';
import { roundUnitAmount } from '../../../common/utils/unit-amount.util';
import {
  clampTaxPercentages,
  loadFiscalTaxPolicy,
} from '../../billing/utils/fiscal-tax-policy.util';
import {
  quotedGlobalDiscountAmount,
  quotedLineDiscountAmounts,
  quotedUnitPrice,
} from '../utils/quoted-pricing.util';
import { applyRedelivery, openRedelivery } from '../utils/current-delivery.util';
import { customerChangeBlock } from '../utils/customer-change.util';
import { SalesOrderRedelivery } from '../../../entities/sales-orders/sales-order-redelivery.entity';
import { foliosPerCompany } from '../../billing/utils/company-folio.util';
import { SalesOrderFolioService } from './sales-order-folio.service';
import { SalesOrderFulfillmentService } from './sales-order-fulfillment.service';
import {
  SalesOrderPdfSelfInvoice,
  SalesOrderPdfService,
} from './sales-order-pdf.service';
import { SalesOrderDocumentsService } from './sales-order-documents.service';
import { SalesOrderPosReceiptService } from './sales-order-pos-receipt.service';
import { PosShiftsService } from '../../pos-shifts/pos-shifts.service';
import { ProductDiscountService } from '../../products/product-discount.service';
import { GlobalDiscountService } from '../../global-discounts/global-discount.service';
import {
  assertProductDiscountApplicable,
  calculateProductDiscountLineAmounts,
} from '../../products/utils/product-discount.util';
import {
  assertGlobalDiscountApplicable,
  calculateGlobalDiscountAmount,
} from '../../global-discounts/utils/global-discount.util';
import {
  mapAppliedLineDiscountsFromOrder,
  mapLineItemWithDiscount,
  mapOrderDiscountSummary,
} from '../mappers/sales-order-discount.mapper';
import { canPosCollect } from '../../../entities/users/pos-user-type.enum';
import { DocumentLanguage } from '../../../common/enums/document-language.enum';
import { PosSaleCollection } from '../../../entities/pos/pos-sale-collection.entity';
import {
  formatCustomerDisplayName,
  isWalkInCustomer,
  mapPosCustomer,
  mapPosSaleCollection,
  mapPosUser,
} from '../../pos-shifts/mappers/pos-sale-collection.mapper';
import {
  normalizeWalkInName,
  normalizeWalkInRfc,
} from '../../pos-shifts/utils/walk-in-ticket.util';
import { ElectronicInvoiceService } from '../../electronic-invoicing/services/electronic-invoice.service';
import {
  isCreditableIncomeInvoice,
  isIncomeCoveredByCreditNotes,
  splitCreditNoteEffect,
  sumVigenteCommercialCreditNotes,
} from '../utils/credit-note.util';
import { ElectronicInvoice } from '../../../entities/electronic-invoicing/electronic-invoice.entity';
import { SalesOrderDocument } from '../../../entities/sales-orders/sales-order-document.entity';
import {
  buildOrderDownloads,
  emptyOrderDownloads,
  OrderDownloadDocumentRow,
  OrderDownloads,
} from '../utils/sales-order-downloads.util';
import {
  AdvanceCfdiService,
  AdvanceInvoiceSummary,
} from '../../electronic-invoicing/services/advance-cfdi.service';
import {
  CollectionActionState,
  resolveCollectionActions,
} from '../utils/quotation-collection.util';
import { BillingBranch } from '../../../entities/billing/billing-branch.entity';
import { FiscalConfiguration } from '../../../entities/billing/fiscal-configuration.entity';
import { UserBillingBranch } from '../../../entities/users/user-billing-branch.entity';
import { SalesOrderCreationSettings } from '../../../entities/sales-orders/sales-order-creation-settings.entity';
import {
  normalizeSalesOrderCreationFields,
  resolveDeliveryDateDefault,
  SalesOrderCreationFields,
} from '../utils/sales-order-creation-settings.util';
import { Warehouse } from '../../../entities/warehouse/warehouse.entity';
import {
  ControlDeskLifecycleService,
  DESK_CHANGE_NOTE_PREFIX,
  DeskChangeContext,
} from '../../warehouse-control/control-desk-lifecycle.service';
import { ControlDeskJob } from '../../../entities/control-desk/control-desk-job.entity';
import { WarehouseControlService } from '../../warehouse-control/warehouse-control.service';
import { buildSalesOrderPaymentDisplay } from '../utils/sales-order-payment-display.util';
import {
  assertItemKindMatchesSaleScope,
  hasFreightLines,
  resolveSaleScope,
} from '../utils/sale-scope.util';
import {
  applySalesOrderCollectionChannelFilter,
  collectionChannelSourceLabel,
  mapCollectionChannelByOrderId,
  resolveSalesOrderCollectionChannel,
} from '../utils/sales-order-collection-channel.util';
import { isAdvanceInvoicingEnabled } from '../../rbac/utils/tenant-submodule.util';

import { isAdvancesPosOnly } from '../../billing/utils/advances-pos-only.util';

/** Mientras la orden no salga de Mesa de Control se pueden cambiar sus productos. */
const EDITABLE_LINE_STATUSES = ['Creada', 'Reservada', 'En Selección'];

/** Factura timbrada que sigue vigente. */
const LIVE_INVOICE_SQL = "stamp_status IN ('stamped', 'cancel_pending', 'cancel_error') AND COALESCE(sat_status, '') <> 'Cancelado'";

@Injectable()
export class SalesOrderService {
  private readonly logger = new Logger(SalesOrderService.name);
  private static readonly DOC_TYPE_DOCUMENTO_ORIGINAL = 1;
  private static readonly DOC_TYPE_NAME_ENTREGA = 'ENTREGA';
  /** RECIBO fue un nombre erróneo (espejo de recepción de OC). Se migra a ENTREGA. */
  private static readonly DOC_TYPE_NAMES_ENTREGA = ['ENTREGA', 'RECIBO'] as const;

  constructor(
    @InjectRepository(SalesOrder)
    private readonly soRepo: Repository<SalesOrder>,
    @InjectRepository(SalesOrderDetail)
    private readonly detailRepo: Repository<SalesOrderDetail>,
    @InjectRepository(SalesOrderBatchAllocation)
    private readonly allocationRepo: Repository<SalesOrderBatchAllocation>,
    private readonly folioService: SalesOrderFolioService,
    private readonly fulfillmentService: SalesOrderFulfillmentService,
    private readonly dataSource: DataSource,
    @Inject(forwardRef(() => PosShiftsService))
    private readonly posShiftsService: PosShiftsService,
    private readonly productDiscountService: ProductDiscountService,
    private readonly globalDiscountService: GlobalDiscountService,
    private readonly pdfService: SalesOrderPdfService,
    private readonly documentsService: SalesOrderDocumentsService,
    private readonly posReceiptService: SalesOrderPosReceiptService,
    private readonly s3Service: S3Service,
    @InjectRepository(PosSaleCollection)
    private readonly posCollectionRepo: Repository<PosSaleCollection>,
    @InjectRepository(SalesOrderPayment)
    private readonly paymentRepo: Repository<SalesOrderPayment>,
    @InjectRepository(SalesOrderPaymentDocument)
    private readonly paymentDocumentRepo: Repository<SalesOrderPaymentDocument>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Customer)
    private readonly customerRepo: Repository<Customer>,
    @InjectRepository(BillingBranch)
    private readonly billingBranchRepo: Repository<BillingBranch>,
    @InjectRepository(Warehouse)
    private readonly warehouseRepo: Repository<Warehouse>,
    private readonly electronicInvoiceService: ElectronicInvoiceService,
    private readonly advanceCfdi: AdvanceCfdiService,
    private readonly controlDeskLifecycle: ControlDeskLifecycleService,
    private readonly warehouseControlService: WarehouseControlService,
    private readonly debtLedger: CustomerDebtLedgerService,
    private readonly exchangeRateService: ExchangeRateService,
    private readonly customerCreditService: CustomerCreditService,
    private readonly realtime: RealtimeGateway,
    private readonly processRules: ControlDeskSettingsService,
  ) {}

  private async resolveDocumentCurrency(
    tenantId: string,
    dto: CreateSalesOrderDto,
    isPosSale: boolean,
  ): Promise<{ currency: 'MXN' | 'USD'; exchangeRate: number | null }> {
    if (isPosSale || normalizeSalesOrderCurrency(dto.currency) !== 'USD') {
      return { currency: 'MXN', exchangeRate: null };
    }
    const daily = await this.exchangeRateService.getDailyRate(tenantId);
    const rate = Number(daily?.exchange_rate ?? 0);
    if (!(rate > 0)) {
      throw new BadRequestException(
        'No hay tipo de cambio. Captúralo antes de crear una orden en dólares.',
      );
    }
    return { currency: 'USD', exchangeRate: Number(rate.toFixed(6)) };
  }

  private async resolveWalkInTicketFields(
    tenantId: string,
    customerId: number,
    dto: { walk_in_name?: string | null; walk_in_rfc?: string | null },
  ): Promise<{ walk_in_name: string | null; walk_in_rfc: string | null }> {
    const customer = await this.customerRepo.findOne({
      where: { id: customerId, tenant_id: tenantId },
    });
    if (!customer || !isWalkInCustomer(customer)) {
      return { walk_in_name: null, walk_in_rfc: null };
    }
    return {
      walk_in_name: normalizeWalkInName(dto.walk_in_name),
      walk_in_rfc: normalizeWalkInRfc(dto.walk_in_rfc),
    };
  }

  private async deleteDocumentsByType(
    salesOrderId: string,
    documentTypeId: number,
  ): Promise<void> {
    const existingDocs = await this.documentsService.getDocuments(salesOrderId);
    for (const doc of existingDocs) {
      if (Number(doc.document_type_id) === Number(documentTypeId)) {
        await this.documentsService.deleteDocument(doc.id);
      }
    }
  }

  private async deleteDocumentsByTypeNames(
    salesOrderId: string,
    typeNames: readonly string[],
  ): Promise<void> {
    const existingDocs = await this.documentsService.getDocuments(salesOrderId);
    for (const doc of existingDocs) {
      if (typeNames.includes(doc.document_type_name)) {
        await this.documentsService.deleteDocument(doc.id);
      }
    }
  }

  async loadOrderForPdf(id: string, tenantId: string): Promise<SalesOrder | null> {
    return this.soRepo
      .createQueryBuilder('so')
      .where('so.id = :id AND so.tenant_id = :tenantId', { id, tenantId })
      .leftJoinAndSelect('so.fiscal_configuration', 'fiscal_config')
      .leftJoinAndSelect('so.billing_branch', 'billing_branch')
      .leftJoinAndSelect('so.warehouse', 'warehouse')
      .leftJoinAndSelect('warehouse.billing_branch', 'warehouse_branch')
      .leftJoinAndSelect('so.customer', 'customer')
      .leftJoinAndSelect('so.creator', 'creator')
      .leftJoinAndSelect('so.line_items', 'line_items')
      .leftJoinAndSelect('line_items.product', 'product')
      .leftJoinAndSelect('line_items.product_uom', 'product_uom')
      .leftJoinAndSelect('product_uom.uom', 'uom')
      .leftJoinAndSelect('so.global_discount', 'global_discount')
      .getOne();
  }

  private async resolveSelfInvoiceForPdf(
    order: SalesOrder,
  ): Promise<SalesOrderPdfSelfInvoice | undefined> {
    try {
      const assigned = await this.posReceiptService.assignPublicInvoiceCode(order);
      return {
        code: assigned.code,
        url: assigned.url,
        soldAt: order.created_at ?? new Date(),
      };
    } catch (error) {
      this.logger.warn(`[PDF] Sin folio público para ${order.folio}: ${error}`);
      return undefined;
    }
  }

  private async generateAndUploadPdf(
    salesOrderId: string,
    tenantId: string,
    userId: string,
    language: DocumentLanguage = DocumentLanguage.ES,
  ): Promise<void> {
    try {
      const fullOrder = await this.loadOrderForPdf(salesOrderId, tenantId);
      if (!fullOrder) {
        this.logger.error(`[PDF] Failed to load sales order: ${salesOrderId}`);
        return;
      }

      const pdfBuffer = await this.pdfService.generatePdf(fullOrder, language, {
        selfInvoice: await this.resolveSelfInvoiceForPdf(fullOrder),
      });
      const uploadResult = await this.pdfService.uploadPdfToS3(
        fullOrder,
        pdfBuffer,
        'DOCUMENTO_ORIGINAL',
      );

      await this.documentsService.uploadDocument(
        salesOrderId,
        SalesOrderService.DOC_TYPE_DOCUMENTO_ORIGINAL,
        `DOCUMENTO_ORIGINAL_${fullOrder.folio}_es.pdf`,
        uploadResult.s3Key,
        pdfBuffer.length,
        'application/pdf',
        userId,
        language,
      );

      await this.generateAndUploadDeliveryPdf(fullOrder, salesOrderId, userId, language);
    } catch (error) {
      this.logger.error('[PDF] Error in generateAndUploadPdf:', error);
    }
  }

  private async generateAndUploadDeliveryPdf(
    fullOrder: SalesOrder,
    salesOrderId: string,
    userId: string,
    language: DocumentLanguage,
  ): Promise<void> {
    const deliveryTypeId = await this.documentsService.ensureDocumentType(
      SalesOrderService.DOC_TYPE_NAME_ENTREGA,
      'Comprobante de entrega de la orden de venta',
    );
    const pdfBuffer = await this.pdfService.generateDeliveryPdf(fullOrder, language);
    const uploadResult = await this.pdfService.uploadPdfToS3(
      fullOrder,
      pdfBuffer,
      SalesOrderService.DOC_TYPE_NAME_ENTREGA,
    );

    await this.documentsService.uploadDocument(
      salesOrderId,
      deliveryTypeId,
      `ENTREGA_${fullOrder.folio}_${language}.pdf`,
      uploadResult.s3Key,
      pdfBuffer.length,
      'application/pdf',
      userId,
      language,
    );
  }

  /**
   * Accepts either product_uom.id (preferred) or uom_catalog.id (fallback).
   * Returns the resolved ProductUoM row used by sales-order logic.
   */
  private resolveProductUom(
    qr: QueryRunner,
    productId: string,
    providedUomId: string,
    tenantId: string,
  ): Promise<ResolvedProductUom> {
    return resolveProductUomForLine(qr, productId, providedUomId, tenantId);
  }

  private async resolveLineDiscountAmounts(
    tenantId: string,
    item: CreateSalesOrderLineItemDto,
    productUomId: string,
  ): Promise<{ discount_percentage: number; discount_unit: number; line_discount: number; product_discount_id: string | null }> {
    if (item.product_discount_id) {
      const discount = await this.productDiscountService.findByIdForOrder(
        item.product_discount_id,
        item.product_id,
        tenantId,
      );
      assertProductDiscountApplicable(discount, item.product_id, productUomId);
      const amounts = calculateProductDiscountLineAmounts(
        item.unit_price,
        item.quantity,
        discount,
      );
      return {
        ...amounts,
        product_discount_id: discount.id,
      };
    }

    const discount_pct = Number(item.discount_percentage || 0);
    const line_subtotal = Number(item.quantity) * Number(item.unit_price);
    const line_discount = (line_subtotal * discount_pct) / 100;

    return {
      discount_percentage: discount_pct,
      // Sin cantidad («por pesar») el descuento unitario se guarda igual: se aplica al pesar.
      discount_unit:
        Number(item.quantity) > 0
          ? line_discount / Number(item.quantity)
          : (Number(item.unit_price) * discount_pct) / 100,
      line_discount,
      product_discount_id: null,
    };
  }

  private async resolveGlobalDiscountAmounts(
    tenantId: string,
    globalDiscountId: string | undefined,
    netSubtotal: number,
  ): Promise<{ global_discount_id: string | null; global_discount_amount: number }> {
    if (!globalDiscountId) {
      return { global_discount_id: null, global_discount_amount: 0 };
    }

    const discount = await this.globalDiscountService.findByIdForOrder(globalDiscountId, tenantId);
    assertGlobalDiscountApplicable(discount);

    return {
      global_discount_id: discount.id,
      global_discount_amount: calculateGlobalDiscountAmount(netSubtotal, discount),
    };
  }

  private computeOrderTotal(
    subtotal: number,
    lineDiscountTotal: number,
    globalDiscountAmount: number,
    ivaTotal: number,
    iepsTotal: number,
  ): number {
    return Number(
      (
        subtotal -
        lineDiscountTotal -
        globalDiscountAmount +
        ivaTotal +
        iepsTotal
      ).toFixed(2),
    );
  }

  /**
   * Alta de OV con productos Sobre pedido (submódulo special_orders de Productos). Las líneas de
   * productos marcados "Sobre pedido" se separan en otra orden marcada como Sobre pedido, creada en
   * la misma petición; el resto queda en la orden normal. Sin el submódulo, o en POS, es el alta de siempre.
   */
  async createWithSpecialOrders(
    dto: CreateSalesOrderDto,
    tenantId: string,
    userId: string,
  ): Promise<SalesOrder & { special_order?: { id: string; folio: string } | null }> {
    const isPosSale = dto.sales_order_type === 'POS';
    const enabled =
      !isPosSale &&
      !!dto.line_items?.length &&
      (await isSubmoduleEnabled(
        (sql, params) => this.dataSource.query(sql, params),
        tenantId,
        SPECIAL_ORDERS_SUBMODULE,
      ));
    if (!enabled) {
      return this.create(dto, tenantId, userId);
    }

    const productIds = [...new Set(dto.line_items.map((item) => item.product_id))];
    const flagged: Array<{ id: string; name: string }> = await this.dataSource.query(
      `SELECT id, name FROM products
        WHERE tenant_id = ? AND is_special_order = 1 AND id IN (${productIds.map(() => '?').join(',')})`,
      [tenantId, ...productIds],
    );
    const specialIds = new Set(flagged.map((row) => row.id));
    const special = dto.line_items.filter((item) => specialIds.has(item.product_id));
    if (!special.length) {
      return this.create(dto, tenantId, userId);
    }
    const regular = dto.line_items.filter((item) => !specialIds.has(item.product_id));

    let normal: SalesOrder | null = null;
    if (regular.length) {
      normal = await this.create({ ...dto, line_items: regular }, tenantId, userId);
    }
    const note = normal
      ? `Sobre pedido de ${normal.folio}: productos que Compras consigue para este cliente.`
      : 'Sobre pedido: productos que Compras consigue para este cliente.';
    let specialOrder: SalesOrder;
    try {
      specialOrder = await this.create(
        {
          ...dto,
          line_items: special,
          notes: [note, dto.notes?.trim()].filter(Boolean).join('\n'),
        },
        tenantId,
        userId,
        { specialOrder: { parentId: normal?.id ?? null } },
      );
    } catch (err) {
      if (!normal) throw err;
      const reason = err instanceof Error ? err.message : '';
      throw new BadRequestException(
        `Se creó ${normal.folio} con los productos normales, pero no la orden Sobre pedido${reason ? `: ${reason}` : ''}. Créala aparte.`,
      );
    }

    const names = [...new Set(flagged.map((row) => row.name))];
    this.notifySpecialOrderSale(tenantId, specialOrder, names);
    const main = normal ?? specialOrder;
    return Object.assign(main, {
      special_order: normal ? { id: specialOrder.id, folio: specialOrder.folio } : null,
    });
  }

  /** Aviso en vivo a Compras: nueva OV Sobre pedido. Nunca rompe el alta. */
  private notifySpecialOrderSale(tenantId: string, order: SalesOrder, products: string[]): void {
    try {
      this.realtime.emitToTenant(tenantId, 'special-order:sold', {
        id: order.id,
        folio: order.folio,
        products: products.slice(0, 5),
      });
    } catch (err) {
      this.logger.warn(`No se pudo avisar la orden sobre pedido ${order.folio}: ${(err as Error).message}`);
    }
  }

  /** Compras: OV Sobre pedido pendientes de comprar (más recientes primero). */
  async pendingSpecialOrderSales(tenantId: string) {
    const enabled = await isSubmoduleEnabled(
      (sql, params) => this.dataSource.query(sql, params),
      tenantId,
      SPECIAL_ORDERS_SUBMODULE,
    );
    if (!enabled) return { count: 0, data: [] };
    const rows: Array<Record<string, unknown>> = await this.dataSource.query(
      `SELECT so.id, so.folio, so.created_at, so.expected_delivery_date, so.general_status,
              parent.folio AS parent_folio,
              COALESCE(NULLIF(c.company_name, ''), c.name) AS customer_name,
              p.name AS product_name, p.sku AS product_sku, d.quantity, u.name AS uom_name
         FROM inv_s_sales_orders so
         JOIN inv_s_sales_order_details d ON d.sales_order_id = so.id
         JOIN products p ON p.id = d.product_id
         LEFT JOIN inv_s_sales_orders parent ON parent.id = so.special_order_parent_id
         LEFT JOIN customers c ON c.id = so.customer_id
         LEFT JOIN product_uoms pu ON pu.id = d.product_uom_id
         LEFT JOIN uom_catalog u ON u.id = pu.uom_catalog_id
        WHERE so.tenant_id = ? AND so.is_special_order = 1 AND so.special_order_purchased_at IS NULL
          AND so.general_status <> 'Cancelada'
        ORDER BY so.created_at DESC
        LIMIT 500`,
      [tenantId],
    );
    const orders = new Map<string, any>();
    for (const row of rows) {
      const id = String(row.id);
      if (!orders.has(id)) {
        orders.set(id, {
          id,
          folio: row.folio,
          parent_folio: row.parent_folio ?? null,
          customer_name: row.customer_name ?? null,
          created_at: row.created_at,
          expected_delivery_date: row.expected_delivery_date ?? null,
          general_status: row.general_status,
          lines: [],
        });
      }
      orders.get(id).lines.push({
        product_name: row.product_name,
        product_sku: row.product_sku,
        quantity: Number(row.quantity) || 0,
        uom_name: row.uom_name ?? null,
      });
    }
    const data = [...orders.values()];
    return { count: data.length, data };
  }

  /** Compras ya compró la mercancía de la OV Sobre pedido: deja de avisar. */
  async markSpecialOrderPurchased(id: string, tenantId: string, userId: string) {
    const result = await this.soRepo.update(
      { id, tenant_id: tenantId, is_special_order: true },
      { special_order_purchased_at: new Date(), special_order_purchased_by: userId },
    );
    if (!result.affected) {
      throw new NotFoundException('Orden sobre pedido no encontrada');
    }
    this.realtime.emitToTenant(tenantId, 'special-order:purchased', { id });
    return { ok: true };
  }

  async create(
    dto: CreateSalesOrderDto,
    tenantId: string,
    userId: string,
    options?: {
      fromQuotation?: boolean;
      quotedGlobalDiscountAmount?: number;
      allowAssignedSellerWithoutPosCode?: boolean;
      /** Aparta por FIFO lo que haya. Si no alcanza, la orden sigue pendiente. */
      holdAvailable?: boolean;
      /** Orden Sobre pedido: no aparta inventario (Compras lo consigue) y queda marcada. */
      specialOrder?: { parentId: string | null };
    },
  ): Promise<SalesOrder> {
    const isPosSale = dto.sales_order_type === 'POS';
    const fromQuotation = options?.fromQuotation === true;
    const holdAvailable = options?.holdAvailable === true;
    let posDailyShiftId: string | null = null;
    let paymentStatus = dto.payment_status || 'Pendiente';
    let collectedByUserId: string | null = null;
    let posQueued = false;

    const customerId = await this.resolveSalesOrderCustomerId(
      tenantId,
      dto.customer_id,
      isPosSale,
    );

    if (!dto.line_items?.length) throw new BadRequestException('Agrega al menos un producto a la orden.');
    if (!fromQuotation) await this.assertLineQuantities(tenantId, dto.line_items, isPosSale);
    await this.applyCreationDefaults(tenantId, dto, isPosSale);
    const location = await this.resolveSalesOrderLocation(tenantId, dto, isPosSale, userId);
    if (isPosSale && !dto.seller_user_id) {
      throw new BadRequestException('Las ventas POS requieren seller_user_id');
    }
    const sellerUserId = isPosSale ? dto.seller_user_id! : (dto.seller_user_id ?? userId);
    const assignedSellerUserId = await this.resolveAssignedSellerUserId(
      tenantId,
      customerId,
      sellerUserId,
      dto.assigned_seller_user_id,
      { allowWithoutPosCode: options?.allowAssignedSellerWithoutPosCode === true },
    );

    if (isPosSale && !fromQuotation) {
      await this.posShiftsService.assertPosWarehouseForTerminal(
        tenantId,
        userId,
        location.warehouseId!,
        location.billingBranchId ?? undefined,
      );

      const { shift, terminalUser, queued } =
        await this.posShiftsService.resolvePosSaleContext(
          tenantId,
          userId,
          sellerUserId,
          dto.pos_daily_shift_id,
          location.billingBranchId ?? undefined,
        );

      posQueued = queued;
      posDailyShiftId = shift?.id ?? null;

      if (!canPosCollect(terminalUser.pos_user_type)) {
        paymentStatus = 'Pendiente';
      } else if (paymentStatus === 'Pagado') {
        collectedByUserId = userId;
      }
    }

    if (isPosSale && fromQuotation) {
      paymentStatus = 'Pendiente';
      const caja = await this.posShiftsService.resolveBranchCajaShift(
        tenantId,
        location.billingBranchId!,
      );
      if (!caja.shift || caja.queued) {
        throw new BadRequestException(
          'No hay corte abierto en la sucursal. Crea la orden sin cobro y envíala a cobranza cuando abran el corte.',
        );
      }
      posQueued = false;
      posDailyShiftId = caja.shift.id;
    }

    const documentCurrency = await this.resolveDocumentCurrency(tenantId, dto, isPosSale);

    const qr = this.dataSource.createQueryRunner();
    await qr.connect();
    await qr.startTransaction();

    try {
      const folio = await this.folioService.generateFolio(tenantId, location.fiscalConfigurationId);

      const salesOrderType = dto.sales_order_type || 'MANUAL';
      const saleScope = resolveSaleScope(dto.sale_scope, isPosSale, hasFreightLines(dto.line_items));
      const lineKinds = await this.loadProductKinds(
        qr,
        dto.line_items.map((item) => item.product_id),
      );
      this.assertLineItemsMatchSaleScope(dto.line_items, saleScope, lineKinds);
      const hasGoodsLines = [...lineKinds.values()].some(
        (kind) => kind === ProductItemKind.Goods,
      );
      const requiresSelectionAssembly =
        !isPosSale &&
        salesOrderType === 'MANUAL' &&
        saleScope !== SalesOrderSaleScope.Services &&
        hasGoodsLines &&
        !!dto.requires_selection_assembly;
      const initialStatus = 'Creada';

      const so = qr.manager.create(SalesOrder, {
        id: uuidv4(),
        tenant_id: tenantId,
        folio,
        fiscal_configuration_id: location.fiscalConfigurationId,
        billing_branch_id: location.billingBranchId,
        warehouse_id: location.warehouseId,
        customer_id: customerId,
        expected_delivery_date: new Date(
          dto.expected_delivery_date || resolveDeliveryDateDefault('today'),
        ),
        expected_delivery_time: dto.expected_delivery_time || null,
        created_with_ai: dto.created_with_ai === true,
        sales_order_type: salesOrderType,
        fiscal_razon_social: dto.fiscal_razon_social,
        payment_status: paymentStatus,
        general_status: initialStatus,
        notes: dto.notes,
        ...(await this.resolveWalkInTicketFields(tenantId, customerId, dto)),
        sale_scope: saleScope,
        currency: documentCurrency.currency,
        exchange_rate: documentCurrency.exchangeRate,
        requires_selection_assembly: requiresSelectionAssembly,
        for_shipping: !!dto.for_shipping,
        delivery_document: dto.delivery_document ?? null,
        delivery_payment: dto.delivery_payment ?? null,
        created_by: userId,
        terminal_user_id: isPosSale ? userId : null,
        // Manual: vendedor = el que crea (o seller_user_id si viene en el body)
        seller_user_id: sellerUserId,
        assigned_seller_user_id: assignedSellerUserId,
        pos_daily_shift_id: isPosSale ? posDailyShiftId : null,
        pos_stage: isPosSale
          ? holdAvailable
            ? SalesOrderPosStage.Ventas
            : SalesOrderPosStage.Caja
          : null,
        collected_by_user_id: collectedByUserId,
      });

      const savedSO = await qr.manager.save(SalesOrder, so);
      const savedDetails: SalesOrderDetail[] = [];

      let subtotal = 0, iva_total = 0, ieps_total = 0, discount_total = 0;
      const taxPolicy = await loadFiscalTaxPolicy(
        qr.manager,
        dto.fiscal_configuration_id,
        tenantId,
      );

      for (const item of dto.line_items) {
        const productUomRow = await this.resolveProductUom(
          qr,
          item.product_id,
          item.product_uom_id,
          tenantId,
        );

        const discountAmounts = fromQuotation
          ? quotedLineDiscountAmounts(item)
          : await this.resolveLineDiscountAmounts(
              tenantId,
              item,
              productUomRow.id,
            );

        const line_subtotal = Number(item.quantity) * quotedUnitPrice(item.unit_price);
        const line_discount = discountAmounts.line_discount;
        const taxable_subtotal = Math.max(line_subtotal - line_discount, 0);
        const taxes = clampTaxPercentages(
          Number(item.iva_percentage || 0),
          Number(item.ieps_percentage || 0),
          taxPolicy,
        );
        const iva_pct = taxes.ivaPercentage;
        const ieps_pct = taxes.iepsPercentage;
        const line_iva = (taxable_subtotal * iva_pct) / 100;
        const line_ieps = (taxable_subtotal * ieps_pct) / 100;

        const [baseUomRow] = await qr.manager.query(
          `SELECT pu.uom_catalog_id FROM product_uoms pu
           WHERE pu.product_id = ? AND pu.is_base = 1 LIMIT 1`,
          [item.product_id],
        );

        if (!baseUomRow) {
          throw new BadRequestException(`UOM base no encontrado para producto: ${item.product_id}`);
        }

        const factor = productUomRow.factor || 1;
        const qty_base = productUomRow.is_base
          ? Number(item.quantity)
          : Number((Number(item.quantity) * factor).toFixed(3));

        const detail = qr.manager.create(SalesOrderDetail, {
          id: uuidv4(),
          sales_order_id: savedSO.id,
          product_id: item.product_id,
          product_uom_id: productUomRow.id,
          custom_description: item.custom_description?.trim() || null,
          notes: item.notes?.trim() || null,
          measure: item.measure ? Number(item.measure) : null,
          freight_list_id: item.freight_list_id ?? null,
          quantity: item.quantity,
          quantity_base_uom: qty_base,
          base_uom_id: baseUomRow.uom_catalog_id,
          unit_price: quotedUnitPrice(item.unit_price),
          discount_percentage: discountAmounts.discount_percentage,
          discount_unit: discountAmounts.discount_unit,
          product_discount_id: discountAmounts.product_discount_id,
          iva_percentage: iva_pct,
          iva_unit:
            Number(item.quantity) > 0
              ? line_iva / Number(item.quantity)
              : (Math.max(Number(item.unit_price) - discountAmounts.discount_unit, 0) * iva_pct) / 100,
          ieps_percentage: ieps_pct,
          ieps_unit:
            Number(item.quantity) > 0
              ? line_ieps / Number(item.quantity)
              : (Math.max(Number(item.unit_price) - discountAmounts.discount_unit, 0) * ieps_pct) / 100,
          created_by: userId,
        });

        await qr.manager.save(SalesOrderDetail, detail);
        savedDetails.push(detail);

        subtotal += line_subtotal;
        discount_total += line_discount;
        iva_total += line_iva;
        ieps_total += line_ieps;
      }

      savedSO.subtotal = subtotal;
      savedSO.discount_total = discount_total;

      const globalDiscountAmounts = fromQuotation
        ? {
            global_discount_id: dto.global_discount_id ?? null,
            global_discount_amount: quotedGlobalDiscountAmount(
              options?.quotedGlobalDiscountAmount,
            ),
          }
        : await this.resolveGlobalDiscountAmounts(
            tenantId,
            dto.global_discount_id,
            subtotal - discount_total,
          );
      savedSO.global_discount_id = globalDiscountAmounts.global_discount_id;
      savedSO.global_discount_amount = globalDiscountAmounts.global_discount_amount;

      savedSO.iva_total = iva_total;
      savedSO.ieps_total = ieps_total;
      savedSO.total = this.computeOrderTotal(
        subtotal,
        discount_total,
        globalDiscountAmounts.global_discount_amount,
        iva_total,
        ieps_total,
      );
      await qr.manager.save(SalesOrder, savedSO);

      if (requiresSelectionAssembly) {
        const fullyHeld = await this.holdAvailableLines(qr, savedSO, savedDetails, userId);
        savedSO.general_status = fullyHeld ? 'Reservada' : 'Creada';
        await qr.manager.save(SalesOrder, savedSO);
        if (fullyHeld) {
          await this.controlDeskLifecycle.syncJobForSalesOrder(qr.manager, {
            tenantId,
            userId,
            salesOrder: savedSO,
            details: savedDetails,
            requiresSelection: true,
          });
        }
      } else if (salesOrderType === 'POS' && holdAvailable) {
        const fullyHeld = await this.holdAvailableLines(qr, savedSO, savedDetails, userId);
        savedSO.general_status = fullyHeld ? 'Surtida' : 'Creada';
        savedSO.pos_stage = SalesOrderPosStage.Ventas;
        await qr.manager.save(SalesOrder, savedSO);
      } else if (salesOrderType === 'POS') {
        await this.fulfillOrderLines(
          qr,
          savedSO.id,
          this.allocationScope(savedSO),
          savedDetails,
          userId,
        );
        savedSO.general_status = posQueued ? 'En cola' : 'Surtida';
        await qr.manager.save(SalesOrder, savedSO);
        this.logger.log(`POS sales order ${folio} auto-fulfilled by user ${userId}`);
      } else if (!options?.specialOrder) {
        await this.holdManualInventoryIfNeeded(qr, savedSO, savedDetails, userId);
      }

      if (options?.specialOrder) {
        await qr.manager.update(
          SalesOrder,
          { id: savedSO.id },
          { is_special_order: true, special_order_parent_id: options.specialOrder.parentId },
        );
      }

      await qr.manager.update(
        SalesOrder,
        { id: savedSO.id },
        {
          customer_id: customerId,
          ...(await this.resolveWalkInTicketFields(tenantId, customerId, dto)),
        },
      );

      await qr.commitTransaction();

      if (!isPosSale && paymentStatus === 'Pendiente' && !fromQuotation) {
        await this.captureDebtQuietly(
          this.debtLedger.captureCharge({
            tenantId,
            salesOrderId: savedSO.id,
            userId,
          }),
          `cargo ${folio}`,
        );
      }

      this.generateAndUploadPdf(savedSO.id, tenantId, userId).catch((err) => {
        this.logger.error('[PDF] Error in async PDF generation:', err);
      });

      const created = await this.findOne(savedSO.id, tenantId);
      if (
        created.sales_order_type === 'POS' &&
        created.pos_stage === SalesOrderPosStage.Caja &&
        created.general_status === 'Surtida' &&
        created.payment_status === 'Pendiente'
      ) {
        this.posShiftsService.notifyCajaArrived({
          tenantId,
          branchId: created.billing_branch_id,
          id: created.id,
          kind: 'sale',
          folio: created.folio,
        });
      }
      return created;
    } catch (err) {
      await qr.rollbackTransaction();
      throw err;
    } finally {
      await qr.release();
    }
  }

  /**
   * Reemplaza el carrito de una OV POS reintegrada a ventas (inventario + totales).
   * Solo `pos_stage = ventas`.
   */
  async replacePosCart(
    orderId: string,
    dto: {
      line_items: CreateSalesOrderLineItemDto[];
      customer_id?: number;
      global_discount_id?: string | null;
      walk_in_name?: string | null;
      walk_in_rfc?: string | null;
      for_shipping?: boolean;
      notes?: string | null;
    },
    tenantId: string,
    userId: string,
    options?: { holdAvailable?: boolean },
  ): Promise<SalesOrder> {
    if (!dto.line_items?.length) {
      throw new BadRequestException('La orden debe tener al menos un producto');
    }
    await this.assertLineQuantities(tenantId, dto.line_items, true);

    const qr = this.dataSource.createQueryRunner();
    await qr.connect();
    await qr.startTransaction();

    try {
      const so = await qr.manager.findOne(SalesOrder, {
        where: { id: orderId, tenant_id: tenantId },
        relations: [
          'line_items',
          'line_items.batch_allocations',
          'warehouse',
        ],
      });
      if (!so) {
        throw new NotFoundException('Orden de venta no encontrada');
      }
      if (so.sales_order_type !== 'POS') {
        throw new BadRequestException('Solo se puede editar el carrito de una orden POS');
      }
      if (so.pos_stage !== SalesOrderPosStage.Ventas) {
        throw new BadRequestException(
          'La orden no está en ventas. Caja debe regresarla antes de editar productos.',
        );
      }
      if (so.payment_status !== 'Pendiente' || so.general_status === 'Cancelada') {
        throw new BadRequestException('La orden ya no se puede editar en ventas');
      }

      const previousStatus = so.general_status;
      const allocations = (so.line_items ?? []).flatMap(
        (line) => line.batch_allocations ?? [],
      );
      if (allocations.length) {
        await this.fulfillmentService.releaseAllocations(allocations, qr.manager);
      }

      // delete() en vez de remove(): TypeORM intenta SET NULL en sales_order_id (NOT NULL).
      if (so.line_items?.length) {
        const lineIds = so.line_items.map((line) => line.id);
        await qr.manager.delete(SalesOrderBatchAllocation, {
          sales_order_detail_id: In(lineIds),
        });
        await qr.manager.delete(SalesOrderDetail, { sales_order_id: so.id });
      }
      so.line_items = [];

      const customerId =
        dto.customer_id ??
        (await this.posShiftsService.resolveWalkInCustomerId(tenantId));
      const customer = await qr.manager.findOne(Customer, {
        where: { id: customerId, tenant_id: tenantId },
      });
      if (!customer) {
        throw new BadRequestException('Cliente no válido');
      }
      so.customer_id = customerId;

      const lineKinds = await this.loadProductKinds(
        qr,
        dto.line_items.map((item) => item.product_id),
      );
      const saleScope = resolveSaleScope(so.sale_scope, true, hasFreightLines(dto.line_items));
      this.assertLineItemsMatchSaleScope(dto.line_items, saleScope, lineKinds);

      const savedDetails = await this.insertSalesOrderLineItems(
        qr,
        so.id,
        dto.line_items,
        userId,
        tenantId,
        so.fiscal_configuration_id,
      );

      so.global_discount_id = dto.global_discount_id ?? null;
      so.updated_by = userId;
      const walkInTicket = isWalkInCustomer(customer)
        ? {
            walk_in_name: normalizeWalkInName(dto.walk_in_name),
            walk_in_rfc: normalizeWalkInRfc(dto.walk_in_rfc),
          }
        : { walk_in_name: null, walk_in_rfc: null };
      await qr.manager.update(
        SalesOrder,
        { id: so.id },
        {
          customer_id: customerId,
          sale_scope: saleScope,
          global_discount_id: so.global_discount_id,
          updated_by: userId,
          ...walkInTicket,
          ...(dto.for_shipping !== undefined ? { for_shipping: !!dto.for_shipping } : {}),
          ...(dto.notes !== undefined ? { notes: dto.notes?.trim() || null } : {}),
        },
      );
      await this.recomputeTotals(qr, so.id, tenantId, userId);

      if (options?.holdAvailable) {
        const fullyHeld = await this.holdAvailableLines(qr, so, savedDetails, userId);
        await qr.manager.update(
          SalesOrder,
          { id: so.id },
          { general_status: fullyHeld ? 'Surtida' : 'Creada', updated_by: userId },
        );
      } else {
        await this.fulfillOrderLines(
          qr,
          so.id,
          this.allocationScope(so),
          savedDetails,
          userId,
          undefined,
          true,
        );
        await qr.manager.update(
          SalesOrder,
          { id: so.id },
          { general_status: previousStatus, updated_by: userId },
        );
      }

      await qr.commitTransaction();
    } catch (err) {
      await qr.rollbackTransaction();
      throw err;
    } finally {
      await qr.release();
    }

    this.regenerateDocumentoOriginalPreservingLanguage(orderId, tenantId, userId).catch(
      (err) => {
        this.logger.error(
          '[PDF] Error regenerating DOCUMENTO_ORIGINAL after POS cart replace:',
          err,
        );
      },
    );

    return this.findOne(orderId, tenantId);
  }

  async findAll(
    tenantId: string,
    filters: QuerySalesOrderDto,
    options?: { includeStats?: boolean },
  ) {
    const { sort_by = 'created_at', sort_order = 'DESC' } = filters;
    const pageNum = Math.max(1, Math.trunc(Number(filters.page) || 1));
    const limitNum = Math.min(100, Math.max(1, Math.trunc(Number(filters.limit) || 20)));

    const qb = this.soRepo
      .createQueryBuilder('so')
      .where('so.tenant_id = :tenantId', { tenantId });
    this.applyListFilters(qb, filters);
    const statsPromise = options?.includeStats
      ? this.getListStats(tenantId, filters)
      : Promise.resolve(undefined);

    const total = Number(await qb.clone().getCount()) || 0;
    const totalPages = total > 0 ? Math.ceil(total / limitNum) : 0;

    const sortCol = sort_by === 'total' ? 'so.total' : sort_by === 'folio' ? 'so.folio' : 'so.created_at';
    const idRows = await qb
      .clone()
      .select('so.id', 'id')
      .orderBy(sortCol, sort_order)
      .addOrderBy('so.id', 'DESC')
      .offset((pageNum - 1) * limitNum)
      .limit(limitNum)
      .getRawMany<{ id?: string; so_id?: string }>();

    const ids: string[] = [];
    const seen = new Set<string>();
    for (const row of idRows) {
      const id = row.id ?? row.so_id;
      if (!id || seen.has(id)) continue;
      seen.add(id);
      ids.push(id);
    }

    let rows: SalesOrder[] = [];
    if (ids.length) {
      const loaded = await this.soRepo
        .createQueryBuilder('so')
        .leftJoinAndSelect('so.customer', 'customer')
        .leftJoinAndSelect('so.fiscal_configuration', 'fiscal_configuration')
        .leftJoinAndSelect('so.billing_branch', 'billing_branch')
        .leftJoinAndSelect('so.warehouse', 'warehouse')
        .where('so.tenant_id = :tenantId', { tenantId })
        .andWhere('so.id IN (:...ids)', { ids })
        .getMany();
      const byId = new Map(loaded.map((so) => [so.id, so]));
      rows = ids
        .map((id) => byId.get(id))
        .filter((so): so is SalesOrder => !!so);
    }

    const paymentByOrderId = await this.getPaymentDisplayByOrderIds(tenantId, rows);
    const orderIds = rows.map((so) => so.id);
    const downloadsByOrder = filters.with_downloads
      ? await this.loadOrderDownloads(tenantId, orderIds)
      : null;
    const invoiceByOrder = downloadsByOrder
      ? null
      : await this.loadOrderInvoiceShortcuts(tenantId, orderIds);

    const stats = await statsPromise;
    const { billing_before_departure } = await this.processRules.get(tenantId);
    const documentsByOrder = billing_before_departure
      ? await loadOrderDocuments(this.dataSource, tenantId, orderIds)
      : null;

    return {
      ...(stats ? { stats } : {}),
      data: rows.map((so) => {
        const paymentInfo = paymentByOrderId.get(so.id);
        const paymentDisplay =
          paymentInfo?.display ??
          buildSalesOrderPaymentDisplay({ isCredit: !!so.is_credit });
        const customerSummary = mapPosCustomer(so.customer);
        return {
          ...this.mapOrderLocation(so),
          customer_display_name:
            customerSummary?.display_name ?? formatCustomerDisplayName(so.customer),
          customer_summary: customerSummary,
          payment_method: paymentDisplay.payment_method,
          payment_method_label: paymentDisplay.payment_method_label,
          payment_breakdown_label: paymentDisplay.payment_breakdown_label,
          payment_display: paymentDisplay,
          collection_channel: paymentInfo?.collection_channel ?? null,
          collection_channel_label: paymentInfo?.collection_channel_label ?? null,
          ...(downloadsByOrder
            ? { downloads: downloadsByOrder.get(so.id) ?? emptyOrderDownloads() }
            : { invoice: invoiceByOrder?.get(so.id) ?? null }),
          ...(documentsByOrder ? { document_folios: (documentsByOrder.get(so.id) ?? []).map((item) => item.folio) } : {}),
        };
      }),
      total,
      page: pageNum,
      limit: limitNum,
      totalPages,
      hasNext: pageNum < totalPages,
      hasPrev: pageNum > 1,
    };
  }

  async getSalesTrend(tenantId: string, filters: QuerySalesOrderDto) {
    const windowFrom = new Date(rollingWindowStart().getTime() - 24 * 60 * 60 * 1000);
    const requestedFrom = filters.created_from ? new Date(filters.created_from) : null;
    const from =
      requestedFrom && !Number.isNaN(requestedFrom.getTime()) && requestedFrom > windowFrom
        ? requestedFrom
        : windowFrom;

    const qb = this.soRepo
      .createQueryBuilder('so')
      .select('so.created_at', 'created_at')
      .addSelect('so.total', 'total')
      .where('so.tenant_id = :tenantId', { tenantId });
    this.applyListFilters(qb, { ...filters, created_from: from.toISOString() });

    const rows = await qb.getRawMany<{ created_at: Date | string; total: number | string | null }>();
    return {
      currency: 'MXN',
      ...buildPurchaseTrend(rows),
    };
  }

  /** Tarjetas de operación: cuántas órdenes hay por atender con los filtros del listado. */
  async getOperationStats(tenantId: string, filters: QuerySalesOrderDto): Promise<SalesOrderOperationStats> {
    const query = this.soRepo.createQueryBuilder('so').where('so.tenant_id = :tenantId', { tenantId });
    this.applyListFilters(query, { ...filters, general_status: undefined, focus: undefined });
    const rows = await query
      .andWhere("so.general_status <> 'Cancelada'")
      .select('so.general_status', 'general_status')
      .addSelect('(so.expected_delivery_date = :today)', 'is_today')
      .addSelect('(so.expected_delivery_date < :today)', 'is_late')
      .addSelect('COUNT(so.id)', 'cnt')
      .setParameter('today', operationToday())
      .groupBy('so.general_status')
      .addGroupBy('is_today')
      .addGroupBy('is_late')
      .getRawMany<SalesOrderOperationRow>();
    return buildOperationStats(rows);
  }

  /** Conteo y monto de todo el filtro. Misma cifra que la columna Total (`so.total`). */
  private async getListStats(
    tenantId: string,
    filters: QuerySalesOrderDto,
  ): Promise<SalesOrderListStats> {
    const query = this.soRepo
      .createQueryBuilder('so')
      .where('so.tenant_id = :tenantId', { tenantId });
    this.applyListFilters(query, filters);

    const rows = await query
      .select("COALESCE(so.currency, 'MXN')", 'currency')
      .addSelect('so.general_status', 'general_status')
      .addSelect('so.payment_status', 'payment_status')
      .addSelect('COUNT(so.id)', 'cnt')
      .addSelect('COALESCE(SUM(so.total), 0)', 'amount')
      .groupBy("COALESCE(so.currency, 'MXN')")
      .addGroupBy('so.general_status')
      .addGroupBy('so.payment_status')
      .getRawMany<{
        currency: string | null;
        general_status: string | null;
        payment_status: string | null;
        cnt: string | number;
        amount: string | number;
      }>();

    return buildSalesOrderListStats(rows);
  }

  private applyListFilters(
    qb: SelectQueryBuilder<SalesOrder>,
    filters: QuerySalesOrderDto,
  ): void {
    const {
      search,
      general_status,
      payment_status,
      exclude_paid,
      has_advance,
      is_credit,
      sales_order_type,
      sale_scope,
      collection_channel,
      fiscal_configuration_id,
      billing_branch_id,
      customer_id,
      customer_razon,
      created_from,
      created_to,
      invoiced,
      with_ai,
      remission,
      document_kind,
      focus,
    } = filters;

    if (search) {
      // UUID (folio fiscal) completo o un pedazo: busca en la factura de la orden, la del
      // anticipo de su cotización y la factura global que la incluye. Solo si parece hex.
      const uuidTerm = search.trim();
      const uuidSql = /^[0-9a-f-]{6,36}$/i.test(uuidTerm)
        ? `
          OR EXISTS (
            SELECT 1 FROM electronic_invoices ei
            WHERE ei.tenant_id = so.tenant_id AND ei.uuid LIKE :uuidLike
              AND ((ei.source_module = 'sales_orders' AND ei.source_id = so.id)
                OR (ei.source_module = 'quotations' AND ei.source_id = so.converted_from_quotation_id))
          )
          OR EXISTS (
            SELECT 1 FROM global_invoice_orders gio
            INNER JOIN global_invoices gi ON gi.id = gio.global_invoice_id
            INNER JOIN electronic_invoices gei ON gei.id = gi.electronic_invoice_id
            WHERE gio.sales_order_id = so.id AND gei.uuid LIKE :uuidLike
          )
          OR EXISTS (
            SELECT 1 FROM electronic_invoice_orders eio
            INNER JOIN electronic_invoices rei ON rei.id = eio.electronic_invoice_id
            WHERE eio.sales_order_id = so.id AND rei.uuid LIKE :uuidLike
          )`
        : '';
      // «CR-201202»: folio de factura, remisión o notificación.
      const [, documentKind, documentNumber] = /^(RE|CN|CR|N)-?(\d{1,9})$/i.exec(uuidTerm) ?? [];
      const documentSql = documentKind
        ? ` OR EXISTS (SELECT 1 FROM order_documents od WHERE od.tenant_id = so.tenant_id AND od.sales_order_id = so.id
            AND od.kind = :odKind AND od.number = :odNumber)`
        : '';
      qb.leftJoin('so.customer', 'customer').andWhere(
        `(so.folio LIKE :s${uuidSql}${documentSql}
          OR so.walk_in_name LIKE :s
          OR so.walk_in_rfc LIKE :s
          OR so.walk_in_phone LIKE :s
          OR customer.name LIKE :s
          OR customer.lastname LIKE :s
          OR customer.company_name LIKE :s
          OR customer.fiscal_razon_social LIKE :s
          OR customer.fiscal_rfc LIKE :s
          OR customer.email LIKE :s
          OR customer.phone LIKE :s
          OR customer.additional_name LIKE :s
          OR customer.additional_phone LIKE :s
          OR CONCAT(customer.name, ' ', COALESCE(customer.lastname, '')) LIKE :s)`,
        { s: `%${search}%`, uuidLike: `%${uuidTerm}%`, odKind: documentKind?.toUpperCase(), odNumber: Number(documentNumber) || 0 },
      );
    }
    if (general_status?.length) {
      if (general_status.length === 1) {
        qb.andWhere('so.general_status = :general_status', {
          general_status: general_status[0],
        });
      } else {
        qb.andWhere('so.general_status IN (:...general_statuses)', {
          general_statuses: general_status,
        });
      }
    }
    if (payment_status) qb.andWhere('so.payment_status = :payment_status', { payment_status });
    if (exclude_paid) qb.andWhere("so.payment_status != 'Pagado'");
    if (has_advance) {
      qb.andWhere(
        `(so.advance_invoice_id IS NOT NULL OR EXISTS (
          SELECT 1 FROM inv_s_quotations adv_q
          WHERE adv_q.id = so.converted_from_quotation_id
            AND adv_q.tenant_id = so.tenant_id
            AND COALESCE(adv_q.advance_requested_total, 0) > 0.009
        ))`,
      );
    }
    if (typeof is_credit === 'boolean') {
      qb.andWhere('so.is_credit = :is_credit', { is_credit });
    }
    if (sales_order_type) qb.andWhere('so.sales_order_type = :sales_order_type', { sales_order_type });
    if (sale_scope) qb.andWhere('so.sale_scope = :sale_scope', { sale_scope });
    applySalesOrderCollectionChannelFilter(qb, 'so', collection_channel);
    if (fiscal_configuration_id) {
      qb.andWhere('so.fiscal_configuration_id = :fiscal_configuration_id', {
        fiscal_configuration_id,
      });
    }
    if (billing_branch_id) {
      qb.leftJoin('so.warehouse', 'warehouse').andWhere(
        '(so.billing_branch_id = :billing_branch_id OR (so.billing_branch_id IS NULL AND warehouse.billing_branch_id = :billing_branch_id))',
        { billing_branch_id },
      );
    }
    if (typeof invoiced === 'boolean') {
      qb.andWhere(
        `${invoiced ? '' : 'NOT '}(EXISTS (
          SELECT 1 FROM electronic_invoices inv_f
          WHERE inv_f.tenant_id = so.tenant_id AND inv_f.source_module = 'sales_orders' AND inv_f.source_id = so.id
            AND inv_f.tipo_comprobante = 'I' AND inv_f.${LIVE_INVOICE_SQL.replace('COALESCE(sat_status', 'COALESCE(inv_f.sat_status')}
        ) OR EXISTS (
          SELECT 1 FROM electronic_invoice_orders eio_f
          INNER JOIN electronic_invoices inv_f ON inv_f.id = eio_f.electronic_invoice_id
          WHERE eio_f.tenant_id = so.tenant_id AND eio_f.sales_order_id = so.id AND inv_f.${LIVE_INVOICE_SQL.replace('COALESCE(sat_status', 'COALESCE(inv_f.sat_status')}
        ) OR EXISTS (
          SELECT 1 FROM global_invoice_orders gio_f
          INNER JOIN global_invoices gi_f ON gi_f.id = gio_f.global_invoice_id AND gi_f.status IN ('pending', 'active')
          WHERE gio_f.sales_order_id = so.id
        ))`,
      );
    }
    if (remission) {
      qb.andWhere(
        'so.customer_id IN (SELECT rc.id FROM customers rc WHERE rc.tenant_id = so.tenant_id AND rc.uses_remissions = 1)',
      );
    }
    if (document_kind) {
      qb.andWhere(
        `EXISTS (SELECT 1 FROM order_documents od LEFT JOIN electronic_invoices odi ON odi.id = od.electronic_invoice_id
          WHERE od.tenant_id = so.tenant_id AND od.sales_order_id = so.id AND od.kind = :document_kind AND od.cancelled_at IS NULL
            AND (odi.id IS NULL OR (odi.stamp_status IN ('stamped', 'cancel_pending', 'cancel_error') AND COALESCE(odi.sat_status, '') <> 'Cancelado')))`,
        { document_kind },
      );
    }
    if (typeof with_ai === 'boolean') qb.andWhere('so.created_with_ai = :with_ai', { with_ai });
    if (focus) {
      const condition = salesOrderFocusFilter(focus, operationToday());
      qb.andWhere(condition.sql, condition.params);
    }
    if (customer_id) qb.andWhere('so.customer_id = :customer_id', { customer_id });
    if (customer_razon?.trim()) {
      qb.andWhere(
        'so.customer_id IN (SELECT zc.id FROM customers zc WHERE zc.tenant_id = so.tenant_id AND TRIM(zc.fiscal_razon_social) = :customer_razon)',
        { customer_razon: customer_razon.trim() },
      );
    }
    if (created_from) qb.andWhere('so.created_at >= :created_from', { created_from: new Date(created_from) });
    if (created_to) qb.andWhere('so.created_at <= :created_to', { created_to: new Date(created_to) });
  }

  private async loadOrderInvoiceShortcuts(
    tenantId: string,
    orderIds: string[],
  ): Promise<Map<string, OrderDownloads['invoice']>> {
    if (!orderIds.length) return new Map();
    const links = await loadGroupedInvoiceLinks(this.dataSource.manager, tenantId, orderIds);
    const found = await this.dataSource.getRepository(ElectronicInvoice).find({
      where: [
        { tenant_id: tenantId, source_module: 'sales_orders', source_id: In(orderIds) },
        ...(links.length ? [{ tenant_id: tenantId, id: In(links.map((link) => link.electronic_invoice_id)) }] : []),
      ],
      select: [
          'id',
          'source_id',
          'uuid',
          'rfc_emisor',
          'series',
          'folio',
          'tipo_comprobante',
          'rfc_receptor',
          'receptor_nombre',
          'total',
          'currency',
          'stamp_status',
          'sat_status',
          'stamped_at',
          'updated_at',
          'sat_last_sync_at',
          'created_at',
        ],
    });
    const invoices = spreadGroupedInvoices(found, links, orderIds);
    const built = buildOrderDownloads(orderIds, invoices, []);
    const shortcuts = new Map<string, OrderDownloads['invoice']>();
    for (const orderId of orderIds) {
      shortcuts.set(orderId, built.get(orderId)?.invoice ?? null);
    }
    return shortcuts;
  }

  private async loadOrderDownloads(
    tenantId: string,
    orderIds: string[],
  ): Promise<
    Map<
      string,
      {
        invoice: OrderDownloads['invoice'];
        ticket: { id: string; file_name: string } | null;
        order_document: {
          id: string;
          file_name: string;
          kind: 'original' | 'delivery';
          url: string | null;
        } | null;
      }
    >
  > {
    if (!orderIds.length) return new Map();
    const links = await loadGroupedInvoiceLinks(this.dataSource.manager, tenantId, orderIds);
    const found = await this.dataSource.getRepository(ElectronicInvoice).find({
      where: [
        { tenant_id: tenantId, source_module: 'sales_orders', source_id: In(orderIds) },
        ...(links.length ? [{ tenant_id: tenantId, id: In(links.map((link) => link.electronic_invoice_id)) }] : []),
      ],
      select: [
          'id',
          'source_id',
          'uuid',
          'rfc_emisor',
          'series',
          'folio',
          'tipo_comprobante',
          'rfc_receptor',
          'receptor_nombre',
          'total',
          'currency',
          'stamp_status',
          'sat_status',
          'stamped_at',
          'updated_at',
          'sat_last_sync_at',
          'created_at',
        ],
    });
    const invoices = spreadGroupedInvoices(found, links, orderIds);
    const documents = await this.dataSource
      .getRepository(SalesOrderDocument)
      .createQueryBuilder('doc')
      .innerJoin('doc.document_type', 'docType')
      .select('doc.id', 'id')
      .addSelect('doc.sales_order_id', 'sales_order_id')
      .addSelect('doc.file_name', 'file_name')
      .addSelect('doc.file_path', 'file_path')
      .addSelect('doc.created_at', 'created_at')
      .addSelect('docType.name', 'type_name')
      .where('doc.sales_order_id IN (:...orderIds)', { orderIds })
      .getRawMany<OrderDownloadDocumentRow>();

    const built = buildOrderDownloads(orderIds, invoices, documents);
    const signed = new Map<
      string,
      {
        invoice: OrderDownloads['invoice'];
        ticket: { id: string; file_name: string } | null;
        order_document: {
          id: string;
          file_name: string;
          kind: 'original' | 'delivery';
          url: string | null;
        } | null;
      }
    >();
    await Promise.all(
      orderIds.map(async (orderId) => {
        const downloads = built.get(orderId) ?? emptyOrderDownloads();
        const orderDocument = downloads.order_document;
        const orderKind: 'original' | 'delivery' =
          orderDocument?.kind === 'delivery' ? 'delivery' : 'original';
        let url: string | null = null;
        if (orderDocument?.file_path && orderDocument.kind !== 'ticket') {
          try {
            url = await this.s3Service.getSignedUrl(orderDocument.file_path, 900);
          } catch {
            url = null;
          }
        }
        signed.set(orderId, {
          invoice: downloads.invoice,
          ticket: downloads.ticket
            ? { id: downloads.ticket.id, file_name: downloads.ticket.file_name }
            : null,
          order_document:
            orderDocument && orderDocument.kind !== 'ticket'
              ? {
                  id: orderDocument.id,
                  file_name: orderDocument.file_name,
                  kind: orderKind,
                  url,
                }
              : null,
        });
      }),
    );
    return signed;
  }

  async placeAdvanceDifferenceInCaja(
    id: string,
    tenantId: string,
    userId: string,
  ): Promise<void> {
    await this.soRepo.update(
      { id, tenant_id: tenantId },
      {
        pos_stage: SalesOrderPosStage.Caja,
        general_status: 'Surtida',
        payment_status: 'Pendiente',
        updated_by: userId,
      },
    );
    const order = await this.soRepo.findOne({ where: { id, tenant_id: tenantId } });
    if (order) {
      this.posShiftsService.notifyCajaArrived({
        tenantId,
        branchId: order.billing_branch_id,
        id: order.id,
        kind: 'sale',
        folio: order.folio,
      });
    }
  }

  async linkConvertedFromQuotation(
    salesOrderId: string,
    quotationId: string,
    tenantId: string,
  ): Promise<void> {
    await this.soRepo.update(
      { id: salesOrderId, tenant_id: tenantId },
      { converted_from_quotation_id: quotationId },
    );
  }

  async findOne(id: string, tenantId: string): Promise<SalesOrder> {
    const so = await this.soRepo.findOne({
      where: { id, tenant_id: tenantId },
      relations: [
        'customer', 'billing_branch', 'warehouse', 'warehouse.billing_branch', 'fiscal_configuration',
        'seller_user', 'assigned_seller_user', 'terminal_user', 'collected_by_user', 'corroborator',
        'line_items', 'line_items.product', 'line_items.product_uom', 'line_items.product_uom.uom',
        'line_items.product_discount',
        'global_discount',
        'line_items.base_uom',
        'line_items.batch_allocations', 'line_items.batch_allocations.inventory_batch',
      ],
    });
    if (!so) throw new NotFoundException(`Sales order not found: ${id}`);
    return so;
  }

  async findOneDetail(id: string, tenantId: string) {
    const so = await this.findOne(id, tenantId);
    const posCollection = await this.posCollectionRepo.findOne({
      where: { sales_order_id: id, tenant_id: tenantId },
      relations: ['customer', 'collected_by_user'],
    });

    if (posCollection && so.customer_id !== posCollection.customer_id) {
      await this.soRepo.update(
        { id: so.id, tenant_id: tenantId },
        { customer_id: posCollection.customer_id },
      );
      so.customer_id = posCollection.customer_id;
      so.customer = posCollection.customer ?? so.customer;
    }

    const customerSummary = mapPosCustomer(so.customer);
    const appliedLineDiscounts = mapAppliedLineDiscountsFromOrder(so);
    const discountSummary = mapOrderDiscountSummary(so);
    const paymentData = await this.getPaymentsForOrder(so);
    const paymentDisplay = buildSalesOrderPaymentDisplay({
      collection: posCollection,
      payments: paymentData.payments,
      isCredit: !!so.is_credit,
    });
    const collectionChannel = resolveSalesOrderCollectionChannel({
      hasPosCollection: !!posCollection,
      paymentSources: paymentData.payments.map((payment) => payment.source),
      inferredPosCollection:
        so.sales_order_type === 'POS' && !!so.collected_by_user_id,
    });
    const cancelBlockedReason = await this.getCancelBlockedReason(so, tenantId);
    const collectionActions = await this.collectionActions(so, tenantId);
    const advance = await this.describeAdvance(so, tenantId);
    const rules = await this.loadRules(tenantId);
    const controlDesk = await this.warehouseControlService.getSalesOrderSummary(
      so.id,
      tenantId,
    );
    const header = {
      ...this.mapOrderLocation(so),
      public_invoice_code: so.public_invoice_code ?? null,
      self_invoice_url: so.public_invoice_code
        ? buildSelfInvoicePortalUrl(so.public_invoice_code, so.customer?.email)
        : null,
      customer_display_name: customerSummary?.display_name ?? formatCustomerDisplayName(so.customer),
      customer_summary: customerSummary,
      seller_user: mapPosUser(so.seller_user),
      assigned_seller_user: mapPosUser(so.assigned_seller_user),
      terminal_user: mapPosUser(so.terminal_user),
      collected_by_user: mapPosUser(so.collected_by_user),
      corroborated_by_user: mapPosUser(so.corroborator),
      pos_collection: posCollection ? mapPosSaleCollection(posCollection) : null,
      payment_method: paymentDisplay.payment_method,
      payment_method_label: paymentDisplay.payment_method_label,
      payment_breakdown_label: paymentDisplay.payment_breakdown_label,
      payment_display: paymentDisplay,
      collection_channel: collectionChannel.collection_channel,
      collection_channel_label: collectionChannel.collection_channel_label,
      payments: paymentData.payments,
      payments_summary: paymentData.summary,
      applied_line_discounts: appliedLineDiscounts,
      applied_global_discount: discountSummary.global_discount,
      applied_discounts: appliedLineDiscounts,
      discount_summary: discountSummary,
      can_cancel: cancelBlockedReason === null,
      cancel_blocked_reason: cancelBlockedReason,
      can_send_to_collection: collectionActions.canSend,
      can_withdraw_from_collection: collectionActions.canWithdraw,
      collection_send_blocked_reason: collectionActions.sendBlockedReason,
      collection_withdraw_blocked_reason: collectionActions.withdrawBlockedReason,
      advance_invoicing_enabled: advance.enabled,
      // Anticipos solo en POS: la orden no timbra ni aplica anticipos desde su detalle.
      advances_pos_only: isAdvancesPosOnly(so.fiscal_configuration),
      can_stamp_advance: advance.canStamp && !isAdvancesPosOnly(so.fiscal_configuration),
      can_apply_advance: advance.canApply && !isAdvancesPosOnly(so.fiscal_configuration),
      advance_invoice: advance.summary,
      can_edit_lines:
        this.resolveCanEditLines(so.general_status, controlDesk, rules.full_edit) &&
        !advance.summary &&
        !(await this.dataSource.manager.count(SalesOrderRedelivery, { where: { sales_order_id: so.id } })),
      // La pantalla abre la ventana completa para modificar y ofrece cambiar la hora de entrega.
      full_edit: rules.full_edit,
      control_desk: controlDesk,
    };

    return {
      header,
      sales_order: {
        ...so,
        line_items: (so.line_items ?? []).map(mapLineItemWithDiscount),
      },
      pos_collection: header.pos_collection,
      payment_display: paymentDisplay,
      payments: paymentData.payments,
      payments_summary: paymentData.summary,
      applied_line_discounts: appliedLineDiscounts,
      applied_global_discount: discountSummary.global_discount,
      applied_discounts: appliedLineDiscounts,
      discount_summary: discountSummary,
    };
  }

  async getPayments(id: string, tenantId: string) {
    const order = await this.findOne(id, tenantId);
    return this.getPaymentsForOrder(order);
  }

  /**
   * Registra un pago en la orden (detalle OV o cobranza POS).
   * Actualiza payment_status a Pagado cuando el saldo queda en 0.
   */
  async createPayment(
    salesOrderId: string,
    dto: CreateSalesOrderPaymentDto,
    tenantId: string,
    userId: string,
    source: 'manual' | 'pos_cobranza' = 'manual',
  ) {
    const order = await this.findOne(salesOrderId, tenantId);

    if (order.general_status === 'Cancelada') {
      throw new BadRequestException('No se pueden registrar pagos en una orden cancelada');
    }

    if (order.payment_status === 'Pagado') {
      throw new BadRequestException('La orden ya está pagada');
    }

    if (dto.payment_method === PosSalePaymentMethod.CREDIT) {
      throw new BadRequestException(
        'El crédito solo se registra desde cobranza POS',
      );
    }

    if (
      dto.payment_method === PosSalePaymentMethod.TRANSFER &&
      !dto.reference_number?.trim()
    ) {
      throw new BadRequestException('reference_number es obligatorio para transferencia');
    }

    if (
      dto.payment_method === PosSalePaymentMethod.CHECK &&
      !dto.reference_number?.trim()
    ) {
      throw new BadRequestException('reference_number es obligatorio para cheque');
    }

    const existing = await this.paymentRepo.find({
      where: { sales_order_id: salesOrderId, tenant_id: tenantId },
    });
    const creditNotesTotal = await this.vigenteCreditNotesTotal(order);
    const currentSummary = this.buildPaymentSummary(order, existing, creditNotesTotal);

    const received =
      source === 'manual' && (await this.usesPaymentDayRate(tenantId))
        ? await this.convertReceived(order, dto, currentSummary.amount_pending)
        : null;
    if (!received && dto.amount > currentSummary.amount_pending + 0.001) {
      throw new BadRequestException(
        `El monto excede el saldo pendiente (${currentSummary.amount_pending.toFixed(2)} ${currentSummary.currency})`,
      );
    }

    const payment = this.paymentRepo.create({
      id: uuidv4(),
      tenant_id: tenantId,
      sales_order_id: salesOrderId,
      payment_date: new Date(dto.payment_date),
      amount: dto.amount,
      currency: dto.currency ?? 'MXN',
      ...received,
      payment_method: dto.payment_method,
      reference_number: dto.reference_number?.trim() || null,
      notes: dto.notes?.trim() || null,
      source,
      created_by: userId,
    });

    await this.paymentRepo.save(payment);
    await this.captureDebtQuietly(
      this.debtLedger.capturePayment({
        tenantId,
        salesOrderId,
        paymentId: payment.id,
        userId,
        source,
      }),
      `abono ${payment.id}`,
    );

    const updatedPayments = [...existing, payment];
    const summary = this.buildPaymentSummary(order, updatedPayments, creditNotesTotal);
    order.payment_status = summary.payment_status;
    order.updated_by = userId;
    if (summary.payment_status === 'Pagado' && source === 'manual') {
      order.collected_by_user_id = userId;
    }
    await this.soRepo.save(order);

    const mapped = await this.mapPaymentWithDocuments(payment);
    return { payment: mapped, summary };
  }

  /** Mismo submódulo que «Cobrar créditos» en Caja: los dos lugares convierten igual. */
  private usesPaymentDayRate(tenantId: string): Promise<boolean> {
    return isSubmoduleEnabled((sql, params) => this.dataSource.query(sql, params), tenantId, POS_CREDIT_PAYMENTS_SUBMODULE);
  }

  /** Tipo de cambio de la deuda (factura u orden) y del día del pago. */
  private async paymentRates(order: SalesOrder, date?: string) {
    const [daily, invoices] = await Promise.all([
      this.exchangeRateService.getDailyRate(order.tenant_id, date),
      this.electronicInvoiceService.findBySource(order.tenant_id, 'sales_orders', order.id),
    ]);
    const today = Number(daily?.exchange_rate) || null;
    const rated = invoices.map((invoice) => ({
      tipo_comprobante: invoice.tipo_comprobante,
      invoice_role: invoice.invoice_role,
      stamp_status: invoice.stamp_status,
      sat_status: invoice.sat_status,
      currency: invoice.currency,
      rate_attribute: /TipoCambio="[0-9.]+"/.exec(invoice.xml_stamped ?? '')?.[0] ?? null,
    }));
    return {
      today,
      debtRate: usdDebtRate(rated, order),
      usdDebt: usdDebtRates(rated, order, today),
      rate: orderPaymentRate(order, today),
    };
  }

  /** Cuánto se debe el día del pago, en pesos y en dólares. `enabled` en false: se captura como siempre. */
  async getPaymentQuote(id: string, tenantId: string, date?: string) {
    const order = await this.findOne(id, tenantId);
    if (!(await this.usesPaymentDayRate(tenantId))) return { enabled: false as const };
    const [rates, payments, notes] = await Promise.all([
      this.paymentRates(order, date),
      this.paymentRepo.find({ where: { sales_order_id: id, tenant_id: tenantId } }),
      this.vigenteCreditNotesTotal(order),
    ]);
    const pending = this.buildPaymentSummary(order, payments, notes).amount_pending;
    const rate = rates.usdDebt?.invoice ?? rates.rate;
    return {
      enabled: true as const,
      usd_debt: rates.debtRate != null,
      debt_rate: rates.debtRate,
      exchange_rate: rates.today,
      pending_mxn: rates.usdDebt ? pendingToday(pending, rates.usdDebt) : pending,
      pending_usd: rates.today && rate ? pendingInUsd(pending, rate) : null,
    };
  }

  /** Pasa lo recibido a pesos del saldo de la orden, con el tipo de cambio del día del pago. */
  private async convertReceived(order: SalesOrder, dto: CreateSalesOrderPaymentDto, pending: number) {
    const currency = dto.currency ?? 'MXN';
    const { today, debtRate, usdDebt, rate } = await this.paymentRates(order, dto.payment_date);
    const converts = currency === 'USD' || debtRate != null;
    if (converts && !today) {
      throw new BadRequestException('No hay tipo de cambio para la fecha del pago.');
    }
    const amount = appliedToBalance(dto.amount, currency, pending, usdDebt, rate);
    if (amount == null || amount <= 0) {
      const due =
        currency === 'USD' && rate
          ? `USD ${pendingInUsd(pending, usdDebt?.invoice ?? rate).toFixed(2)}`
          : `$${(usdDebt ? pendingToday(pending, usdDebt) : pending).toFixed(2)}`;
      throw new BadRequestException(`El monto excede el saldo pendiente (${due})`);
    }
    return {
      amount,
      currency: 'MXN',
      received_currency: currency,
      received_amount: dto.amount,
      exchange_rate: converts ? today : null,
    };
  }

  /**
   * Cobro mixto de POS: un pago por medio, en el orden en que se capturó.
   * La suma cubre el saldo que se estaba cobrando.
   */
  async createPosTenderPayments(
    salesOrderId: string,
    lines: Array<{
      method: PosSalePaymentMethod;
      amount: number;
      reference: string | null;
      notes: string | null;
    }>,
    paymentDate: string,
    tenantId: string,
    userId: string,
  ) {
    if (lines.length < 2) {
      throw new BadRequestException('El cobro mixto necesita al menos dos pagos');
    }

    const order = await this.findOne(salesOrderId, tenantId);
    if (order.general_status === 'Cancelada') {
      throw new BadRequestException('No se pueden registrar pagos en una orden cancelada');
    }
    if (order.payment_status === 'Pagado') {
      throw new BadRequestException('La orden ya está pagada');
    }

    for (const line of lines) {
      if (
        line.method === PosSalePaymentMethod.MIXED ||
        line.method === PosSalePaymentMethod.CREDIT
      ) {
        throw new BadRequestException(
          'Cada pago del cobro debe ser efectivo, tarjeta, transferencia o cheque',
        );
      }
      if (line.method === PosSalePaymentMethod.TRANSFER && !line.reference?.trim()) {
        throw new BadRequestException('reference_number es obligatorio para transferencia');
      }
      if (line.method === PosSalePaymentMethod.CHECK && !line.reference?.trim()) {
        throw new BadRequestException('reference_number es obligatorio para cheque');
      }
    }

    const existing = await this.paymentRepo.find({
      where: { sales_order_id: salesOrderId, tenant_id: tenantId },
    });
    const creditNotesTotal = await this.vigenteCreditNotesTotal(order);
    const currentSummary = this.buildPaymentSummary(order, existing, creditNotesTotal);
    const incoming = Number(lines.reduce((sum, line) => sum + Number(line.amount || 0), 0).toFixed(2));
    if (incoming > currentSummary.amount_pending + 0.001) {
      throw new BadRequestException(
        `El monto excede el saldo pendiente (${currentSummary.amount_pending.toFixed(2)} ${currentSummary.currency})`,
      );
    }

    const capturedAt = new Date();
    const created = lines.map((line, index) =>
      this.paymentRepo.create({
        id: uuidv4(),
        tenant_id: tenantId,
        sales_order_id: salesOrderId,
        payment_date: new Date(paymentDate),
        amount: line.amount,
        currency: 'MXN',
        payment_method: line.method,
        reference_number: line.reference?.trim() || null,
        notes: line.notes?.trim() || null,
        source: 'pos_cobranza',
        created_by: userId,
        created_at: new Date(capturedAt.getTime() + index * 1000),
      }),
    );
    await this.paymentRepo.save(created);
    for (const payment of created) {
      await this.paymentRepo.query(
        `UPDATE inv_s_sales_order_payments SET created_at = ? WHERE id = ?`,
        [payment.created_at, payment.id],
      );
      await this.captureDebtQuietly(
        this.debtLedger.capturePayment({
          tenantId,
          salesOrderId,
          paymentId: payment.id,
          userId,
          source: 'pos_cobranza',
        }),
        `abono ${payment.id}`,
      );
    }

    const summary = this.buildPaymentSummary(order, [...existing, ...created], creditNotesTotal);
    order.payment_status = summary.payment_status;
    order.updated_by = userId;
    await this.soRepo.save(order);
    return summary;
  }

  async deletePayment(
    salesOrderId: string,
    paymentId: string,
    tenantId: string,
    userId: string,
  ) {
    const order = await this.findOne(salesOrderId, tenantId);

    const payment = await this.paymentRepo.findOne({
      where: { id: paymentId, sales_order_id: salesOrderId, tenant_id: tenantId },
      relations: ['documents'],
    });

    if (!payment) {
      throw new NotFoundException(`Pago no encontrado: ${paymentId}`);
    }

    if (payment.source === 'pos_cobranza' || payment.source === 'advance') {
      throw new BadRequestException(
        payment.source === 'advance'
          ? 'El anticipo se reversa cancelando la factura, mientras el corte siga abierto'
          : 'No se puede eliminar un pago registrado desde cobranza POS',
      );
    }

    const complement = await liveComplementFolio(this.dataSource.manager, tenantId, {
      payment_id: payment.id,
      sales_order_id: salesOrderId,
    });
    if (complement) {
      throw new BadRequestException(`Este pago tiene el complemento ${complement}. Cancela primero el complemento.`);
    }

    for (const doc of payment.documents ?? []) {
      try {
        await this.s3Service.deleteFile(doc.s3_key);
      } catch {
        /* ignore S3 cleanup errors */
      }
    }

    await this.captureDebtQuietly(
      this.debtLedger.capturePaymentReversal({
        tenantId,
        paymentId,
        userId,
      }),
      `reversa ${paymentId}`,
    );
    await this.paymentRepo.remove(payment);

    const paymentData = await this.getPaymentsForOrder(order);
    order.payment_status = paymentData.summary.payment_status;
    order.updated_by = userId;
    if (paymentData.summary.payment_status === 'Pendiente') {
      order.collected_by_user_id = null;
    }
    await this.soRepo.save(order);

    return { success: true as const, id: paymentId, summary: paymentData.summary };
  }

  async uploadPaymentDocument(
    salesOrderId: string,
    paymentId: string,
    tenantId: string,
    userId: string,
    file: { buffer: Buffer; originalname: string; mimetype: string; size: number },
    notes?: string,
  ) {
    await this.findOne(salesOrderId, tenantId);

    const payment = await this.paymentRepo.findOne({
      where: { id: paymentId, sales_order_id: salesOrderId, tenant_id: tenantId },
    });
    if (!payment) {
      throw new NotFoundException(`Pago no encontrado: ${paymentId}`);
    }

    const s3Key = await this.s3Service.uploadEntityFile(
      tenantId,
      'sales-order-payments',
      paymentId,
      'comprobantes',
      file.buffer,
      file.originalname,
      file.mimetype,
    );

    const document = this.paymentDocumentRepo.create({
      id: uuidv4(),
      tenant_id: tenantId,
      payment_id: paymentId,
      file_name: file.originalname,
      s3_key: s3Key,
      mime_type: file.mimetype,
      file_size: file.size,
      notes: notes?.trim() || null,
      uploaded_by: userId,
    });

    await this.paymentDocumentRepo.save(document);
    return this.mapPaymentDocument(document);
  }

  async getPaymentDocuments(salesOrderId: string, paymentId: string, tenantId: string) {
    await this.findOne(salesOrderId, tenantId);

    const payment = await this.paymentRepo.findOne({
      where: { id: paymentId, sales_order_id: salesOrderId, tenant_id: tenantId },
    });
    if (!payment) {
      throw new NotFoundException(`Pago no encontrado: ${paymentId}`);
    }

    const docs = await this.paymentDocumentRepo.find({
      where: { payment_id: paymentId, tenant_id: tenantId },
      order: { created_at: 'DESC' },
    });

    return Promise.all(docs.map((doc) => this.mapPaymentDocument(doc)));
  }

  async deletePaymentDocument(
    salesOrderId: string,
    paymentId: string,
    documentId: string,
    tenantId: string,
  ) {
    await this.findOne(salesOrderId, tenantId);

    const doc = await this.paymentDocumentRepo.findOne({
      where: {
        id: documentId,
        payment_id: paymentId,
        tenant_id: tenantId,
      },
      relations: ['payment'],
    });

    if (!doc || doc.payment?.sales_order_id !== salesOrderId) {
      throw new NotFoundException('Documento de pago no encontrado');
    }

    try {
      await this.s3Service.deleteFile(doc.s3_key);
    } catch {
      /* ignore */
    }

    await this.paymentDocumentRepo.remove(doc);
    return { success: true as const, id: documentId };
  }

  /** Saldo pendiente de una orden (para cobranza POS). */
  async getAmountPending(salesOrderId: string, tenantId: string): Promise<number> {
    const order = await this.soRepo.findOne({
      where: { id: salesOrderId, tenant_id: tenantId },
      select: ['id', 'total'],
    });
    if (!order) {
      throw new NotFoundException(`Sales order not found: ${salesOrderId}`);
    }
    const pendingByOrder = await this.getAmountPendingMap([order], tenantId);
    return pendingByOrder.get(order.id) ?? Number(order.total || 0);
  }

  async getAmountPendingMap(
    orders: Array<{ id: string; total: number | string }>,
    tenantId: string,
  ): Promise<Map<string, number>> {
    const pendingByOrder = new Map<string, number>();
    if (orders.length === 0) {
      return pendingByOrder;
    }

    const paidRows: Array<{ sales_order_id: string; paid: string }> =
      await this.paymentRepo
        .createQueryBuilder('p')
        .select('p.sales_order_id', 'sales_order_id')
        .addSelect('COALESCE(SUM(p.amount), 0)', 'paid')
        .where('p.tenant_id = :tenantId', { tenantId })
        .andWhere('p.sales_order_id IN (:...ids)', {
          ids: orders.map((order) => order.id),
        })
        .groupBy('p.sales_order_id')
        .getRawMany();

    const paidByOrder = new Map(
      paidRows.map((row) => [row.sales_order_id, Number(row.paid)]),
    );

    for (const order of orders) {
      const total = Number(order.total || 0);
      const paid = paidByOrder.get(order.id) ?? 0;
      pendingByOrder.set(
        order.id,
        Math.max(Number((total - paid).toFixed(2)), 0),
      );
    }

    return pendingByOrder;
  }

  private async getPaymentDisplayByOrderIds(
    tenantId: string,
    orders: Array<
      Pick<SalesOrder, 'id' | 'sales_order_type' | 'collected_by_user_id' | 'is_credit'>
    >,
  ) {
    const displayByOrder = new Map<
      string,
      {
        display: ReturnType<typeof buildSalesOrderPaymentDisplay>;
        collection_channel: ReturnType<
          typeof resolveSalesOrderCollectionChannel
        >['collection_channel'];
        collection_channel_label: string | null;
      }
    >();
    if (orders.length === 0) return displayByOrder;

    const orderIds = orders.map((order) => order.id);
    const collections = await this.posCollectionRepo.find({
      where: { tenant_id: tenantId, sales_order_id: In(orderIds) },
    });
    const payments = await this.paymentRepo.find({
      where: { tenant_id: tenantId, sales_order_id: In(orderIds) },
      select: ['id', 'sales_order_id', 'payment_method', 'amount', 'currency', 'source'],
    });

    const collectionByOrder = new Map(collections.map((row) => [row.sales_order_id, row]));
    const paymentsByOrder = new Map<string, typeof payments>();
    for (const payment of payments) {
      const list = paymentsByOrder.get(payment.sales_order_id) ?? [];
      list.push(payment);
      paymentsByOrder.set(payment.sales_order_id, list);
    }
    const channelByOrder = mapCollectionChannelByOrderId(orders, collections, payments);

    for (const order of orders) {
      const channel = channelByOrder.get(order.id) ?? {
        collection_channel: null,
        collection_channel_label: null,
      };
      displayByOrder.set(order.id, {
        display: buildSalesOrderPaymentDisplay({
          collection: collectionByOrder.get(order.id),
          payments: paymentsByOrder.get(order.id),
          isCredit: !!order.is_credit,
        }),
        collection_channel: channel.collection_channel,
        collection_channel_label: channel.collection_channel_label,
      });
    }

    return displayByOrder;
  }

  private async getPaymentsForOrder(order: SalesOrder) {
    const payments = await this.paymentRepo.find({
      where: { sales_order_id: order.id, tenant_id: order.tenant_id },
      relations: ['documents', 'creator'],
      order: { payment_date: 'ASC', created_at: 'ASC' },
    });

    const mapped = await Promise.all(payments.map((p) => this.mapPaymentWithDocuments(p)));
    const creditNotesTotal = await this.vigenteCreditNotesTotal(order);
    return {
      payments: mapped,
      summary: this.buildPaymentSummary(order, payments, creditNotesTotal),
    };
  }

  private async assertPosSellerUser(
    userId: string,
    tenantId: string,
    notFoundMessage: string,
  ): Promise<User> {
    const user = await this.userRepo.findOne({
      where: { id: userId, tenant_id: tenantId },
    });

    if (!user) {
      throw new BadRequestException(notFoundMessage);
    }

    if (user.pos_user_code == null) {
      throw new BadRequestException('El vendedor debe tener un código POS');
    }

    return user;
  }

  private async resolveAssignedSellerUserId(
    tenantId: string,
    customerId: number,
    sellerUserId: string,
    explicitAssignedSellerId?: string,
    options?: { allowWithoutPosCode?: boolean },
  ): Promise<string> {
    if (explicitAssignedSellerId) {
      if (options?.allowWithoutPosCode) {
        const explicit = await this.userRepo.findOne({
          where: { id: explicitAssignedSellerId, tenant_id: tenantId },
          select: ['id'],
        });
        if (!explicit) {
          throw new BadRequestException('Comisionado no válido');
        }
        return explicit.id;
      }
      const explicit = await this.assertPosSellerUser(
        explicitAssignedSellerId,
        tenantId,
        'Comisionado no válido',
      );
      return explicit.id;
    }

    const customer = await this.customerRepo.findOne({
      where: { id: customerId, tenant_id: tenantId },
      select: ['id', 'assigned_seller_user_id'],
    });

    if (customer?.assigned_seller_user_id) {
      const assigned = await this.userRepo.findOne({
        where: { id: customer.assigned_seller_user_id, tenant_id: tenantId },
        select: ['id', 'pos_user_code'],
      });
      if (assigned?.pos_user_code != null) {
        return assigned.id;
      }
    }

    return sellerUserId;
  }

  private mapOrderLocation(so: SalesOrder) {
    const branch = so.billing_branch ?? so.warehouse?.billing_branch ?? null;
    const fiscal = so.fiscal_configuration ?? null;
    const { warehouse: _warehouse, ...rest } = so;

    return {
      ...rest,
      razon_social: fiscal?.razon_social ?? so.fiscal_razon_social ?? null,
      sucursal: branch?.code ?? null,
      fiscal_configuration: fiscal
        ? {
            id: fiscal.id,
            razon_social: fiscal.razon_social,
            rfc: fiscal.rfc,
          }
        : null,
      billing_branch_id: so.billing_branch_id ?? so.warehouse?.billing_branch_id ?? branch?.id ?? null,
      billing_branch: branch
        ? {
            id: branch.id,
            code: branch.code,
            address: branch.address,
            city: branch.city,
            state: branch.state,
            country: branch.country,
            postal_code: branch.postal_code,
          }
        : null,
    };
  }

  async vigenteCreditNotesTotal(order: SalesOrder): Promise<number> {
    const invoices = await this.electronicInvoiceService.findBySource(
      order.tenant_id,
      'sales_orders',
      order.id,
    );
    return sumVigenteCommercialCreditNotes(invoices);
  }

  /** Pagado y pendiente de la orden. Los importes de la orden siempre están en pesos. */
  buildPaymentSummary(
    order: SalesOrder,
    payments: SalesOrderPayment[],
    creditNotesTotal = 0,
  ): {
    amount_paid: number;
    amount_pending: number;
    payment_status: string;
    currency: string;
    order_total: number;
    credit_notes_total: number;
    customer_credit: number;
  } {
    const orderTotal = Number(order.total || 0);
    const amountPaid = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const cashPending = Math.max(Number((orderTotal - amountPaid).toFixed(2)), 0);
    const effect = splitCreditNoteEffect({
      orderTotal,
      amountPaid,
      creditNotesTotal,
    });
    const currency = order.currency === 'USD' ? 'USD' : 'MXN';
    return {
      amount_paid: Number(amountPaid.toFixed(2)),
      amount_pending: effect.pendingAfter,
      payment_status: cashPending <= 0 ? 'Pagado' : 'Pendiente',
      currency,
      order_total: Number(orderTotal.toFixed(2)),
      credit_notes_total: Number(Number(creditNotesTotal || 0).toFixed(2)),
      customer_credit: effect.customerCredit,
    };
  }

  private async mapPaymentWithDocuments(payment: SalesOrderPayment) {
    const documents = await Promise.all(
      (payment.documents ?? []).map((doc) => this.mapPaymentDocument(doc)),
    );
    return {
      id: payment.id,
      sales_order_id: payment.sales_order_id,
      payment_date: payment.payment_date,
      amount: Number(payment.amount),
      currency: payment.currency,
      received_currency: payment.received_currency ?? null,
      received_amount: payment.received_amount == null ? null : Number(payment.received_amount),
      exchange_rate: payment.exchange_rate == null ? null : Number(payment.exchange_rate),
      payment_method: payment.payment_method,
      reference_number: payment.reference_number,
      notes: payment.notes,
      source: payment.source,
      source_label: collectionChannelSourceLabel(payment.source),
      created_by: payment.created_by,
      created_by_name: payment.creator
        ? [payment.creator.first_name, payment.creator.last_name].filter(Boolean).join(' ').trim()
        : null,
      created_at: payment.created_at,
      documents,
    };
  }

  private async mapPaymentDocument(doc: SalesOrderPaymentDocument) {
    let url: string | null = null;
    try {
      url = await this.s3Service.getSignedUrl(doc.s3_key, 900);
    } catch {
      url = null;
    }
    return {
      id: doc.id,
      payment_id: doc.payment_id,
      file_name: doc.file_name,
      mime_type: doc.mime_type,
      file_size: Number(doc.file_size),
      notes: doc.notes,
      uploaded_by: doc.uploaded_by,
      created_at: doc.created_at,
      url,
    };
  }

  async updateNotes(
    id: string,
    dto: UpdateSalesOrderNotesDto,
    tenantId: string,
    userId: string,
  ): Promise<SalesOrder> {
    const so = await this.findOne(id, tenantId);

    if (so.general_status === 'Cancelada') {
      throw new BadRequestException('No se pueden editar notas de una orden cancelada');
    }

    so.notes = dto.notes?.trim() ? dto.notes.trim() : null;
    so.updated_by = userId;
    await this.soRepo.save(so);

    this.regenerateDocumentoOriginalPreservingLanguage(id, tenantId, userId).catch((err) => {
      this.logger.error('[PDF] Error regenerando PDF tras actualizar observaciones:', err);
    });
    this.posReceiptService.refreshTicketIfExists(tenantId, id, userId).catch((err) => {
      this.logger.warn(`No se pudo refrescar el ticket tras actualizar observaciones: ${err}`);
    });

    return this.findOne(id, tenantId);
  }

  async updateForShipping(
    id: string,
    forShipping: boolean,
    tenantId: string,
    userId: string,
  ): Promise<SalesOrder> {
    const so = await this.findOne(id, tenantId);

    if (so.general_status === 'Cancelada') {
      throw new BadRequestException('No se puede cambiar el envío de una orden cancelada');
    }

    so.for_shipping = !!forShipping;
    so.updated_by = userId;
    await this.soRepo.save(so);

    return this.findOne(id, tenantId);
  }

  /**
   * Cambia el vendedor de la orden (usuario con pos_user_code).
   * Disponible en cualquier estado excepto Cancelada.
   */
  async updateSeller(
    id: string,
    sellerUserId: string,
    tenantId: string,
    userId: string,
  ): Promise<void> {
    const so = await this.soRepo.findOne({
      where: { id, tenant_id: tenantId },
      select: ['id', 'general_status'],
    });
    if (!so) {
      throw new NotFoundException(`Sales order not found: ${id}`);
    }

    if (so.general_status === 'Cancelada') {
      throw new BadRequestException('No se puede cambiar el vendedor de una orden cancelada');
    }

    const seller = await this.assertPosSellerUser(sellerUserId, tenantId, 'Vendedor no válido');

    await this.soRepo.update(
      { id, tenant_id: tenantId },
      { seller_user_id: seller.id, updated_by: userId },
    );
  }

  /**
   * Cambia el comisionado de la orden (quien cobra comisión).
   * Disponible en cualquier estado excepto Cancelada.
   */
  async updateAssignedSeller(
    id: string,
    assignedSellerUserId: string,
    tenantId: string,
    userId: string,
  ): Promise<void> {
    const so = await this.soRepo.findOne({
      where: { id, tenant_id: tenantId },
      select: ['id', 'general_status'],
    });
    if (!so) {
      throw new NotFoundException(`Sales order not found: ${id}`);
    }

    if (so.general_status === 'Cancelada') {
      throw new BadRequestException(
        'No se puede cambiar el comisionado de una orden cancelada',
      );
    }

    const assigned = await this.assertPosSellerUser(
      assignedSellerUserId,
      tenantId,
      'Comisionado no válido',
    );

    await this.soRepo.update(
      { id, tenant_id: tenantId },
      { assigned_seller_user_id: assigned.id, updated_by: userId },
    );
  }

  /**
   * Fulfill (surtir) a sales order.
   * Runs FIFO batch allocation for every line item inside a single transaction.
   * Deducts available_quantity from the corresponding inventory batches.
   */
  async fulfill(id: string, dto: FulfillSalesOrderDto, tenantId: string, userId: string): Promise<SalesOrder> {
    const so = await this.findOne(id, tenantId);

    if (so.general_status === 'En Selección' || so.general_status === 'Reservada') {
      throw new BadRequestException(
        `La orden ${so.folio} está en selección; debe corroborarse en Mesa de Control`,
      );
    }

    if (await openRedelivery(this.dataSource.manager, id)) {
      throw new BadRequestException(`Lo que falta de ${so.folio} se surte en Mesa de Control.`);
    }

    if (so.general_status !== 'Creada') {
      throw new BadRequestException(`La orden ${so.folio} ya fue ${so.general_status.toLowerCase()}`);
    }

    const qr = this.dataSource.createQueryRunner();
    await qr.connect();
    await qr.startTransaction();

    try {
      const existingAllocations = (so.line_items ?? []).flatMap(
        (line) => line.batch_allocations ?? [],
      );
      if (existingAllocations.length) {
        await qr.manager.update(SalesOrder, { id }, {
          general_status: 'Surtida',
          ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
          updated_by: userId,
        });
      } else {
        await this.fulfillOrderLines(
          qr,
          id,
          this.allocationScope(so),
          so.line_items,
          userId,
          dto.notes ?? so.notes ?? undefined,
        );
      }

      await qr.commitTransaction();
      this.logger.log(`Sales order ${so.folio} fulfilled by user ${userId}`);
      return this.findOne(id, tenantId);
    } catch (err) {
      await qr.rollbackTransaction();
      throw err;
    } finally {
      await qr.release();
    }
  }

  async cancel(id: string, tenantId: string, userId: string): Promise<SalesOrder> {
    const so = await this.findOne(id, tenantId);
    const blockedReason = await this.getCancelBlockedReason(so, tenantId);
    if (blockedReason) {
      throw new BadRequestException(blockedReason);
    }

    const qr = this.dataSource.createQueryRunner();
    await qr.connect();
    await qr.startTransaction();

    try {
      const allAllocations = (so.line_items ?? []).flatMap((d) => d.batch_allocations ?? []);
      if (allAllocations.length) {
        await this.fulfillmentService.releaseAllocations(allAllocations, qr.manager);
        this.logger.log(
          `Sales order ${so.folio}: released ${allAllocations.length} batch allocation(s) on cancel`,
        );
      }

      await this.controlDeskLifecycle.cancelJobForSalesOrder(
        qr.manager,
        tenantId,
        id,
        userId,
      );

      await removeFromOpenTrips(qr.manager, tenantId, id, so.folio);

      await qr.manager.update(SalesOrder, { id }, {
        general_status: 'Cancelada',
        updated_by: userId,
      });
      await qr.manager.update(
        SalesOrderRedelivery,
        { sales_order_id: id, status: 'open' },
        { status: 'cancelled', closed_at: new Date() },
      );

      if (so.converted_from_quotation_id) {
        await qr.manager.update(
          Quotation,
          {
            id: so.converted_from_quotation_id,
            tenant_id: tenantId,
            converted_to_sales_order_id: id,
            general_status: 'Convertida',
          },
          {
            general_status: 'Creada',
            converted_to_sales_order_id: null,
            updated_by: userId,
          },
        );
      }

      await qr.commitTransaction();
      this.logger.log(`Sales order ${so.folio} cancelled by user ${userId}`);
      await this.captureDebtQuietly(
        this.debtLedger.captureChargeReversal({
          tenantId,
          salesOrderId: id,
          userId,
        }),
        `cancelación ${so.folio}`,
      );
      return this.findOne(id, tenantId);
    } catch (err) {
      await qr.rollbackTransaction();
      throw err;
    } finally {
      await qr.release();
    }
  }

  async captureCreditCharge(
    salesOrderId: string,
    tenantId: string,
    userId: string,
  ): Promise<void> {
    await this.captureDebtQuietly(
      this.debtLedger.captureCharge({
        tenantId,
        salesOrderId,
        userId,
      }),
      `crédito ${salesOrderId}`,
    );
  }

  /** Abonos ya guardados (cobro de varios créditos): los refleja en el flujo de deuda. */
  async capturePosPayments(
    tenantId: string,
    userId: string,
    payments: Array<{ id: string; sales_order_id: string }>,
  ): Promise<void> {
    for (const payment of payments) {
      await this.captureDebtQuietly(
        this.debtLedger.capturePayment({
          tenantId,
          salesOrderId: payment.sales_order_id,
          paymentId: payment.id,
          userId,
          source: 'pos_cobranza',
        }),
        `abono ${payment.id}`,
      );
    }
  }

  /** La orden entró sin cantidad y Mesa ya la pesó: ahora sí nace el cargo al cliente. */
  async captureWeighedCharge(salesOrderId: string, tenantId: string, userId: string): Promise<void> {
    await this.captureDebtQuietly(
      this.debtLedger.captureCharge({ tenantId, salesOrderId, userId }),
      `cargo al pesar ${salesOrderId}`,
    );
  }

  private async captureDebtQuietly(action: Promise<unknown>, context: string): Promise<void> {
    try {
      await action;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Flujo de deuda no capturado (${context}): ${message}`);
    }
  }

  private async getCancelBlockedReason(
    so: SalesOrder,
    tenantId: string,
  ): Promise<string | null> {
    if (so.general_status === 'Cancelada') {
      return 'La orden ya está cancelada';
    }

    const tripBlock = await openTripBlock(this.dataSource.manager, tenantId, so.id, so.folio);
    if (tripBlock) return tripBlock;

    const delivered = (so.line_items ?? []).some((line) =>
      (line.batch_allocations ?? []).some((row) => !!row.delivered_at),
    );
    if (delivered) {
      return 'El cliente ya recibió parte de la orden. Si ya no quiere lo que falta, cancela la entrega pendiente.';
    }

    if (so.converted_from_quotation_id) {
      if (so.payment_status === 'Pagado') {
        return 'La orden ya fue cobrada. No se puede cancelar ni regresar la cotización.';
      }
      const collection = await this.posCollectionRepo.findOne({
        where: { sales_order_id: so.id, tenant_id: tenantId },
      });
      if (collection) {
        return 'La orden ya fue cobrada en caja. No se puede cancelar ni regresar la cotización.';
      }
      const payments = await this.paymentRepo.count({ where: { sales_order_id: so.id } });
      if (payments > 0) {
        return 'La orden tiene pagos. Elimínalos antes de cancelar para regresar la cotización.';
      }
    }

    const vigentes = await this.electronicInvoiceService.findVigenteBySource(
      tenantId,
      'sales_orders',
      so.id,
    );
    const blockers = vigentes.filter((invoice) => {
      const tipo = (invoice.tipo_comprobante || 'I').toUpperCase();
      if (tipo !== 'I') return false;
      if (!isCreditableIncomeInvoice(invoice)) return true;
      return !isIncomeCoveredByCreditNotes(invoice, vigentes);
    });
    if (!blockers.length) {
      return null;
    }

    const first = blockers[0];
    const uuidLabel = first.uuid ? ` (UUID ${first.uuid})` : '';
    return `No se puede cancelar la orden: tiene una factura CFDI vigente${uuidLabel}. Cancela la factura primero o cubre el total con una nota de crédito.`;
  }

  async getPosReturnBlockedReason(
    order: SalesOrder,
    tenantId: string,
  ): Promise<string | null> {
    if (order.sales_order_type !== 'POS') {
      return 'Solo se pueden reintegrar órdenes POS';
    }
    if (order.general_status === 'Cancelada') {
      return 'La orden está cancelada';
    }
    if (order.payment_status !== 'Pendiente') {
      return 'La orden ya fue cobrada';
    }
    if (order.pos_stage === SalesOrderPosStage.Ventas) {
      return 'La orden ya está en ventas';
    }
    if (order.general_status !== 'Surtida' && order.general_status !== 'En cola') {
      return 'La orden no está pendiente de cobro';
    }

    const collection = await this.posCollectionRepo.findOne({
      where: { sales_order_id: order.id, tenant_id: tenantId },
    });
    if (collection) {
      return 'La orden ya fue cobrada en caja';
    }

    const amountPending = await this.getAmountPending(order.id, tenantId);
    if (amountPending + 0.001 < Number(order.total)) {
      return 'La orden tiene pagos registrados. No se puede regresar a ventas';
    }

    const vigentes = await this.electronicInvoiceService.findVigenteBySource(
      tenantId,
      'sales_orders',
      order.id,
    );
    if (vigentes.length) {
      return 'La orden tiene una factura vigente. No se puede regresar a ventas';
    }

    return null;
  }

  async replace(
    id: string,
    dto: CreateSalesOrderDto,
    tenantId: string,
    userId: string,
  ): Promise<SalesOrder> {
    const existing = await this.findOne(id, tenantId);
    if (
      existing.general_status !== 'Creada' &&
      existing.general_status !== 'En Selección'
    ) {
      throw new BadRequestException(
        `Cannot edit sales order with status: ${existing.general_status}`,
      );
    }

    await this.assertNoRedeliveries(this.dataSource.manager, id);

    const isPosSale = (dto.sales_order_type || existing.sales_order_type) === 'POS';
    await this.assertLineQuantities(tenantId, dto.line_items, isPosSale);
    await this.applyCreationDefaults(tenantId, dto, isPosSale);
    const location = await this.resolveSalesOrderLocation(tenantId, dto, isPosSale, userId);

    const qr = this.dataSource.createQueryRunner();
    await qr.connect();
    await qr.startTransaction();

    try {
      const existingJob = await this.controlDeskLifecycle.findActiveJob(
        qr.manager,
        tenantId,
        id,
      );
      this.controlDeskLifecycle.assertJobEditable(existingJob);

      const existingAllocations = await qr.manager
        .createQueryBuilder(SalesOrderBatchAllocation, 'alloc')
        .innerJoin('alloc.sales_order_detail', 'detail')
        .where('detail.sales_order_id = :id', { id })
        .getMany();
      if (existingAllocations.length) {
        await this.fulfillmentService.releaseAllocations(existingAllocations, qr.manager);
      }

      carryOverCustomDescriptions(existing.line_items ?? [], dto.line_items);

      await qr.manager.delete(SalesOrderDetail, { sales_order_id: id });
      const so = await qr.manager.findOne(SalesOrder, { where: { id, tenant_id: tenantId } });
      if (!so) {
        throw new NotFoundException(`Sales order not found: ${id}`);
      }

      // Cambió de razón social: toma el folio que sigue en la nueva.
      if (so.fiscal_configuration_id !== dto.fiscal_configuration_id && (await foliosPerCompany(qr.manager, tenantId))) {
        so.folio = await this.folioService.generateFolio(tenantId, dto.fiscal_configuration_id);
      }
      so.fiscal_configuration_id = dto.fiscal_configuration_id;
      so.billing_branch_id = location.billingBranchId;
      so.warehouse_id = location.warehouseId;
      if (dto.customer_id != null) {
        so.customer_id = dto.customer_id;
      }
      so.expected_delivery_date = new Date(
        dto.expected_delivery_date || resolveDeliveryDateDefault('today'),
      );
      // Ventas guardó la orden con su fecha: deja de estar «por definir».
      if (dto.expected_delivery_date) so.delivery_date_pending = false;
      if (dto.expected_delivery_time !== undefined) {
        so.expected_delivery_time = dto.expected_delivery_time || null;
      }
      so.sales_order_type = dto.sales_order_type || so.sales_order_type || 'MANUAL';
      if (dto.fiscal_razon_social !== undefined) {
        so.fiscal_razon_social = dto.fiscal_razon_social;
      }
      so.payment_status = dto.payment_status || so.payment_status;
      if (dto.notes !== undefined) {
        so.notes = dto.notes;
      }
      if (dto.delivery_document !== undefined) so.delivery_document = dto.delivery_document;
      if (dto.delivery_payment !== undefined) so.delivery_payment = dto.delivery_payment;
      const saleScope = resolveSaleScope(
        dto.sale_scope ?? so.sale_scope,
        so.sales_order_type === 'POS',
        hasFreightLines(dto.line_items),
      );
      so.sale_scope = saleScope;
      const lineKinds = await this.loadProductKinds(
        qr,
        dto.line_items.map((item) => item.product_id),
      );
      this.assertLineItemsMatchSaleScope(dto.line_items, saleScope, lineKinds);
      const hasGoodsLines = [...lineKinds.values()].some(
        (kind) => kind === ProductItemKind.Goods,
      );
      if (dto.for_shipping !== undefined) {
        so.for_shipping = !!dto.for_shipping;
      }
      if (dto.requires_selection_assembly !== undefined && so.sales_order_type === 'MANUAL') {
        so.requires_selection_assembly =
          saleScope !== SalesOrderSaleScope.Services &&
          hasGoodsLines &&
          !!dto.requires_selection_assembly;
        so.general_status = so.requires_selection_assembly
          ? 'En Selección'
          : 'Creada';
      } else if (saleScope === SalesOrderSaleScope.Services || !hasGoodsLines) {
        so.requires_selection_assembly = false;
        if (so.general_status === 'En Selección') {
          so.general_status = 'Creada';
        }
      }
      so.updated_by = userId;

      await qr.manager.save(SalesOrder, so);
      const savedDetails = await this.insertSalesOrderLineItems(
        qr,
        so.id,
        dto.line_items,
        userId,
        tenantId,
        so.fiscal_configuration_id,
      );
      await this.recomputeTotals(qr, so.id, tenantId, userId);

      await this.controlDeskLifecycle.syncJobForSalesOrder(qr.manager, {
        tenantId,
        userId,
        salesOrder: so,
        details: savedDetails,
        requiresSelection: !!so.requires_selection_assembly,
      });
      await this.holdManualInventoryIfNeeded(qr, so, savedDetails, userId);

      await qr.commitTransaction();

      this.regenerateDocumentoOriginalPreservingLanguage(id, tenantId, userId).catch((err) => {
        this.logger.error('[PDF] Error regenerating DOCUMENTO_ORIGINAL after sales order replace:', err);
      });

      return this.findOne(id, tenantId);
    } catch (err) {
      await qr.rollbackTransaction();
      throw err;
    } finally {
      await qr.release();
    }
  }

  async cloneOrder(
    id: string,
    dto: CloneSalesOrderDto,
    tenantId: string,
    userId: string,
  ): Promise<SalesOrder> {
    const source = await this.findOne(id, tenantId);
    if (source.sales_order_type !== 'MANUAL') {
      throw new BadRequestException('Solo se pueden clonar órdenes manuales');
    }
    const today = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Mexico_City',
    }).format(new Date());

    let createDto: CreateSalesOrderDto;
    try {
      createDto = buildCloneSalesOrderDto(source, dto, today);
    } catch (err) {
      throw new BadRequestException((err as Error).message);
    }

    return this.create(createDto, tenantId, userId, {
      allowAssignedSellerWithoutPosCode: true,
    });
  }

  async addLineItem(
    orderId: string,
    dto: CreateSalesOrderLineItemDto,
    tenantId: string,
    userId: string,
  ): Promise<void> {
    await this.applyChanges(orderId, { added: [dto] }, tenantId, userId);
  }

  async updateLineItem(
    orderId: string,
    lineItemId: string,
    dto: UpdateSalesOrderLineItemDto,
    tenantId: string,
    userId: string,
  ): Promise<void> {
    await this.applyChanges(orderId, { updated: [{ ...dto, id: lineItemId }] }, tenantId, userId);
  }

  async removeLineItem(
    orderId: string,
    lineItemId: string,
    tenantId: string,
    userId: string,
  ): Promise<void> {
    await this.applyChanges(orderId, { removed: [lineItemId] }, tenantId, userId);
  }

  /**
   * Cambia una orden en una sola operación: productos, entrega y notas. Si ya está en Mesa de
   * Control, solo se tocan los renglones que cambiaron: se conserva la tarima y lo ya surtido, y los
   * almacenes afectados reciben el aviso en vivo.
   */
  async applyChanges(
    orderId: string,
    dto: ApplySalesOrderChangesDto,
    tenantId: string,
    userId: string,
  ): Promise<{ in_control_desk: boolean; moved_to_waiting: boolean; summary: string[] }> {
    const rules = await this.loadRules(tenantId);
    const added = dto.added ?? [];
    const updated = dto.updated ?? [];
    const removed = [...new Set(dto.removed ?? [])];
    const changesLines = added.length + updated.length + removed.length > 0;
    const summary: string[] = [];
    let inControlDesk = false;
    let movedToWaiting = false;
    let warehouseIds: string[] = [];
    let jobId: string | null = null;

    const qr = this.dataSource.createQueryRunner();
    await qr.connect();
    await qr.startTransaction();
    try {
      const so = await qr.manager.findOne(SalesOrder, {
        where: { id: orderId, tenant_id: tenantId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!so) {
        throw new NotFoundException(`Orden de venta no encontrada: ${orderId}`);
      }
      if (['Cancelada', 'Entregada'].includes(so.general_status)) {
        throw new BadRequestException(`La orden está ${so.general_status}: ya no se puede modificar.`);
      }
      const activeJob = await this.controlDeskLifecycle.findActiveJob(qr.manager, tenantId, so.id);
      const job = activeJob && activeJob.status !== 'cancelled' ? activeJob : null;
      inControlDesk = !!job;
      jobId = job?.id ?? null;

      if (changesLines) {
        const isPos = so.sales_order_type === 'POS';
        await this.assertLineQuantities(tenantId, [...added, ...updated], isPos, rules);
        await this.assertLineItemsEditable(qr, so, job, rules);
        const labels = await this.changeLabels(qr, so.id, added);

        // 1. Quitar
        const current = await qr.manager.find(SalesOrderDetail, {
          where: { sales_order_id: so.id },
          relations: ['batch_allocations'],
        });
        const byId = new Map(current.map((line) => [line.id, line]));
        for (const id of [...removed, ...updated.map((line) => line.id)]) {
          if (!byId.has(id)) throw new NotFoundException('Un producto ya no está en la orden. Vuelve a abrirla.');
        }
        const removedSet = new Set(removed);
        if (updated.some((line) => removedSet.has(line.id))) {
          throw new BadRequestException('Un producto no se puede cambiar y quitar a la vez.');
        }
        if (current.length - removed.length + added.length < 1) {
          throw new BadRequestException('La orden debe tener al menos un producto');
        }

        const reallocated = updated.filter((line) => this.lineAllocationChanged(byId.get(line.id)!, line));
        const deskContext = job
          ? await this.controlDeskLifecycle.detachDetails(qr.manager, tenantId, so.id, [
              ...removed,
              ...reallocated.map((line) => line.id),
            ])
          : null;

        const deskNotes: string[] = [];
        for (const id of removed) {
          const line = byId.get(id)!;
          if (line.batch_allocations?.length) {
            await this.fulfillmentService.releaseAllocations(line.batch_allocations, qr.manager);
          }
          await qr.manager.delete(SalesOrderDetail, { id, sales_order_id: so.id });
          deskNotes.push(`Se quitó ${labels.product(line.product_id)} (${labels.quantity(line.quantity, line.product_uom_id)})`);
        }

        // 2. Cambiar
        const touchedLines: SalesOrderDetail[] = [];
        const moneyNotes: string[] = [];
        for (const change of updated) {
          const line = byId.get(change.id)!;
          const before = { quantity: Number(line.quantity), uom: line.product_uom_id, price: Number(line.unit_price), notes: line.notes };
          const reallocate = reallocated.includes(change);
          await this.applyLineChange(qr, so, line, change, reallocate, tenantId);
          if (reallocate) {
            touchedLines.push(line);
            deskNotes.push(
              `${labels.product(line.product_id)}: ${labels.quantity(before.quantity, before.uom)} → ${labels.quantity(line.quantity, line.product_uom_id)}`,
            );
          }
          if ((before.notes ?? '') !== (line.notes ?? '')) {
            deskNotes.push(`${labels.product(line.product_id)}, nota: ${line.notes || 'sin nota'}`);
          }
          if (Math.abs(before.price - Number(line.unit_price)) > 0.000001) {
            moneyNotes.push(`${labels.product(line.product_id)}: precio ${before.price.toFixed(2)} → ${Number(line.unit_price).toFixed(2)}`);
          }
        }

        // 3. Agregar
        if (added.length) {
          const saleScope = resolveSaleScope(so.sale_scope, isPos);
          const lineKinds = await this.loadProductKinds(qr, added.map((line) => line.product_id));
          this.assertLineItemsMatchSaleScope(added, saleScope, lineKinds);
          const inserted = await this.insertSalesOrderLineItems(
            qr,
            so.id,
            added,
            userId,
            tenantId,
            so.fiscal_configuration_id,
          );
          touchedLines.push(...inserted);
          for (const line of inserted) {
            deskNotes.push(`Se agregó ${labels.product(line.product_id)}, ${labels.quantity(line.quantity, line.product_uom_id)}`);
          }
        }
        summary.push(...deskNotes, ...moneyNotes);

        // 4. Apartar inventario y poner al día la Mesa
        await this.recomputeTotals(qr, so.id, tenantId, userId);
        if (so.requires_selection_assembly) {
          const result = await this.syncDeskAfterChange(qr, so, {
            hadJob: !!job,
            started: !!job && (!!job.position_id || (job.tasks ?? []).some((task) => task.status !== 'pending')),
            deskContext,
            touchedLines,
            note: deskNotes.join(' · '),
            tenantId,
            userId,
          });
          movedToWaiting = result.movedToWaiting;
          inControlDesk = result.inControlDesk;
          warehouseIds = result.warehouseIds;
        } else {
          await this.holdManualInventoryIfNeeded(qr, so, touchedLines, userId);
        }
      }

      const patch: Record<string, unknown> = {};
      if (dto.customer_id && Number(dto.customer_id) !== Number(so.customer_id)) {
        const change = await this.changeCustomer(qr.manager, so, dto.customer_id);
        Object.assign(patch, change.patch);
        summary.push(change.summary);
      }
      if (dto.expected_delivery_date) {
        const date = dto.expected_delivery_date.slice(0, 10);
        patch.expected_delivery_date = new Date(`${date}T12:00:00`);
        patch.delivery_date_pending = false;
        summary.push(`Entrega: ${formatChangeDate(date)}`);
      }
      if (dto.expected_delivery_time !== undefined) {
        patch.expected_delivery_time = dto.expected_delivery_time || null;
        summary.push(`Hora de entrega: ${formatChangeTime(dto.expected_delivery_time) || 'sin hora'}`);
      }
      if (dto.notes !== undefined) {
        patch.notes = dto.notes?.trim() || null;
        summary.push(`Notas: ${patch.notes || 'sin notas'}`);
      }
      if (dto.delivery_document !== undefined) {
        patch.delivery_document = dto.delivery_document;
        summary.push(`Sale con: ${dto.delivery_document === 'remission' ? 'remisión' : 'factura'}`);
      }
      if (dto.delivery_payment !== undefined) {
        patch.delivery_payment = dto.delivery_payment;
        const labels = { cash: 'efectivo al chofer', transfer: 'transferencia', credit: 'crédito' };
        summary.push(`Cobro: ${dto.delivery_payment ? labels[dto.delivery_payment] : 'sin indicar'}`);
      }
      if (Object.keys(patch).length) {
        await qr.manager.update(SalesOrder, { id: so.id }, { ...patch, updated_by: userId } as never);
      }
      await qr.commitTransaction();
    } catch (err) {
      await qr.rollbackTransaction();
      throw err;
    } finally {
      await qr.release();
    }

    this.realtime.emitToTenant(tenantId, 'control-desk:changed', {
      source: 'sales-order',
      action: 'order-changed',
      job_id: jobId,
      sales_order_id: orderId,
      warehouse_ids: warehouseIds,
    });
    this.regenerateDocumentoOriginalPreservingLanguage(orderId, tenantId, userId).catch((err) => {
      this.logger.error('[PDF] Error regenerating DOCUMENTO_ORIGINAL after order change:', err);
    });
    return { in_control_desk: inControlDesk, moved_to_waiting: movedToWaiting, summary };
  }

  /** Pasa la orden, con su saldo, al cliente correcto. Los precios de los renglones no se tocan. */
  private async changeCustomer(
    manager: EntityManager,
    so: SalesOrder,
    customerId: number,
  ): Promise<{ patch: Record<string, unknown>; summary: string }> {
    const [facts] = await manager.query(
      `SELECT
         (SELECT COUNT(*) FROM inv_s_sales_order_payments WHERE sales_order_id = ?)
           + (SELECT COUNT(*) FROM pos_sale_collections WHERE sales_order_id = ?)
           + (SELECT COUNT(*) FROM customer_credit_ledger WHERE sales_order_id = ?) AS payments,
         (SELECT COUNT(*) FROM electronic_invoices
           WHERE tenant_id = ? AND COALESCE(sat_status, '') <> 'Cancelado' AND COALESCE(stamp_status, '') <> 'cancelled'
             AND ((source_module = 'sales_orders' AND source_id = ?)
               OR id IN (SELECT electronic_invoice_id FROM electronic_invoice_orders WHERE sales_order_id = ?))) AS invoices,
         (SELECT COUNT(*) FROM order_documents WHERE sales_order_id = ? AND cancelled_at IS NULL) AS documents,
         (SELECT COUNT(*) FROM shipping_stops WHERE sales_order_id = ?) AS stops`,
      [so.id, so.id, so.id, so.tenant_id, so.id, so.id, so.id, so.id],
    );
    const blocked = customerChangeBlock({
      type: so.sales_order_type,
      status: so.general_status,
      paymentStatus: so.payment_status,
      payments: Number(facts.payments),
      invoices: Number(facts.invoices) + (so.advance_invoice_id ? 1 : 0),
      documents: Number(facts.documents),
      stops: Number(facts.stops),
    });
    if (blocked) throw new BadRequestException(blocked);

    const find = (id: number) => manager.findOne(Customer, { where: { id, tenant_id: so.tenant_id } });
    const previous = await find(so.customer_id);
    const next = await find(customerId);
    if (!next) throw new BadRequestException('Cliente no válido');
    if (isWalkInCustomer(next)) throw new BadRequestException('Elige un cliente registrado.');
    await this.debtLedger.moveOrderToCustomer(manager, so.tenant_id, so.id, next);
    const name = (customer: Customer | null) =>
      [customer?.name, customer?.lastname].filter(Boolean).join(' ').trim() || customer?.company_name || 'sin cliente';
    return {
      patch: {
        customer_id: next.id,
        // La ruta era la del cliente anterior.
        ...(so.for_shipping && next.default_route_id ? { route_id: next.default_route_id } : {}),
      },
      summary: `Cliente: ${name(previous)} → ${name(next)}`,
    };
  }

  /** Aplica cantidad, unidad, precio, impuestos, descuento y nota a un renglón ya guardado. */
  private async applyLineChange(
    qr: QueryRunner,
    so: SalesOrder,
    line: SalesOrderDetail,
    dto: ChangedSalesOrderLineDto,
    reallocate: boolean,
    tenantId: string,
  ): Promise<void> {
    if (reallocate && line.batch_allocations?.length) {
      await this.fulfillmentService.releaseAllocations(line.batch_allocations, qr.manager);
      line.batch_allocations = [];
    }
    if (dto.quantity !== undefined) line.quantity = dto.quantity;
    // Lo pedido cambió: lo que se había pesado ya no aplica.
    if (reallocate) line.quantity_ordered = null;
    if (dto.unit_price !== undefined) line.unit_price = roundUnitAmount(dto.unit_price);
    const taxPolicy = await loadFiscalTaxPolicy(qr.manager, so.fiscal_configuration_id, tenantId);
    if (dto.iva_percentage !== undefined || !taxPolicy.ivaEnabled) {
      line.iva_percentage = clampTaxPercentages(
        Number(dto.iva_percentage ?? line.iva_percentage ?? 0),
        0,
        taxPolicy,
      ).ivaPercentage;
    }
    if (dto.ieps_percentage !== undefined || !taxPolicy.iepsEnabled) {
      line.ieps_percentage = clampTaxPercentages(
        0,
        Number(dto.ieps_percentage ?? line.ieps_percentage ?? 0),
        taxPolicy,
      ).iepsPercentage;
    }
    if (dto.notes !== undefined) line.notes = dto.notes?.trim() || null;

    const productUomRow = await this.resolveProductUom(
      qr,
      line.product_id,
      dto.product_uom_id || line.product_uom_id,
      tenantId,
    );
    line.product_uom_id = productUomRow.id;
    line.quantity_base_uom = productUomRow.is_base
      ? Number(line.quantity)
      : Number((Number(line.quantity) * (productUomRow.factor || 1)).toFixed(3));

    const discountAmounts = await this.resolveLineDiscountAmounts(
      tenantId,
      {
        product_id: line.product_id,
        product_uom_id: productUomRow.id,
        quantity: Number(line.quantity),
        unit_price: Number(line.unit_price),
        discount_percentage:
          dto.discount_percentage !== undefined
            ? dto.discount_percentage
            : Number(line.discount_percentage || 0),
        product_discount_id: line.product_discount_id ?? undefined,
        iva_percentage: Number(line.iva_percentage || 0),
        ieps_percentage: Number(line.ieps_percentage || 0),
      },
      productUomRow.id,
    );
    line.discount_percentage = discountAmounts.discount_percentage;
    line.discount_unit = discountAmounts.discount_unit;
    line.product_discount_id = discountAmounts.product_discount_id;

    this.applyPersistedLineTaxes(line);
    await qr.manager.save(SalesOrderDetail, line);
  }

  /** Nombres para describir un cambio («Tomate: 3 Kilo → 5 Kilo»). */
  private async changeLabels(qr: QueryRunner, salesOrderId: string, added: CreateSalesOrderLineItemDto[]) {
    const productIds = [...new Set(added.map((line) => line.product_id))];
    const rows: { product_id: string; name: string; uom_id: string; uom: string }[] = await qr.manager.query(
      `SELECT p.id AS product_id, p.name, pu.id AS uom_id, u.name AS uom
         FROM products p
         JOIN product_uoms pu ON pu.product_id = p.id
         JOIN uom_catalog u ON u.id = pu.uom_catalog_id
        WHERE p.id IN (SELECT product_id FROM inv_s_sales_order_details WHERE sales_order_id = ?)
           ${productIds.length ? `OR p.id IN (${productIds.map(() => '?').join(', ')})` : ''}`,
      [salesOrderId, ...productIds],
    );
    const names = new Map(rows.map((row) => [row.product_id, row.name]));
    const uoms = new Map(rows.map((row) => [row.uom_id, row.uom]));
    return {
      product: (id: string) => names.get(id) ?? 'Producto',
      quantity: (value: number | string, uomId: string) =>
        Number(value) > 0
          ? `${parseFloat(Number(value).toFixed(3))} ${uoms.get(uomId) ?? ''}`.trim()
          : `por pesar${uoms.get(uomId) ? ` (${uoms.get(uomId)})` : ''}`,
    };
  }

  /** Aparta lo cambiado y deja Mesa de Control al día con la orden. */
  private async syncDeskAfterChange(
    qr: QueryRunner,
    so: SalesOrder,
    params: {
      hadJob: boolean;
      started: boolean;
      deskContext: DeskChangeContext | null;
      touchedLines: SalesOrderDetail[];
      note: string;
      tenantId: string;
      userId: string;
    },
  ): Promise<{ inControlDesk: boolean; movedToWaiting: boolean; warehouseIds: string[] }> {
    const { tenantId, userId, deskContext, touchedLines } = params;
    if (touchedLines.length) await this.holdAvailableLines(qr, so, touchedLines, userId);
    const details = await qr.manager.find(SalesOrderDetail, { where: { sales_order_id: so.id } });
    const fullyHeld = await this.isFullyHeld(qr, details);
    const setStatus = (general_status: string) =>
      qr.manager.update(SalesOrder, { id: so.id }, { general_status, updated_by: userId });

    // Ya no alcanza y nadie la ha empezado: vuelve a esperar inventario, como en el alta.
    if (params.hadJob && so.general_status === 'Reservada' && !fullyHeld && !params.started) {
      await this.controlDeskLifecycle.dropJob(qr.manager, tenantId, so.id);
      await setStatus('Creada');
      return { inControlDesk: false, movedToWaiting: true, warehouseIds: [] };
    }
    if (params.hadJob && deskContext) {
      const { warehouseIds } = await this.controlDeskLifecycle.attachDetails(qr.manager, deskContext, {
        tenantId,
        userId,
        billingBranchId: so.billing_branch_id ?? deskContext.job.billing_branch_id,
        details: touchedLines,
        note: params.note ? `${DESK_CHANGE_NOTE_PREFIX}${params.note}` : '',
      });
      return { inControlDesk: true, movedToWaiting: false, warehouseIds };
    }
    if (so.general_status === 'Creada' && !fullyHeld) {
      return { inControlDesk: false, movedToWaiting: false, warehouseIds: [] };
    }
    if (so.general_status === 'Creada') await setStatus('Reservada');
    await this.controlDeskLifecycle.syncJobForSalesOrder(qr.manager, {
      tenantId,
      userId,
      salesOrder: so,
      details,
      requiresSelection: true,
    });
    return { inControlDesk: true, movedToWaiting: false, warehouseIds: [] };
  }

  private async isFullyHeld(qr: QueryRunner, details: SalesOrderDetail[]): Promise<boolean> {
    const goods = await this.filterGoodsDetails(qr, details);
    if (!goods.length) return true;
    const rows: { id: string; held: string | number }[] = await qr.manager.query(
      `SELECT sales_order_detail_id AS id, SUM(quantity_allocated) AS held
         FROM inv_s_sales_order_batch_allocations
        WHERE delivered_at IS NULL AND sales_order_detail_id IN (${goods.map(() => '?').join(', ')})
        GROUP BY sales_order_detail_id`,
      goods.map((line) => line.id),
    );
    const held = new Map(rows.map((row) => [row.id, Number(row.held)]));
    return goods.every((line) => (held.get(line.id) ?? 0) + 0.001 >= Number(line.quantity_base_uom || 0));
  }

  /** Aparta por FIFO lo que haya en existencia. No falla si falta mercancía. */
  /**
   * OV en Creada que pasa por Mesa de Control: aparta lo que haya (FIFO). Si ya alcanza todo,
   * pasa a Reservada y entra a Mesa de Control. Lo usa «Reservar ahora» y la llegada de inventario.
   */
  async holdCreatedOrder(
    id: string,
    tenantId: string,
    userId: string,
  ): Promise<{
    id: string;
    folio: string;
    general_status: string;
    fully_held: boolean;
    /** Lo que se apartó en esta pasada, por renglón (en unidad base). */
    lines: { product_id: string; added: number; needed: number; held: number; base_uom_id: string | null }[];
  }> {
    const so = await this.findOne(id, tenantId);
    if (so.general_status !== 'Creada') {
      throw new BadRequestException(`La orden ${so.folio} ya está ${so.general_status.toLowerCase()}.`);
    }
    if (!so.requires_selection_assembly) {
      throw new BadRequestException(`La orden ${so.folio} no pasa por Mesa de Control: surtela desde su detalle.`);
    }
    const qr = this.dataSource.createQueryRunner();
    await qr.connect();
    await qr.startTransaction();
    try {
      // Reposición: solo lo que falta entregar.
      const details = applyRedelivery(
        await qr.manager.find(SalesOrderDetail, { where: { sales_order_id: so.id } }),
        await openRedelivery(qr.manager, so.id),
      );
      const goods = await this.filterGoodsDetails(qr, details);
      let fullyHeld = true;
      const lines: { product_id: string; added: number; needed: number; held: number; base_uom_id: string | null }[] = [];
      for (const detail of goods) {
        const rows: { held: string | number | null }[] = await qr.manager.query(
          `SELECT COALESCE(SUM(quantity_allocated), 0) AS held
             FROM inv_s_sales_order_batch_allocations WHERE sales_order_detail_id = ? AND delivered_at IS NULL`,
          [detail.id],
        );
        const held = Number(rows[0]?.held ?? 0);
        const needed = Number(detail.quantity_base_uom || 0);
        const remaining = parseFloat((needed - held).toFixed(3));
        let added = 0;
        if (remaining > 0.0005) {
          const allocations = await this.fulfillmentService.allocateFifo(
            detail,
            userId,
            qr.manager,
            this.allocationScope(so),
            remaining,
            true,
          );
          added = allocations.reduce((sum, row) => sum + Number(row.quantity_allocated || 0), 0);
        }
        if (held + added + 0.001 < needed) fullyHeld = false;
        lines.push({
          product_id: detail.product_id,
          added: parseFloat(added.toFixed(3)),
          needed,
          held: parseFloat((held + added).toFixed(3)),
          base_uom_id: detail.base_uom_id ?? null,
        });
      }
      const ready = goods.length === 0 || fullyHeld;
      if (ready) {
        await qr.manager.update(
          SalesOrder,
          { id: so.id, tenant_id: tenantId },
          { general_status: 'Reservada', updated_by: userId },
        );
        await this.controlDeskLifecycle.syncJobForSalesOrder(qr.manager, {
          tenantId,
          userId,
          salesOrder: { ...so, general_status: 'Reservada' } as SalesOrder,
          details,
          requiresSelection: true,
        });
      }
      await qr.commitTransaction();
      return { id: so.id, folio: so.folio, general_status: ready ? 'Reservada' : 'Creada', fully_held: ready, lines };
    } catch (error) {
      await qr.rollbackTransaction();
      throw error;
    } finally {
      await qr.release();
    }
  }

  /**
   * Llegó inventario: intenta apartar las órdenes por faltante que esperan (fecha de entrega más
   * próxima primero). Solo en organizaciones con «Faltantes en otra orden» encendido.
   */
  async holdWaitingBackorders(tenantId: string, userId: string, productIds?: string[]): Promise<string[]> {
    const params: unknown[] = [tenantId];
    let productFilter = '';
    if (productIds?.length) {
      productFilter = `AND EXISTS (SELECT 1 FROM inv_s_sales_order_details d WHERE d.sales_order_id = so.id AND d.product_id IN (${productIds.map(() => '?').join(', ')}))`;
      params.push(...productIds);
    }
    const waiting: { id: string }[] = await this.dataSource.query(
      `SELECT so.id FROM inv_s_sales_orders so
        WHERE so.tenant_id = ? AND so.general_status = 'Creada'
          AND (so.backorder_of_id IS NOT NULL OR EXISTS (
            SELECT 1 FROM sales_order_redeliveries rd WHERE rd.sales_order_id = so.id AND rd.status = 'open'))
          AND so.requires_selection_assembly = 1 ${productFilter}
        ORDER BY so.expected_delivery_date ASC, so.created_at ASC`,
      params,
    );
    const reserved: string[] = [];
    for (const row of waiting) {
      try {
        const result = await this.holdCreatedOrder(row.id, tenantId, userId);
        if (result.fully_held) reserved.push(result.folio);
      } catch (error) {
        this.logger.warn(`No se pudo apartar la orden por faltante ${row.id}: ${(error as Error).message}`);
      }
    }
    return reserved;
  }

  /** Relación por faltante: de qué orden salió esta y qué órdenes salieron de ella. */
  async backorderLinks(id: string, tenantId: string) {
    const rows: Array<{ id: string; folio: string; general_status: string; relation: string }> =
      await this.dataSource.query(
        `SELECT p.id, p.folio, p.general_status, 'parent' AS relation
           FROM inv_s_sales_orders so JOIN inv_s_sales_orders p ON p.id = so.backorder_of_id
          WHERE so.id = ? AND so.tenant_id = ?
         UNION ALL
         SELECT c.id, c.folio, c.general_status, 'child' AS relation
           FROM inv_s_sales_orders c
          WHERE c.backorder_of_id = ? AND c.tenant_id = ?`,
        [id, tenantId, id, tenantId],
      );
    const pick = ({ id: rowId, folio, general_status }: { id: string; folio: string; general_status: string }) => ({
      id: rowId,
      folio,
      general_status,
    });
    const parent = rows.find((row) => row.relation === 'parent');
    return {
      parent: parent ? pick(parent) : null,
      children: rows.filter((row) => row.relation === 'child').map(pick),
    };
  }

  /** Órdenes por faltante que esperan inventario (aviso en Órdenes de venta). */
  async listWaitingBackorders(tenantId: string) {
    const rows: Array<Record<string, unknown>> = await this.dataSource.query(
      `SELECT so.id, IF(rd.id IS NULL, so.folio, CONCAT(so.folio, '-R', rd.number)) AS folio, so.general_status,
              DATE_FORMAT(so.expected_delivery_date, '%Y-%m-%d') AS expected_delivery_date,
              IF(rd.id IS NULL, 'shortage', 'redelivery') AS kind,
              so.delivery_date_pending,
              so.total, so.currency, COALESCE(parent.id, so.id) AS backorder_of_id,
              COALESCE(parent.folio, so.folio) AS backorder_of_folio,
              COALESCE(NULLIF(TRIM(CONCAT_WS(' ', c.name, c.lastname)), ''), NULLIF(c.company_name, ''), so.folio) AS customer_name
         FROM inv_s_sales_orders so
         LEFT JOIN inv_s_sales_orders parent ON parent.id = so.backorder_of_id
         LEFT JOIN customers c ON c.id = so.customer_id
         LEFT JOIN sales_order_redeliveries rd ON rd.sales_order_id = so.id AND rd.status = 'open'
        WHERE so.tenant_id = ?
          AND ((so.backorder_of_id IS NOT NULL AND so.general_status = 'Creada')
            OR (rd.id IS NOT NULL AND (so.general_status = 'Creada'
              OR (so.delivery_date_pending = 1 AND so.general_status <> 'Cancelada'))))
        ORDER BY so.delivery_date_pending DESC, so.expected_delivery_date ASC, so.created_at ASC`,
      [tenantId],
    );
    const items = rows.map((row) => ({ ...row, delivery_date_pending: Number(row.delivery_date_pending) === 1 }));
    return {
      count: items.length,
      /** Sin fecha de entrega: Ventas tiene que ponerla (badge del menú Ventas). */
      pending_date_count: items.filter((item) => item.delivery_date_pending).length,
      items,
    };
  }

  /** Ventas pone la fecha de entrega de una orden (p. ej. la de faltante «por definir»). */
  async setDeliveryDate(id: string, date: string, tenantId: string, userId: string, time?: string | null) {
    if (time && !/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(time)) {
      throw new BadRequestException('La hora de entrega no es válida.');
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) {
      throw new BadRequestException('Elige la fecha de entrega.');
    }
    const so = await this.soRepo.findOne({ where: { id, tenant_id: tenantId } });
    if (!so) throw new NotFoundException('Orden de venta no encontrada');
    if (['Cancelada', 'Entregada'].includes(so.general_status)) {
      throw new BadRequestException(`La orden está ${so.general_status}: ya no se cambia la fecha.`);
    }
    await this.soRepo.update(
      { id, tenant_id: tenantId },
      {
        expected_delivery_date: new Date(`${date}T12:00:00`),
        ...(time !== undefined ? { expected_delivery_time: time || null } : {}),
        delivery_date_pending: false,
        updated_by: userId,
      } as never,
    );
    // Mesa y el planificador muestran la entrega: se actualizan en vivo.
    this.realtime.emitToTenant(tenantId, 'control-desk:changed', { source: 'sales-order', action: 'order-changed', sales_order_id: id });
    this.realtime.emitToTenant(tenantId, 'sales-order:backorder-dated', { id, folio: so.folio });
    return { id, folio: so.folio, expected_delivery_date: date, delivery_date_pending: false };
  }

  private async holdAvailableLines(
    qr: QueryRunner,
    so: SalesOrder,
    details: SalesOrderDetail[],
    userId: string,
  ): Promise<boolean> {
    const goods = await this.filterGoodsDetails(qr, details);
    let fullyHeld = true;
    for (const detail of goods) {
      const allocations = await this.fulfillmentService.allocateFifo(
        detail,
        userId,
        qr.manager,
        this.allocationScope(so),
        undefined,
        true,
      );
      const held = allocations.reduce(
        (sum, row) => sum + Number(row.quantity_allocated || 0),
        0,
      );
      const needed = Number(detail.quantity_base_uom || 0);
      if (held + 0.001 < needed) {
        // POS con flete: se vende sin existencia, así que no deja la orden esperando.
        const unstockedSale =
          so.sales_order_type === 'POS' &&
          (await this.fulfillmentService.sellsUnstocked(detail.product_id, qr.manager));
        if (!unstockedSale) fullyHeld = false;
      }
    }
    return goods.length === 0 || fullyHeld;
  }

  private async holdManualInventoryIfNeeded(
    qr: QueryRunner,
    so: SalesOrder,
    details: SalesOrderDetail[],
    userId: string,
  ): Promise<void> {
    if (so.sales_order_type === 'POS' || so.requires_selection_assembly) {
      return;
    }
    const goods = await this.filterGoodsDetails(qr, details);
    if (!goods.length) {
      return;
    }
    await this.fulfillOrderLines(
      qr,
      so.id,
      { billingBranchId: so.billing_branch_id },
      goods,
      userId,
      undefined,
      true,
    );
  }

  private async fulfillOrderLines(
    qr: QueryRunner,
    salesOrderId: string,
    scope: { warehouseId?: string | null; billingBranchId?: string | null },
    lineItems: SalesOrderDetail[],
    userId: string,
    notes?: string,
    keepGeneralStatus = false,
  ): Promise<void> {
    const goodsDetails = await this.filterGoodsDetails(qr, lineItems);
    // Vender sin inventario: no hay lotes que apartar; la orden se marca surtida igual.
    if (!goodsDetails.length && !(await this.sellsWithoutInventory(qr, lineItems))) {
      throw new BadRequestException(
        'Esta orden no tiene líneas de inventario para surtir',
      );
    }

    for (const detail of goodsDetails) {
      await this.fulfillmentService.allocateFifo(detail, userId, qr.manager, scope);
    }

    await qr.manager.update(SalesOrder, { id: salesOrderId }, {
      ...(keepGeneralStatus ? {} : { general_status: 'Surtida' }),
      ...(notes !== undefined ? { notes } : {}),
      updated_by: userId,
    });
  }

  private assertLineItemsMatchSaleScope(
    lineItems: CreateSalesOrderLineItemDto[],
    saleScope: SalesOrderSaleScope,
    kinds: Map<string, ProductItemKind>,
  ): void {
    for (const item of lineItems) {
      const kind = kinds.get(item.product_id);
      if (!kind) {
        throw new BadRequestException(`Producto no encontrado: ${item.product_id}`);
      }
      assertItemKindMatchesSaleScope(saleScope, kind);
    }
  }

  private async loadProductKinds(
    qr: QueryRunner,
    productIds: string[],
  ): Promise<Map<string, ProductItemKind>> {
    const map = new Map<string, ProductItemKind>();
    const uniqueIds = [...new Set(productIds.filter(Boolean))];
    if (!uniqueIds.length) {
      return map;
    }
    const products = await qr.manager.find(Product, {
      where: { id: In(uniqueIds) },
      select: ['id', 'item_kind'],
    });
    for (const product of products) {
      map.set(product.id, product.item_kind ?? ProductItemKind.Goods);
    }
    return map;
  }

  /**
   * ¿La organización de estas líneas vende sin inventario (submódulo pos_no_inventory)?
   * Se toma la organización del producto de la primera línea.
   */
  private async sellsWithoutInventory(qr: QueryRunner, lineItems: SalesOrderDetail[]): Promise<boolean> {
    const productId = lineItems.find((item) => item.product_id)?.product_id;
    if (!productId) return false;
    const rows: { tenant_id: string }[] = await qr.manager.query(
      'SELECT tenant_id FROM products WHERE id = ? LIMIT 1',
      [productId],
    );
    const tenantId = rows[0]?.tenant_id;
    if (!tenantId) return false;
    return isSubmoduleEnabled((sql, params) => qr.manager.query(sql, params), tenantId, POS_NO_INVENTORY_SUBMODULE);
  }

  private async filterGoodsDetails(
    qr: QueryRunner,
    lineItems: SalesOrderDetail[],
  ): Promise<SalesOrderDetail[]> {
    // Vender sin inventario: ninguna línea aparta lotes (se tratan como servicios).
    if (lineItems.length && (await this.sellsWithoutInventory(qr, lineItems))) {
      return [];
    }
    const kinds = await this.loadProductKinds(
      qr,
      lineItems.map((item) => item.product_id),
    );
    return lineItems.filter(
      (item) => (kinds.get(item.product_id) ?? ProductItemKind.Goods) === ProductItemKind.Goods,
    );
  }

  private async insertSalesOrderLineItems(
    qr: QueryRunner,
    salesOrderId: string,
    lineItems: CreateSalesOrderLineItemDto[],
    userId: string,
    tenantId: string,
    fiscalConfigurationId?: string | null,
  ): Promise<SalesOrderDetail[]> {
    const taxPolicy = await loadFiscalTaxPolicy(
      qr.manager,
      fiscalConfigurationId || '',
      tenantId,
    );
    const saved: SalesOrderDetail[] = [];
    for (const item of lineItems) {
      const productUomRow = await this.resolveProductUom(
        qr,
        item.product_id,
        item.product_uom_id,
        tenantId,
      );

      const discountAmounts = await this.resolveLineDiscountAmounts(
        tenantId,
        item,
        productUomRow.id,
      );

      const line_subtotal = Number(item.quantity) * Number(item.unit_price);
      const line_discount = discountAmounts.line_discount;
      const taxable_subtotal = Math.max(line_subtotal - line_discount, 0);
      const taxes = clampTaxPercentages(
        Number(item.iva_percentage || 0),
        Number(item.ieps_percentage || 0),
        taxPolicy,
      );
      const iva_pct = taxes.ivaPercentage;
      const ieps_pct = taxes.iepsPercentage;
      const line_iva = (taxable_subtotal * iva_pct) / 100;
      const line_ieps = (taxable_subtotal * ieps_pct) / 100;

      const [baseUomRow] = await qr.manager.query(
        `SELECT pu.uom_catalog_id FROM product_uoms pu
         WHERE pu.product_id = ? AND pu.is_base = 1 LIMIT 1`,
        [item.product_id],
      );
      if (!baseUomRow) {
        throw new BadRequestException(`UOM base no encontrado para producto: ${item.product_id}`);
      }

      const factor = productUomRow.factor || 1;
      const qty_base = productUomRow.is_base
        ? Number(item.quantity)
        : Number((Number(item.quantity) * factor).toFixed(3));

      const detail = qr.manager.create(SalesOrderDetail, {
        id: uuidv4(),
        sales_order_id: salesOrderId,
        product_id: item.product_id,
        product_uom_id: productUomRow.id,
        custom_description: item.custom_description?.trim() || null,
        notes: item.notes?.trim() || null,
          measure: item.measure ? Number(item.measure) : null,
          freight_list_id: item.freight_list_id ?? null,
        quantity: item.quantity,
        quantity_base_uom: qty_base,
        base_uom_id: baseUomRow.uom_catalog_id,
        unit_price: roundUnitAmount(item.unit_price),
        discount_percentage: discountAmounts.discount_percentage,
        discount_unit: discountAmounts.discount_unit,
        product_discount_id: discountAmounts.product_discount_id,
        iva_percentage: iva_pct,
        iva_unit:
            Number(item.quantity) > 0
              ? line_iva / Number(item.quantity)
              : (Math.max(Number(item.unit_price) - discountAmounts.discount_unit, 0) * iva_pct) / 100,
        ieps_percentage: ieps_pct,
        ieps_unit:
            Number(item.quantity) > 0
              ? line_ieps / Number(item.quantity)
              : (Math.max(Number(item.unit_price) - discountAmounts.discount_unit, 0) * ieps_pct) / 100,
        created_by: userId,
      });
      await qr.manager.save(SalesOrderDetail, detail);
      saved.push(detail);
    }
    return saved;
  }

  private resolveCanEditLines(
    status: string | undefined,
    controlDesk: {
      status?: string | null;
      position?: { id?: string } | null;
      progress?: { warehouses_done?: number };
    } | null,
    fullEdit = false,
  ): boolean {
    if (fullEdit) return EDITABLE_LINE_STATUSES.includes(status ?? '');
    if (status === 'Creada' || status === 'Reservada') {
      return !controlDesk?.position?.id;
    }
    if (status !== 'En Selección') {
      return false;
    }
    if (controlDesk?.position?.id) {
      return false;
    }
    if (!controlDesk) {
      return true;
    }
    if (controlDesk.status && controlDesk.status !== 'released') {
      return false;
    }
    return (controlDesk.progress?.warehouses_done ?? 0) <= 0;
  }

  private lineAllocationChanged(
    line: SalesOrderDetail,
    dto: UpdateSalesOrderLineItemDto,
  ): boolean {
    if (dto.product_uom_id !== undefined && dto.product_uom_id !== line.product_uom_id) {
      return true;
    }
    if (dto.quantity === undefined) {
      return false;
    }
    return Math.abs(Number(dto.quantity) - Number(line.quantity)) > 0.0000001;
  }

  private async assertLineItemsEditable(
    qr: QueryRunner,
    so: SalesOrder,
    job: ControlDeskJob | null,
    rules: SalesOrderRules,
  ): Promise<void> {
    if (!EDITABLE_LINE_STATUSES.includes(so.general_status)) {
      throw new BadRequestException(
        `La orden está ${so.general_status}: sus productos ya no se pueden cambiar.`,
      );
    }
    await this.assertNoRedeliveries(qr.manager, so.id);
    if (!rules.full_edit) {
      this.controlDeskLifecycle.assertJobEditable(job);
      return;
    }
    // Con la edición completa se puede cambiar aunque el almacén ya esté surtiendo; facturada no.
    const invoices = await qr.manager.query(
      `SELECT 1 FROM electronic_invoices
        WHERE tenant_id = ? AND ((source_module = 'sales_orders' AND source_id = ?)
            OR id IN (SELECT electronic_invoice_id FROM electronic_invoice_orders WHERE tenant_id = ? AND sales_order_id = ?))
          AND tipo_comprobante = 'I' AND ${LIVE_INVOICE_SQL} LIMIT 1`,
      [so.tenant_id, so.id, so.tenant_id, so.id],
    );
    if (invoices.length) {
      throw new BadRequestException('La orden ya tiene factura: cancélala antes de cambiar los productos.');
    }
  }

  /** Con una entrega ya hecha, sus productos no se cambian: solo la reposición o la devolución. */
  private async assertNoRedeliveries(manager: EntityManager, salesOrderId: string): Promise<void> {
    if (await manager.count(SalesOrderRedelivery, { where: { sales_order_id: salesOrderId } })) {
      throw new BadRequestException('La orden ya tuvo una entrega: sus productos no se pueden cambiar.');
    }
  }

  private applyPersistedLineTaxes(line: SalesOrderDetail): void {
    const qty = Number(line.quantity || 0);
    if (qty <= 0) {
      const unit = Math.max(Number(line.unit_price || 0) - Number(line.discount_unit || 0), 0);
      line.iva_unit = (unit * Number(line.iva_percentage || 0)) / 100;
      line.ieps_unit = (unit * Number(line.ieps_percentage || 0)) / 100;
      return;
    }
    const lineSubtotal = qty * Number(line.unit_price || 0);
    const lineDiscount = qty * Number(line.discount_unit || 0);
    const taxable = Math.max(lineSubtotal - lineDiscount, 0);
    const lineIva = (taxable * Number(line.iva_percentage || 0)) / 100;
    const lineIeps = (taxable * Number(line.ieps_percentage || 0)) / 100;
    line.iva_unit = lineIva / qty;
    line.ieps_unit = lineIeps / qty;
  }

  /**
   * Recalcula totales de la OV. Mesa de Control la usa al pesar (skipCreditCheck: el ajuste por
   * peso real no se bloquea por el anticipo del crédito).
   */
  async recomputeTotals(
    qr: QueryRunner,
    salesOrderId: string,
    tenantId: string,
    userId: string,
    options: { skipCreditCheck?: boolean } = {},
  ): Promise<void> {
    const so = await qr.manager.findOne(SalesOrder, { where: { id: salesOrderId, tenant_id: tenantId } });
    if (!so) {
      throw new NotFoundException(`Sales order not found: ${salesOrderId}`);
    }
    const previousTotal = Number(so.total || 0);

    const details = await qr.manager.find(SalesOrderDetail, { where: { sales_order_id: salesOrderId } });
    let subtotal = 0;
    let discount_total = 0;
    let iva_total = 0;
    let ieps_total = 0;
    for (const detail of details) {
      const qty = Number(detail.quantity || 0);
      const line_subtotal = qty * Number(detail.unit_price || 0);
      const line_discount = qty * Number(detail.discount_unit || 0);
      const taxable_subtotal = Math.max(line_subtotal - line_discount, 0);
      subtotal += line_subtotal;
      discount_total += line_discount;
      iva_total += (taxable_subtotal * Number(detail.iva_percentage || 0)) / 100;
      ieps_total += (taxable_subtotal * Number(detail.ieps_percentage || 0)) / 100;
    }
    so.subtotal = subtotal;
    so.discount_total = discount_total;

    const netSubtotal = subtotal - discount_total;
    if (so.global_discount_id) {
      const discount = await this.globalDiscountService.findByIdForOrder(
        so.global_discount_id,
        tenantId,
      );
      so.global_discount_amount = calculateGlobalDiscountAmount(netSubtotal, discount);
    } else {
      so.global_discount_amount = 0;
    }

    so.iva_total = iva_total;
    so.ieps_total = ieps_total;
    so.total = this.computeOrderTotal(
      subtotal,
      discount_total,
      Number(so.global_discount_amount) || 0,
      iva_total,
      ieps_total,
    );
    if (!options.skipCreditCheck) {
      await this.assertOrderAdvanceCredit(so, tenantId, previousTotal, Number(so.total || 0));
    }
    await qr.manager.update(
      SalesOrder,
      { id: salesOrderId },
      {
        subtotal: so.subtotal,
        discount_total: so.discount_total,
        global_discount_amount: so.global_discount_amount,
        iva_total: so.iva_total,
        ieps_total: so.ieps_total,
        total: so.total,
        updated_by: userId,
      },
    );
  }

  private async assertOrderAdvanceCredit(
    order: SalesOrder,
    tenantId: string,
    previousTotal: number,
    nextTotal: number,
  ): Promise<void> {
    if (!order.is_credit || !order.customer_id || !order.fiscal_configuration_id) {
      return;
    }
    if (Math.abs(nextTotal - previousTotal) <= 0.009) {
      return;
    }
    const coverage = await this.customerCreditService.advanceCoverageForOrder(tenantId, order.id);
    if (!coverage.hasAdvance) {
      return;
    }
    await this.customerCreditService.assertAdvanceCreditFits({
      tenantId,
      customerId: order.customer_id,
      fiscalConfigurationId: order.fiscal_configuration_id,
      currency: order.currency,
      exchangeRate: Number(order.exchange_rate),
      createdAt: order.created_at,
      previousPending: advanceCreditPending(previousTotal, coverage.requested, coverage.paid),
      nextPending: advanceCreditPending(nextTotal, coverage.requested, coverage.paid),
    });
  }

  private async resolveSalesOrderCustomerId(
    tenantId: string,
    rawCustomerId: number | null | undefined,
    isPosSale: boolean,
  ): Promise<number> {
    if (rawCustomerId != null && Number(rawCustomerId) > 0) {
      const id = Math.floor(Number(rawCustomerId));
      const byId = await this.customerRepo.findOne({
        where: { id, tenant_id: tenantId },
      });
      if (byId) {
        return byId.id;
      }
      const byLegacy = await this.customerRepo.findOne({
        where: { legacy_customer_id: id, tenant_id: tenantId },
      });
      if (byLegacy) {
        return byLegacy.id;
      }
      throw new BadRequestException('Cliente no válido');
    }
    if (!isPosSale) {
      throw new BadRequestException('Las órdenes manuales requieren customer_id');
    }
    return this.posShiftsService.resolveWalkInCustomerId(tenantId);
  }

  async regenerateDocumentoOriginal(
    id: string,
    tenantId: string,
    userId: string,
    language: DocumentLanguage,
    keepPrevious = false,
  ): Promise<{ success: boolean; message: string; document_language: DocumentLanguage; keep_previous: boolean }> {
    const salesOrder = await this.findOne(id, tenantId);

    if (!keepPrevious) {
      await this.deleteDocumentsByType(id, SalesOrderService.DOC_TYPE_DOCUMENTO_ORIGINAL);
      await this.deleteDocumentsByTypeNames(id, SalesOrderService.DOC_TYPE_NAMES_ENTREGA);
    }

    const fullOrder = await this.loadOrderForPdf(id, tenantId);
    if (!fullOrder) {
      throw new NotFoundException(`Sales order not found: ${id}`);
    }

    const pdfBuffer = await this.pdfService.generatePdf(fullOrder, language, {
      selfInvoice: await this.resolveSelfInvoiceForPdf(fullOrder),
    });
    const uploadResult = await this.pdfService.uploadPdfToS3(
      fullOrder,
      pdfBuffer,
      'DOCUMENTO_ORIGINAL',
    );

    await this.documentsService.uploadDocument(
      id,
      SalesOrderService.DOC_TYPE_DOCUMENTO_ORIGINAL,
      `DOCUMENTO_ORIGINAL_${salesOrder.folio}_${language}.pdf`,
      uploadResult.s3Key,
      pdfBuffer.length,
      'application/pdf',
      userId,
      language,
    );

    await this.generateAndUploadDeliveryPdf(fullOrder, id, userId, language);

    return {
      success: true,
      message: 'DOCUMENTO_ORIGINAL regenerado exitosamente',
      document_language: language,
      keep_previous: keepPrevious,
    };
  }

  async regenerateDocumentoOriginalPreservingLanguage(
    id: string,
    tenantId: string,
    userId: string,
  ): Promise<{ success: boolean; message: string; document_language: DocumentLanguage }> {
    const language = await this.documentsService.getLastDocumentLanguage(
      id,
      SalesOrderService.DOC_TYPE_DOCUMENTO_ORIGINAL,
    );
    return this.regenerateDocumentoOriginal(id, tenantId, userId, language);
  }

  private async collectionActions(
    so: SalesOrder,
    tenantId: string,
  ): Promise<CollectionActionState> {
    const branchId = so.billing_branch_id;
    let hasOpenShift = false;
    let onOpenShift = false;
    if (branchId) {
      const caja = await this.posShiftsService.resolveBranchCajaShift(tenantId, branchId);
      hasOpenShift = !!caja.shift && !caja.queued;
      onOpenShift =
        hasOpenShift &&
        so.pos_daily_shift_id === caja.shift?.id &&
        so.general_status === 'Surtida';
    }
    const hasCollection = !!(await this.posCollectionRepo.findOne({
      where: { sales_order_id: so.id, tenant_id: tenantId },
    }));
    const hasPayments =
      (await this.paymentRepo.count({ where: { sales_order_id: so.id } })) > 0;
    const vigentes = await this.electronicInvoiceService.findVigenteBySource(
      tenantId,
      'sales_orders',
      so.id,
    );
    const actions = resolveCollectionActions({
      fromQuotation: !!so.converted_from_quotation_id,
      generalStatus: so.general_status,
      paymentStatus: so.payment_status,
      salesOrderType: so.sales_order_type,
      onOpenShift,
      hasCollection,
      hasPayments,
      hasVigenteInvoice: vigentes.length > 0,
      hasOpenShift,
    });
    if (actions.canSend && !(await this.manualOrdersGoToCaja(so.fiscal_configuration_id))) {
      return {
        ...actions,
        canSend: false,
        sendBlockedReason: 'Esta razón social no cobra órdenes manuales en caja',
      };
    }
    return actions;
  }

  /** Configuración por razón social; sin razón social se conserva el comportamiento de siempre. */
  private async manualOrdersGoToCaja(fiscalConfigurationId: string | null | undefined): Promise<boolean> {
    if (!fiscalConfigurationId) return true;
    const [row] = await this.dataSource.query(
      `SELECT manual_orders_to_caja AS flag FROM fiscal_configurations WHERE id = ? LIMIT 1`,
      [fiscalConfigurationId],
    );
    return row ? Number(row.flag) === 1 : true;
  }

  private async describeAdvance(
    so: SalesOrder,
    tenantId: string,
  ): Promise<{
    enabled: boolean;
    summary: AdvanceInvoiceSummary | null;
    canStamp: boolean;
    canApply: boolean;
  }> {
    // Nuevo anticipo: submódulo Anticipos + casilla de la razón social. Aplicar uno ya
    // facturado solo pide la casilla, para no dejar anticipos cobrados sin aplicar.
    const configured = Boolean(so.fiscal_configuration?.advance_invoicing_enabled);
    const enabled = await isAdvanceInvoicingEnabled(
      (sql, params) => this.dataSource.query(sql, params),
      so.fiscal_configuration,
    );
    let invoice = so.advance_invoice_id
      ? await this.electronicInvoiceService.findOne(so.advance_invoice_id, tenantId).catch(() => null)
      : null;
    if (!invoice) {
      invoice = await this.advanceCfdi.findVigenteAdvance(tenantId, 'sales_orders', so.id);
    }
    const summary = await this.advanceCfdi.summarize(tenantId, invoice);
    const vigente =
      !!summary && summary.sat_status !== 'Cancelado' && summary.stamp_status !== 'cancelled';
    return {
      enabled,
      summary: vigente ? summary : null,
      canStamp:
        enabled && so.general_status !== 'Cancelada' && !vigente && !!so.customer?.fiscal_rfc,
      canApply:
        configured && so.general_status !== 'Cancelada' && !!summary && !summary.applied && vigente,
    };
  }

  async setControlDesk(
    id: string,
    enabled: boolean,
    tenantId: string,
    userId: string,
  ): Promise<SalesOrder> {
    const qr = this.dataSource.createQueryRunner();
    await qr.connect();
    await qr.startTransaction();
    try {
      const so = await qr.manager.findOne(SalesOrder, {
        where: { id, tenant_id: tenantId },
        relations: ['line_items', 'line_items.batch_allocations'],
      });
      if (!so) {
        throw new NotFoundException('Orden de venta no encontrada');
      }
      if (so.sales_order_type === 'POS' || so.sale_scope === SalesOrderSaleScope.Services) {
        throw new BadRequestException('Esta orden no pasa por Mesa de Control');
      }
      await this.assertNoRedeliveries(qr.manager, so.id);
      if (!so.billing_branch_id) {
        throw new BadRequestException('La orden necesita sucursal para entrar a Mesa de Control');
      }
      const allowed = enabled
        ? ['Reservada', 'En Selección']
        : ['Reservada', 'En Selección'];
      if (!allowed.includes(so.general_status)) {
        throw new BadRequestException(
          enabled
            ? 'Solo una orden Reservada puede entrar a Mesa de Control'
            : 'Esta orden ya no se puede sacar de Mesa de Control',
        );
      }
      if (enabled && so.requires_selection_assembly && so.general_status === 'En Selección') {
        await qr.commitTransaction();
        return this.findOne(id, tenantId);
      }

      const details = so.line_items ?? [];
      if (enabled) {
        so.requires_selection_assembly = true;
        so.general_status = 'Reservada';
      } else {
        const allocations = details.flatMap((line) => line.batch_allocations ?? []);
        if (allocations.length) {
          await this.fulfillmentService.releaseAllocations(allocations, qr.manager);
        }
        so.requires_selection_assembly = false;
        so.general_status = 'Creada';
      }
      so.updated_by = userId;
      await qr.manager.save(SalesOrder, so);

      await this.controlDeskLifecycle.syncJobForSalesOrder(qr.manager, {
        tenantId,
        userId,
        salesOrder: so,
        details,
        requiresSelection: enabled,
      });

      if (!enabled) {
        const goods = await this.filterGoodsDetails(qr, details);
        if (goods.length) {
          await this.fulfillOrderLines(
            qr,
            so.id,
            { billingBranchId: so.billing_branch_id },
            goods,
            userId,
            undefined,
            true,
          );
        }
      }

      await qr.commitTransaction();
      return this.findOne(id, tenantId);
    } catch (err) {
      await qr.rollbackTransaction();
      throw err;
    } finally {
      await qr.release();
    }
  }

  async sendToCollection(id: string, tenantId: string, userId: string): Promise<SalesOrder> {
    const so = await this.findOne(id, tenantId);
    const actions = await this.collectionActions(so, tenantId);
    if (!actions.canSend) {
      throw new BadRequestException(actions.sendBlockedReason || 'No se puede enviar a cobranza');
    }
    const branchId = so.billing_branch_id;
    if (!branchId) {
      throw new BadRequestException('La orden no tiene sucursal');
    }
    const caja = await this.posShiftsService.resolveBranchCajaShift(tenantId, branchId);
    if (!caja.shift || caja.queued) {
      throw new BadRequestException('No hay corte abierto en la sucursal');
    }

    const qr = this.dataSource.createQueryRunner();
    await qr.connect();
    await qr.startTransaction();
    try {
      const allocations = (so.line_items ?? []).flatMap((line) => line.batch_allocations ?? []);
      if (!allocations.length) {
        try {
          await this.fulfillOrderLines(
            qr,
            so.id,
            { billingBranchId: branchId },
            so.line_items ?? [],
            userId,
            undefined,
            true,
          );
        } catch (error) {
          const message = error instanceof Error ? error.message : '';
          if (!message.includes('no tiene líneas de inventario')) {
            throw error;
          }
        }
      }
      await qr.manager.update(SalesOrder, { id: so.id }, {
        sales_order_type: 'POS',
        pos_stage: SalesOrderPosStage.Caja,
        pos_daily_shift_id: caja.shift.id,
        general_status: 'Surtida',
        payment_status: 'Pendiente',
        updated_by: userId,
      });
      await qr.commitTransaction();
      const sent = await this.findOne(id, tenantId);
      this.posShiftsService.notifyCajaArrived({
        tenantId,
        branchId: sent.billing_branch_id,
        id: sent.id,
        kind: 'sale',
        folio: sent.folio,
      });
      return sent;
    } catch (error) {
      await qr.rollbackTransaction();
      throw error;
    } finally {
      await qr.release();
    }
  }

  async withdrawFromCollection(id: string, tenantId: string, userId: string): Promise<SalesOrder> {
    const so = await this.findOne(id, tenantId);
    const actions = await this.collectionActions(so, tenantId);
    if (!actions.canWithdraw) {
      throw new BadRequestException(
        actions.withdrawBlockedReason || 'No se puede quitar de cobranza',
      );
    }

    const qr = this.dataSource.createQueryRunner();
    await qr.connect();
    await qr.startTransaction();
    try {
      await qr.manager.update(SalesOrder, { id: so.id }, {
        sales_order_type: 'MANUAL',
        pos_stage: null,
        pos_daily_shift_id: null,
        general_status: 'Creada',
        payment_status: 'Pendiente',
        updated_by: userId,
      });
      await qr.commitTransaction();
      return this.findOne(id, tenantId);
    } catch (error) {
      await qr.rollbackTransaction();
      throw error;
    } finally {
      await qr.release();
    }
  }

  private allocationScope(so: {
    warehouse_id?: string | null;
    billing_branch_id?: string | null;
    sales_order_type?: string | null;
  }): { warehouseId?: string | null; billingBranchId?: string | null } {
    // POS muestra stock agregado de la sucursal; FIFO debe usar los mismos almacenes.
    if (so.sales_order_type === 'POS' && so.billing_branch_id) {
      return { billingBranchId: so.billing_branch_id };
    }
    if (so.warehouse_id) {
      return { warehouseId: so.warehouse_id };
    }
    return { billingBranchId: so.billing_branch_id };
  }

  private async loadCreationFields(tenantId: string): Promise<SalesOrderCreationFields> {
    try {
      const row = await this.dataSource.getRepository(SalesOrderCreationSettings).findOne({
        where: { tenant_id: tenantId },
      });
      return normalizeSalesOrderCreationFields(row?.fields);
    } catch {
      return normalizeSalesOrderCreationFields(undefined);
    }
  }

  /** Reglas propias de la organización (sin configuración = todo como siempre). */
  async loadRules(tenantId: string): Promise<SalesOrderRules> {
    try {
      const row = await this.dataSource.getRepository(SalesOrderCreationSettings).findOne({
        where: { tenant_id: tenantId },
      });
      return readSalesOrderRules(row?.fields);
    } catch {
      return readSalesOrderRules(undefined);
    }
  }

  /** Cantidad 0 («por pesar») solo en órdenes manuales de organizaciones con esa regla. */
  private async assertLineQuantities(
    tenantId: string,
    items: { quantity?: number }[] | undefined,
    isPosSale: boolean,
    rules?: SalesOrderRules,
  ): Promise<void> {
    const open = (items ?? []).some((item) => item.quantity !== undefined && !(Number(item.quantity) > 0));
    if (!open) return;
    if (!isPosSale && (rules ?? (await this.loadRules(tenantId))).allow_zero_quantity) return;
    throw new BadRequestException('La cantidad de cada producto debe ser mayor a cero.');
  }

  private async applyCreationDefaults(
    tenantId: string,
    dto: CreateSalesOrderDto,
    isPosSale: boolean,
  ): Promise<void> {
    if (isPosSale) {
      if (!dto.expected_delivery_date) {
        throw new BadRequestException('La fecha de entrega es obligatoria');
      }
      return;
    }

    const fields = await this.loadCreationFields(tenantId);

    if (!dto.expected_delivery_date) {
      const field = fields.expected_delivery_date;
      if (field.visible && field.required) {
        throw new BadRequestException('La fecha de entrega es obligatoria');
      }
      dto.expected_delivery_date = resolveDeliveryDateDefault(field.default_value);
    }
    if (!dto.sale_scope && !fields.sale_scope.visible) {
      const value = fields.sale_scope.default_value;
      if (value === 'inventory' || value === 'services' || value === 'combined') {
        dto.sale_scope = value;
      }
    }
    if (!dto.currency && !fields.currency.visible) {
      dto.currency = fields.currency.default_value === 'USD' ? 'USD' : 'MXN';
    }
    if (dto.requires_selection_assembly == null && !fields.requires_selection_assembly.visible) {
      dto.requires_selection_assembly = fields.requires_selection_assembly.default_value === true;
    }
    if (dto.for_shipping == null && !fields.for_shipping.visible) {
      dto.for_shipping = fields.for_shipping.default_value === true;
    }
    if ((dto.notes == null || dto.notes === '') && !fields.notes.visible) {
      const note = fields.notes.default_value;
      if (typeof note === 'string' && note.trim()) {
        dto.notes = note.trim();
      }
    }
  }

  private async resolveImplicitBillingBranchId(
    tenantId: string,
    fiscalConfigurationId: string,
    userId: string,
    fields: SalesOrderCreationFields,
  ): Promise<string | null> {
    const fiscal = await this.dataSource.getRepository(FiscalConfiguration).findOne({
      where: { id: fiscalConfigurationId, tenant_id: tenantId },
    });
    if (!fiscal) return null;

    const branches = await this.billingBranchRepo.find({
      where: { fiscal_configuration_id: fiscalConfigurationId },
      order: { code: 'ASC' },
    });
    if (!branches.length) return null;

    const hidden = !fields.billing_branch_id.visible;
    if (!hidden && branches.length !== 1) return null;

    const assignments = await this.dataSource.getRepository(UserBillingBranch).find({
      where: { tenant_id: tenantId, user_id: userId },
    });
    const primaryId =
      assignments.find((row) => row.is_primary)?.billing_branch_id ??
      assignments[0]?.billing_branch_id ??
      null;
    const inFiscal = (id: string | null) => !!id && branches.some((branch) => branch.id === id);
    if (inFiscal(primaryId)) return primaryId;

    const assigned = branches.find((branch) =>
      assignments.some((row) => row.billing_branch_id === branch.id),
    );
    if (assigned) return assigned.id;
    return branches[0].id;
  }

  private async resolveSalesOrderLocation(
    tenantId: string,
    dto: CreateSalesOrderDto,
    isPosSale: boolean,
    userId?: string,
  ): Promise<{
    fiscalConfigurationId: string;
    billingBranchId: string;
    warehouseId: string | null;
  }> {
    if (isPosSale) {
      if (!dto.warehouse_id) {
        throw new BadRequestException('Las ventas POS requieren warehouse_id');
      }

      const warehouse = await this.warehouseRepo.findOne({
        where: { id: dto.warehouse_id, tenant_id: tenantId },
        relations: ['billing_branch'],
      });
      if (!warehouse) {
        throw new BadRequestException('Almacén no encontrado');
      }

      const branch = warehouse.billing_branch;
      if (!branch) {
        throw new BadRequestException('El almacén no pertenece a ninguna sucursal');
      }

      const billingBranchId = dto.billing_branch_id ?? branch.id;
      if (billingBranchId !== branch.id) {
        throw new BadRequestException('El almacén no pertenece a la sucursal seleccionada');
      }
      if (branch.fiscal_configuration_id !== dto.fiscal_configuration_id) {
        throw new BadRequestException(
          'La sucursal del almacén no pertenece a la razón social seleccionada',
        );
      }

      return {
        fiscalConfigurationId: dto.fiscal_configuration_id,
        billingBranchId,
        warehouseId: warehouse.id,
      };
    }

    let billingBranchId = dto.billing_branch_id ?? null;
    let warehouseId = dto.warehouse_id ?? null;

    if (!billingBranchId && warehouseId) {
      const warehouse = await this.warehouseRepo.findOne({
        where: { id: warehouseId, tenant_id: tenantId },
      });
      if (!warehouse) {
        throw new BadRequestException('Almacén no encontrado');
      }
      if (!warehouse.billing_branch_id) {
        throw new BadRequestException('El almacén no pertenece a ninguna sucursal');
      }
      billingBranchId = warehouse.billing_branch_id;
    }

    if (!billingBranchId && userId) {
      const fields = await this.loadCreationFields(tenantId);
      billingBranchId = await this.resolveImplicitBillingBranchId(
        tenantId,
        dto.fiscal_configuration_id,
        userId,
        fields,
      );
    }

    if (!billingBranchId) {
      throw new BadRequestException('La sucursal es obligatoria');
    }

    const branch = await this.billingBranchRepo.findOne({
      where: { id: billingBranchId },
      relations: ['fiscal_configuration'],
    });
    if (!branch || branch.fiscal_configuration?.tenant_id !== tenantId) {
      throw new BadRequestException('Sucursal no encontrada');
    }
    if (branch.fiscal_configuration_id !== dto.fiscal_configuration_id) {
      throw new BadRequestException(
        'La sucursal no pertenece a la razón social seleccionada',
      );
    }

    if (warehouseId) {
      const warehouse = await this.warehouseRepo.findOne({
        where: { id: warehouseId, tenant_id: tenantId },
      });
      if (!warehouse) {
        throw new BadRequestException('Almacén no encontrado');
      }
      if (warehouse.billing_branch_id !== billingBranchId) {
        throw new BadRequestException('El almacén no pertenece a la sucursal seleccionada');
      }
    }

    return {
      fiscalConfigurationId: dto.fiscal_configuration_id,
      billingBranchId,
      warehouseId,
    };
  }
}
