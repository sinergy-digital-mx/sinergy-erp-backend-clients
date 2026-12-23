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
var SalesOrderChangeNoticeService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SalesOrderChangeNoticeService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const whatsapp_session_service_1 = require("../../whatsapp/services/whatsapp-session.service");
const whatsapp_message_service_1 = require("../../whatsapp/services/whatsapp-message.service");
const sales_order_creation_settings_service_1 = require("./sales-order-creation-settings.service");
const sales_order_change_message_util_1 = require("../utils/sales-order-change-message.util");
let SalesOrderChangeNoticeService = SalesOrderChangeNoticeService_1 = class SalesOrderChangeNoticeService {
    dataSource;
    whatsapp;
    settings;
    sessions;
    logger = new common_1.Logger(SalesOrderChangeNoticeService_1.name);
    constructor(dataSource, whatsapp, settings, sessions) {
        this.dataSource = dataSource;
        this.whatsapp = whatsapp;
        this.settings = settings;
        this.sessions = sessions;
    }
    async groups(tenantId) {
        const rules = await this.settings.getRules(tenantId);
        if (!rules.notify_group_on_change)
            return { data: [] };
        const { data } = await this.sessions.listGroups(tenantId);
        return { data: data.map((group) => ({ id: group.id, name: group.name })) };
    }
    async send(orderId, summary, group, tenantId, userId) {
        if (!summary.length)
            return { sent: false, message: 'No hubo cambios que avisar.' };
        try {
            const rules = await this.settings.getRules(tenantId);
            if (!rules.notify_group_on_change)
                return { sent: false, message: 'El aviso al grupo está apagado.' };
            const [order] = await this.dataSource.query(`SELECT so.folio, DATE_FORMAT(so.expected_delivery_date, '%Y-%m-%d') AS delivery_date,
                TIME_FORMAT(so.expected_delivery_time, '%H:%i') AS delivery_time,
                COALESCE(NULLIF(c.company_name, ''), TRIM(CONCAT(COALESCE(c.name, ''), ' ', COALESCE(c.lastname, '')))) AS customer,
                TRIM(CONCAT(COALESCE(u.first_name, ''), ' ', COALESCE(u.last_name, ''))) AS author
           FROM inv_s_sales_orders so
           LEFT JOIN customers c ON c.id = so.customer_id
           LEFT JOIN users u ON u.id = ?
          WHERE so.id = ? AND so.tenant_id = ?`, [userId, orderId, tenantId]);
            if (!order)
                return { sent: false, message: 'Orden no encontrada.' };
            await this.whatsapp.sendText(tenantId, userId, {
                group_id: group.id,
                text: (0, sales_order_change_message_util_1.buildSalesOrderChangeMessage)({ ...order, changes: summary }),
                reference_type: 'sales_order_change',
                reference_id: orderId,
            });
            if (rules.notify_group?.id !== group.id) {
                await this.settings.updateRules(tenantId, userId, {
                    notify_group: { id: group.id, name: group.name ?? '' },
                });
            }
            return { sent: true };
        }
        catch (error) {
            const message = error instanceof Error ? error.message : 'No se pudo enviar el aviso.';
            this.logger.warn(`Aviso de cambio de la orden ${orderId}: ${message}`);
            return { sent: false, message };
        }
    }
};
exports.SalesOrderChangeNoticeService = SalesOrderChangeNoticeService;
exports.SalesOrderChangeNoticeService = SalesOrderChangeNoticeService = SalesOrderChangeNoticeService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        whatsapp_message_service_1.WhatsappMessageService,
        sales_order_creation_settings_service_1.SalesOrderCreationSettingsService,
        whatsapp_session_service_1.WhatsappSessionService])
], SalesOrderChangeNoticeService);
//# sourceMappingURL=sales-order-change-notice.service.js.map