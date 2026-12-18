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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.QuotationAdvanceInvoiceService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const quotation_entity_1 = require("../../../entities/quotations/quotation.entity");
const sales_order_entity_1 = require("../../../entities/sales-orders/sales-order.entity");
const advance_cfdi_service_1 = require("../../electronic-invoicing/services/advance-cfdi.service");
const electronic_invoice_service_1 = require("../../electronic-invoicing/services/electronic-invoice.service");
const advance_cfdi_util_1 = require("../../electronic-invoicing/utils/advance-cfdi.util");
const pos_shifts_service_1 = require("../../pos-shifts/pos-shifts.service");
const pos_caja_recall_hub_1 = require("../../pos-shifts/pos-caja-recall.hub");
const sales_order_pos_stage_enum_1 = require("../../../entities/sales-orders/sales-order-pos-stage.enum");
const advance_shift_payment_service_1 = require("../../pos-shifts/services/advance-shift-payment.service");
const advance_payment_method_util_1 = require("../../pos-shifts/utils/advance-payment-method.util");
const pos_sale_payment_method_enum_1 = require("../../../entities/pos/pos-sale-payment-method.enum");
const fiscal_invoice_readiness_util_1 = require("../../customers/utils/fiscal-invoice-readiness.util");
const advance_cfdi_util_2 = require("../../electronic-invoicing/utils/advance-cfdi.util");
const pos_sale_collection_mapper_1 = require("../../pos-shifts/mappers/pos-sale-collection.mapper");
const advance_receptor_util_1 = require("../../electronic-invoicing/utils/advance-receptor.util");
const cfdi_regimen_person_util_1 = require("../../electronic-invoicing/utils/cfdi-regimen-person.util");
const tenant_submodule_util_1 = require("../../rbac/utils/tenant-submodule.util");
let QuotationAdvanceInvoiceService = class QuotationAdvanceInvoiceService {
    quotationRepo;
    salesOrderRepo;
    advanceCfdi;
    electronicInvoiceService;
    posShiftsService;
    advancePayments;
    cajaRecallHub;
    constructor(quotationRepo, salesOrderRepo, advanceCfdi, electronicInvoiceService, posShiftsService, advancePayments, cajaRecallHub) {
        this.quotationRepo = quotationRepo;
        this.salesOrderRepo = salesOrderRepo;
        this.advanceCfdi = advanceCfdi;
        this.electronicInvoiceService = electronicInvoiceService;
        this.posShiftsService = posShiftsService;
        this.advancePayments = advancePayments;
        this.cajaRecallHub = cajaRecallHub;
    }
    async collectionPreview(id, tenantId) {
        const quotation = await this.requireQuotation(id, tenantId);
        const branch = quotation.billing_branch ?? quotation.warehouse?.billing_branch ?? null;
        const branchId = quotation.billing_branch_id ?? branch?.id ?? null;
        if (!branchId) {
            throw new common_1.BadRequestException('La cotización no tiene sucursal');
        }
        const caja = await this.posShiftsService.resolveBranchCajaShift(tenantId, branchId);
        const shift = caja.shift && !caja.queued ? caja.shift : null;
        return {
            billing_branch_id: branchId,
            sucursal: branch?.code ?? null,
            open_shift: shift
                ? { id: shift.id, shift_date: shift.shift_date }
                : null,
        };
    }
    async hasVigenteAdvance(quotation) {
        const advance = await this.advanceCfdi.findVigenteAdvance(quotation.tenant_id, 'quotations', quotation.id);
        return Boolean(advance);
    }
    async describe(quotation) {
        const enabled = await (0, tenant_submodule_util_1.isAdvanceInvoicingEnabled)((sql, params) => this.quotationRepo.query(sql, params), quotation.fiscal_configuration);
        const advance = await this.advanceCfdi.findVigenteAdvance(quotation.tenant_id, 'quotations', quotation.id);
        const summary = await this.advanceCfdi.summarize(quotation.tenant_id, advance);
        const payment = summary
            ? await this.advancePayments.describeQuotationPayment(quotation.tenant_id, quotation.id)
            : null;
        const blocks = !!summary && quotation.general_status === 'Creada';
        return {
            enabled,
            summary,
            canStamp: enabled &&
                quotation.general_status === 'Creada' &&
                !summary &&
                !!quotation.customer?.fiscal_rfc,
            blocksCancel: blocks,
            blocksEdit: blocks,
            payment,
        };
    }
    async list(id, tenantId) {
        await this.requireQuotation(id, tenantId);
        return this.electronicInvoiceService.findBySource(tenantId, 'quotations', id);
    }
    async collectFromPos(id, tenantId, userId, dto) {
        if (dto.payment_method === pos_sale_payment_method_enum_1.PosSalePaymentMethod.CREDIT) {
            throw new common_1.BadRequestException('El anticipo no se cobra a crédito');
        }
        const collector = await this.posShiftsService.resolveCollectingUser(tenantId, userId, dto.collected_by_user_id);
        const collectorId = collector.id;
        let quotation = await this.requireQuotation(id, tenantId);
        if (dto.customer_id && Number(dto.customer_id) !== Number(quotation.customer_id)) {
            await this.quotationRepo.update({ id: quotation.id, tenant_id: tenantId }, { customer_id: dto.customer_id });
            quotation = await this.requireQuotation(id, tenantId);
        }
        const requested = Number(quotation.advance_requested_total || 0);
        if (requested <= 0) {
            throw new common_1.BadRequestException('Esta cotización no tiene un anticipo por cobrar');
        }
        if (!this.advanceIsStillPayable(quotation.general_status)) {
            throw new common_1.BadRequestException('La cotización ya no está pendiente de anticipo');
        }
        if (!(0, sales_order_pos_stage_enum_1.isPosStageInCaja)(quotation.pos_stage)) {
            throw new common_1.ConflictException(this.cajaRecallHub.messageFor(tenantId, 'advance', quotation.id, quotation.folio));
        }
        const readiness = (0, fiscal_invoice_readiness_util_1.getFiscalInvoiceReadiness)(quotation.customer);
        if (!readiness.fiscal_ready_for_invoice) {
            throw new common_1.BadRequestException('El cliente no tiene los datos fiscales para facturar el anticipo');
        }
        const existing = await this.advanceCfdi.findVigenteAdvance(tenantId, 'quotations', quotation.id);
        if (existing) {
            throw new common_1.BadRequestException('Ese anticipo ya fue cobrado y timbrado');
        }
        const payment = await this.posShiftsService.normalizeCollectPayment(tenantId, dto, requested);
        const cashMxn = Number((payment.amountCashMxn +
            payment.amountCashUsd * (payment.usdExchangeRate ?? 0)).toFixed(2));
        const checkMxn = Number((payment.amountCheckMxn +
            payment.amountCheckUsd * (payment.usdExchangeRate ?? 0)).toFixed(2));
        const formaPago = (0, advance_payment_method_util_1.formaPagoFromAdvancePayment)(dto.payment_method, {
            cashMxn,
            transferMxn: payment.amountTransferMxn,
            cardMxn: payment.amountCardMxn,
            checkMxn,
            cardFormaPago: (0, advance_payment_method_util_1.cardFormaPagoFromKinds)(payment.cardPayments.map((item) => item.card_kind)),
        });
        if (!formaPago) {
            throw new common_1.BadRequestException('El anticipo se cobra en efectivo, tarjeta, transferencia, cheque o mixto');
        }
        const taxable = (0, advance_cfdi_util_2.taxableBaseOfDocument)(Number(quotation.subtotal), Number(quotation.discount_total), Number(quotation.global_discount_amount));
        const iva = (0, advance_cfdi_util_2.inferIvaPercentage)(Number(quotation.iva_total), taxable);
        const base = iva > 0 ? Number((requested / (1 + iva / 100)).toFixed(2)) : requested;
        const regimen = (0, cfdi_regimen_person_util_1.inferReceptorRegimen)(quotation.customer?.fiscal_rfc, quotation.customer?.fiscal_person_type, quotation.customer?.fiscal_regimen);
        const saved = await this.stamp(id, tenantId, collectorId, {
            base_amount: base,
            iva_percentage: iva,
            forma_pago: formaPago,
            uso_cfdi: quotation.advance_uso_cfdi || 'G01',
            metodo_pago: quotation.advance_metodo_pago || 'PUE',
            regimen_fiscal_receptor: regimen,
            environment: dto.stamp_environment === 'demo' || dto.stamp_environment === 'production'
                ? dto.stamp_environment
                : 'demo',
        }, {
            paymentMethod: dto.payment_method,
            amountCashMxn: cashMxn,
            amountTransferMxn: payment.amountTransferMxn,
            amountCardMxn: payment.amountCardMxn,
            amountCheckMxn: checkMxn,
            cardPayments: payment.cardPayments,
            transferPayments: payment.transferPayments,
            payer: payment.payer,
        });
        return {
            folio: quotation.folio,
            customer_name: quotation.customer?.fiscal_razon_social ||
                quotation.customer?.name ||
                null,
            change_cash_mxn: payment.changeCashMxn,
            change_cash_usd: payment.changeCashUsd,
            usd_exchange_rate: payment.usdExchangeRate,
            invoice_id: saved.id,
        };
    }
    async stamp(id, tenantId, userId, dto, collected) {
        const quotation = await this.requireQuotation(id, tenantId);
        if (quotation.pos_stage === sales_order_pos_stage_enum_1.SalesOrderPosStage.Ventas) {
            throw new common_1.ConflictException(this.cajaRecallHub.messageFor(tenantId, 'advance', quotation.id, quotation.folio));
        }
        if (!(await (0, tenant_submodule_util_1.isAdvanceInvoicingEnabled)((sql, params) => this.quotationRepo.query(sql, params), quotation.fiscal_configuration))) {
            throw new common_1.BadRequestException('Esta razón social no tiene activada la factura de anticipo');
        }
        if (!this.advanceIsStillPayable(quotation.general_status)) {
            throw new common_1.BadRequestException('Solo se factura anticipo de una cotización pendiente de cobro');
        }
        const alreadyStamped = await this.advanceCfdi.findVigenteAdvance(tenantId, 'quotations', quotation.id);
        if (alreadyStamped) {
            throw new common_1.BadRequestException('Ese anticipo ya fue cobrado y timbrado');
        }
        const branch = quotation.billing_branch ?? quotation.warehouse?.billing_branch ?? null;
        const branchId = quotation.billing_branch_id ?? branch?.id ?? null;
        if (!branchId) {
            throw new common_1.BadRequestException('La cotización no tiene sucursal');
        }
        const formaPago = dto.forma_pago ?? '01';
        const paymentMethod = collected?.paymentMethod ?? (0, advance_payment_method_util_1.paymentMethodFromFormaPago)(formaPago);
        if (!paymentMethod || paymentMethod === pos_sale_payment_method_enum_1.PosSalePaymentMethod.CREDIT) {
            throw new common_1.BadRequestException('La forma de pago del anticipo debe ser efectivo (01), cheque (02), transferencia (03), tarjeta (04 o 28) o mixto');
        }
        if (paymentMethod === pos_sale_payment_method_enum_1.PosSalePaymentMethod.MIXED && !collected) {
            throw new common_1.BadRequestException('La forma de pago del anticipo debe ser efectivo (01), cheque (02), transferencia (03) o tarjeta (04 o 28)');
        }
        const caja = await this.posShiftsService.resolveBranchCajaShift(tenantId, branchId);
        if (!caja.shift) {
            const sucursal = branch?.code ?? 'la sucursal';
            throw new common_1.BadRequestException(`No hay corte abierto en ${sucursal}. Abre el corte para registrar el dinero del anticipo.`);
        }
        const parties = this.parties(quotation);
        const saved = await this.advanceCfdi.stampAdvance(tenantId, userId, {
            sourceModule: 'quotations',
            sourceId: quotation.id,
            folio: quotation.folio,
            subtotal: Number(quotation.subtotal),
            discountTotal: Number(quotation.discount_total),
            globalDiscount: Number(quotation.global_discount_amount),
            ivaTotal: Number(quotation.iva_total),
            fiscalConfigurationId: quotation.fiscal_configuration_id,
            series: quotation.fiscal_configuration?.prefix,
            emisor: parties.emisor,
            receptor: parties.receptor,
        }, { ...dto, forma_pago: formaPago });
        await this.advancePayments.record({
            tenantId,
            userId,
            shiftId: caja.shift.id,
            invoiceId: saved.id,
            amountMxn: Number(saved.total),
            paymentMethod,
            amountCashMxn: collected?.amountCashMxn,
            amountTransferMxn: collected?.amountTransferMxn,
            amountCardMxn: collected?.amountCardMxn,
            amountCheckMxn: collected?.amountCheckMxn,
            cardPayments: collected?.cardPayments,
            transferPayments: collected?.transferPayments,
            payer: collected?.payer,
            documentFolio: quotation.folio,
            quotationId: quotation.id,
        });
        return saved;
    }
    async getPdf(id, invoiceId, tenantId, regenerate = false, preview = false) {
        await this.assertOwnedInvoice(id, invoiceId, tenantId);
        return this.electronicInvoiceService.getPdfDownload(invoiceId, tenantId, regenerate, preview);
    }
    async getXml(id, invoiceId, tenantId) {
        await this.assertOwnedInvoice(id, invoiceId, tenantId);
        return this.electronicInvoiceService.getXmlDownload(invoiceId, tenantId);
    }
    async cancel(id, invoiceId, tenantId, userId, dto) {
        await this.requireQuotation(id, tenantId);
        const invoice = await this.electronicInvoiceService.findOne(invoiceId, tenantId);
        if (invoice.source_module !== 'quotations' || invoice.source_id !== id) {
            throw new common_1.NotFoundException('La factura no pertenece a esta cotización');
        }
        await this.advanceCfdi.assertAdvanceCancellable(tenantId, invoice);
        await this.advancePayments.assertVoidable(tenantId, invoiceId);
        const cancelled = await this.electronicInvoiceService.cancel(invoiceId, tenantId, userId, dto);
        this.assertCancelled(cancelled, 'la factura del anticipo');
        await this.advancePayments.voidByInvoice(tenantId, userId, invoiceId);
        await this.quotationRepo.update({ id, tenant_id: tenantId }, { pos_stage: sales_order_pos_stage_enum_1.SalesOrderPosStage.Ventas, pos_caja_opened_at: null, pos_caja_opened_by: null });
        return cancelled;
    }
    async cancelAdvanceChain(quotation, tenantId, userId, motivo) {
        const advance = await this.advanceCfdi.findVigenteAdvance(tenantId, 'quotations', quotation.id);
        if (!advance)
            return;
        await this.advancePayments.assertVoidable(tenantId, advance.id);
        const orderId = quotation.converted_to_sales_order_id;
        if (orderId) {
            const vigentes = await this.electronicInvoiceService.findVigenteBySource(tenantId, 'sales_orders', orderId);
            const chain = vigentes.filter((row) => row.related_advance_invoice_id === advance.id);
            const ordered = [
                ...chain.filter((row) => row.invoice_role === 'advance_application'),
                ...chain.filter((row) => row.invoice_role !== 'advance_application'),
            ];
            for (const invoice of ordered) {
                const result = await this.electronicInvoiceService.cancel(invoice.id, tenantId, userId, { motivo });
                this.assertCancelled(result, invoice.invoice_role === 'advance_application' ? 'la nota de crédito' : 'la factura de la mercancía');
            }
        }
        await this.cancel(quotation.id, advance.id, tenantId, userId, { motivo });
    }
    assertCancelled(invoice, label) {
        if (!this.electronicInvoiceService.isCfdiVigente(invoice))
            return;
        if (invoice.stamp_status === 'cancel_pending') {
            throw new common_1.BadRequestException(`El SAT dejó ${label} en espera de que el cliente acepte la cancelación. Vuelve a intentar cuando la acepte.`);
        }
        throw new common_1.BadRequestException(`No se pudo cancelar ${label}: ${invoice.stamp_error_message || 'Finkok no la canceló'}`);
    }
    async requireCloseableAdvance(quotation) {
        if (quotation.general_status !== 'Creada') {
            throw new common_1.BadRequestException('La cotización ya no está pendiente');
        }
        const advance = await this.advanceCfdi.findVigenteAdvance(quotation.tenant_id, 'quotations', quotation.id);
        if (!advance?.uuid) {
            throw new common_1.BadRequestException('Esta cotización no tiene anticipo cobrado');
        }
        const summary = await this.advanceCfdi.summarize(quotation.tenant_id, advance);
        if (summary?.applied || summary?.merchandise_invoice_id) {
            throw new common_1.BadRequestException('Ese anticipo ya se aplicó a una venta');
        }
        return advance;
    }
    async assertQuotationCancellable(quotation) {
        const advance = await this.advanceCfdi.findVigenteAdvance(quotation.tenant_id, 'quotations', quotation.id);
        if (advance) {
            const uuid = advance.uuid ? ` (UUID ${advance.uuid})` : '';
            throw new common_1.BadRequestException(`No se puede cancelar la cotización: tiene una factura de anticipo vigente${uuid}. Cancela la factura primero.`);
        }
    }
    async attachToSalesOrder(tenantId, userId, quotationId, salesOrderId, options) {
        const advance = await this.advanceCfdi.findVigenteAdvance(tenantId, 'quotations', quotationId);
        if (!advance)
            return null;
        await this.salesOrderRepo.update({ id: salesOrderId, tenant_id: tenantId }, { advance_invoice_id: advance.id });
        if (options?.applyPayment === false) {
            return null;
        }
        return this.advancePayments.attachQuotationPaymentToOrder(tenantId, userId, quotationId, salesOrderId);
    }
    async assertOwnedInvoice(id, invoiceId, tenantId) {
        await this.requireQuotation(id, tenantId);
        const invoice = await this.electronicInvoiceService.findOne(invoiceId, tenantId);
        if (invoice.source_module !== 'quotations' || invoice.source_id !== id) {
            throw new common_1.NotFoundException('La factura no pertenece a esta cotización');
        }
        return invoice;
    }
    async requireQuotation(id, tenantId) {
        const quotation = await this.quotationRepo.findOne({
            where: { id, tenant_id: tenantId },
            relations: ['customer', 'billing_branch', 'warehouse', 'warehouse.billing_branch', 'fiscal_configuration'],
        });
        if (!quotation) {
            throw new common_1.NotFoundException(`Cotización no encontrada: ${id}`);
        }
        return quotation;
    }
    parties(quotation) {
        const fiscal = quotation.fiscal_configuration;
        const branch = quotation.billing_branch ?? quotation.warehouse?.billing_branch ?? null;
        const lugar = (0, advance_cfdi_util_1.fiveDigitPostalCode)(branch?.postal_code);
        if (!fiscal?.rfc || !fiscal.razon_social || !fiscal.fiscal_regime) {
            throw new common_1.BadRequestException('La razón emisora no tiene RFC, nombre o régimen fiscal');
        }
        if (!lugar) {
            throw new common_1.BadRequestException('La sucursal no tiene código postal de expedición');
        }
        const customer = quotation.customer;
        const receptor = (0, advance_receptor_util_1.resolveAdvanceReceptor)(customer, lugar, {
            walkIn: !!customer && (0, pos_sale_collection_mapper_1.isWalkInCustomer)(customer),
            walkInName: quotation.walk_in_name,
        });
        return {
            emisor: {
                rfc: fiscal.rfc,
                nombre: fiscal.razon_social,
                regimen: fiscal.fiscal_regime,
                postalCode: lugar,
            },
            receptor: {
                rfc: receptor.rfc,
                nombre: receptor.nombre,
                regimen: receptor.regimen,
                postalCode: receptor.postalCode,
            },
        };
    }
    advanceIsStillPayable(status) {
        return status === 'Creada' || status === 'Convertida';
    }
};
exports.QuotationAdvanceInvoiceService = QuotationAdvanceInvoiceService;
exports.QuotationAdvanceInvoiceService = QuotationAdvanceInvoiceService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(quotation_entity_1.Quotation)),
    __param(1, (0, typeorm_1.InjectRepository)(sales_order_entity_1.SalesOrder)),
    __param(4, (0, common_1.Inject)((0, common_1.forwardRef)(() => pos_shifts_service_1.PosShiftsService))),
    __param(6, (0, common_1.Inject)((0, common_1.forwardRef)(() => pos_caja_recall_hub_1.PosCajaRecallHub))),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        advance_cfdi_service_1.AdvanceCfdiService,
        electronic_invoice_service_1.ElectronicInvoiceService,
        pos_shifts_service_1.PosShiftsService,
        advance_shift_payment_service_1.AdvanceShiftPaymentService,
        pos_caja_recall_hub_1.PosCajaRecallHub])
], QuotationAdvanceInvoiceService);
//# sourceMappingURL=quotation-advance-invoice.service.js.map