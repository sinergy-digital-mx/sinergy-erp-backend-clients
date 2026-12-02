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
var PaymentReceiptWhatsappService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentReceiptWhatsappService = void 0;
const common_1 = require("@nestjs/common");
const whatsapp_message_service_1 = require("../../whatsapp/services/whatsapp-message.service");
const whatsapp_session_service_1 = require("../../whatsapp/services/whatsapp-session.service");
const payment_receipt_service_1 = require("./payment-receipt.service");
const payment_receipt_image_util_1 = require("./payment-receipt-image.util");
const payment_receipt_whatsapp_util_1 = require("./payment-receipt-whatsapp.util");
const REFERENCE_TYPES = {
    payment: 'contract_payment',
    downpayment: 'contract_downpayment_payment',
    hoa: 'contract_hoa_payment',
};
let PaymentReceiptWhatsappService = PaymentReceiptWhatsappService_1 = class PaymentReceiptWhatsappService {
    receipts;
    whatsapp;
    sessions;
    logger = new common_1.Logger(PaymentReceiptWhatsappService_1.name);
    constructor(receipts, whatsapp, sessions) {
        this.receipts = receipts;
        this.whatsapp = whatsapp;
        this.sessions = sessions;
    }
    async compose(organizationId, contractId, paymentId, kind = 'payment') {
        const bundle = await this.receipts.receiptBundle(organizationId, contractId, paymentId, kind);
        return {
            phone: (0, payment_receipt_whatsapp_util_1.customerWhatsappPhone)(bundle.customer),
            customer_name: bundle.values.customer_name,
            caption: this.caption(bundle),
            attachment_name: bundle.filename,
        };
    }
    async send(organizationId, userId, contractId, paymentId, dto, kind = 'payment') {
        let step = 'revisar la conexión';
        try {
            await this.sessions.requireConnected(organizationId);
            step = 'generar el PDF del recibo';
            const bundle = await this.receipts.receiptBundle(organizationId, contractId, paymentId, kind, true);
            step = 'validar el teléfono';
            const destination = (0, payment_receipt_whatsapp_util_1.resolveReceiptWhatsappPhone)(dto?.phone, bundle.customer, process.env.WHATSAPP_DEFAULT_COUNTRY_CODE?.trim());
            if ('error' in destination)
                throw new common_1.BadRequestException(destination.error);
            if (!bundle.buffer)
                throw new common_1.BadRequestException('No se pudo generar el recibo.');
            const caption = dto?.message?.trim() || this.caption(bundle);
            const reference = { reference_type: REFERENCE_TYPES[kind], reference_id: paymentId };
            step = 'generar la imagen del recibo';
            let image = null;
            try {
                image = (0, payment_receipt_image_util_1.renderPaymentReceiptImage)(this.imageInput(bundle));
            }
            catch (err) {
                this.logger.warn(`No se pudo generar la imagen del recibo: ${err?.message}`);
                image = null;
            }
            step = 'encolar el mensaje';
            const first = await this.whatsapp.sendBuffer(organizationId, userId, image
                ? {
                    phone: destination.phone,
                    data: image,
                    file_name: bundle.filename.replace(/\.pdf$/i, '.png'),
                    mimetype: 'image/png',
                    caption,
                    ...reference,
                }
                : {
                    phone: destination.phone,
                    data: bundle.buffer,
                    file_name: bundle.filename,
                    mimetype: 'application/pdf',
                    caption,
                    ...reference,
                });
            if (image) {
                step = 'encolar el PDF';
                await this.whatsapp.sendBuffer(organizationId, userId, {
                    phone: destination.phone,
                    data: bundle.buffer,
                    file_name: bundle.filename,
                    mimetype: 'application/pdf',
                    caption: `Recibo en PDF · ${(0, payment_receipt_whatsapp_util_1.receiptConceptLabel)(kind, bundle.values.payment_number)}`,
                    ...reference,
                });
            }
            return {
                queued: true,
                message_id: first.id,
                sent_to: first.to_phone,
                status: first.status,
                image_sent: !!image,
            };
        }
        catch (err) {
            if (err instanceof common_1.HttpException)
                throw err;
            const detail = err?.message || String(err);
            this.logger.error(`Recibo por WhatsApp falló al ${step}: ${detail}`, err?.stack);
            throw new common_1.InternalServerErrorException(`No se pudo enviar por WhatsApp (al ${step}): ${detail}`);
        }
    }
    caption(bundle) {
        const { values } = bundle;
        return (0, payment_receipt_whatsapp_util_1.buildReceiptWhatsappCaption)({
            kind: bundle.kind,
            first_name: this.firstName(bundle),
            payment_number: values.payment_number,
            contract_number: values.contract_number,
            lot: values.lot_phrase || values.property_code,
            amount_paid: values.amount_paid,
            payment_date: values.payment_date,
            payment_method: bundle.payment_method,
            organization_name: values.organization_name,
        });
    }
    imageInput(bundle) {
        const { values } = bundle;
        const concept = (0, payment_receipt_whatsapp_util_1.receiptConceptLabel)(bundle.kind, values.payment_number);
        return {
            kind: bundle.kind,
            organizationName: values.organization_name,
            organizationRfc: values.organization_rfc || null,
            logoData: bundle.logo_data || null,
            customerName: values.customer_name,
            amountPaid: values.amount_paid,
            concept: values.payment_month ? `${concept} · ${values.payment_month}` : concept,
            contractNumber: values.contract_number,
            lot: values.lot_phrase || values.property_code || null,
            paymentDate: values.payment_date,
            paymentMethod: bundle.payment_method || null,
            pendingAmount: bundle.pending > 0 ? values.amount_pending : null,
        };
    }
    firstName(bundle) {
        const name = (0, payment_receipt_whatsapp_util_1.customerFirstName)(bundle.customer?.name);
        if (name)
            return name;
        return bundle.values.customer_name === 'cliente' ? '' : (0, payment_receipt_whatsapp_util_1.customerFirstName)(bundle.values.customer_name);
    }
};
exports.PaymentReceiptWhatsappService = PaymentReceiptWhatsappService;
exports.PaymentReceiptWhatsappService = PaymentReceiptWhatsappService = PaymentReceiptWhatsappService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [payment_receipt_service_1.PaymentReceiptService,
        whatsapp_message_service_1.WhatsappMessageService,
        whatsapp_session_service_1.WhatsappSessionService])
], PaymentReceiptWhatsappService);
//# sourceMappingURL=payment-receipt-whatsapp.service.js.map