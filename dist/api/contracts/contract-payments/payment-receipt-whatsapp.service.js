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
exports.PaymentReceiptWhatsappService = void 0;
const common_1 = require("@nestjs/common");
const whatsapp_message_service_1 = require("../../whatsapp/services/whatsapp-message.service");
const whatsapp_session_service_1 = require("../../whatsapp/services/whatsapp-session.service");
const payment_receipt_service_1 = require("./payment-receipt.service");
const payment_receipt_whatsapp_util_1 = require("./payment-receipt-whatsapp.util");
const REFERENCE_TYPES = {
    payment: 'contract_payment',
    downpayment: 'contract_downpayment_payment',
    hoa: 'contract_hoa_payment',
};
let PaymentReceiptWhatsappService = class PaymentReceiptWhatsappService {
    receipts;
    whatsapp;
    sessions;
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
            caption: this.caption(kind, bundle.values),
            attachment_name: bundle.filename,
        };
    }
    async send(organizationId, userId, contractId, paymentId, dto, kind = 'payment') {
        await this.sessions.requireConnected(organizationId);
        const bundle = await this.receipts.receiptBundle(organizationId, contractId, paymentId, kind, true);
        const destination = (0, payment_receipt_whatsapp_util_1.resolveReceiptWhatsappPhone)(dto?.phone, bundle.customer, process.env.WHATSAPP_DEFAULT_COUNTRY_CODE?.trim());
        if ('error' in destination)
            throw new common_1.BadRequestException(destination.error);
        if (!bundle.buffer)
            throw new common_1.BadRequestException('No se pudo generar el recibo.');
        const caption = dto?.message?.trim() || this.caption(kind, bundle.values);
        const message = await this.whatsapp.sendBuffer(organizationId, userId, {
            phone: destination.phone,
            data: bundle.buffer,
            file_name: bundle.filename,
            mimetype: 'application/pdf',
            caption,
            reference_type: REFERENCE_TYPES[kind],
            reference_id: paymentId,
        });
        return {
            queued: true,
            message_id: message.id,
            sent_to: message.to_phone,
            status: message.status,
        };
    }
    caption(kind, values) {
        return (0, payment_receipt_whatsapp_util_1.buildReceiptWhatsappCaption)({
            kind,
            payment_number: values.payment_number,
            contract_number: values.contract_number,
            amount_paid: values.amount_paid,
        });
    }
};
exports.PaymentReceiptWhatsappService = PaymentReceiptWhatsappService;
exports.PaymentReceiptWhatsappService = PaymentReceiptWhatsappService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [payment_receipt_service_1.PaymentReceiptService,
        whatsapp_message_service_1.WhatsappMessageService,
        whatsapp_session_service_1.WhatsappSessionService])
], PaymentReceiptWhatsappService);
//# sourceMappingURL=payment-receipt-whatsapp.service.js.map