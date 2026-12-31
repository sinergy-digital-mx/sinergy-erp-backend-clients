import { DataSource, EntityManager } from 'typeorm';
import { ShippingStop } from '../../../entities/logistics/shipping-stop.entity';
import { ShippingStopLine } from '../../../entities/logistics/shipping-stop-line.entity';
import { CustomerCreditLedgerService } from '../../accounting/services/customer-credit-ledger.service';
import { CustomerDebtLedgerService } from '../../accounting/services/customer-debt-ledger.service';
import { ElectronicInvoiceService } from '../../electronic-invoicing/services/electronic-invoice.service';
import { ControlDeskSettingsService } from '../../realtime/control-desk-settings.service';
import { RealtimeGateway } from '../../realtime/realtime.gateway';
import { OrderDocumentService } from './order-document.service';
import { SalesOrderFulfillmentService } from './sales-order-fulfillment.service';
import { SalesOrderService } from './sales-order.service';
export interface DeliveryFollowUp {
    tenantId: string;
    userId: string;
    order: {
        id: string;
        folio: string;
        customer_id: number;
        fiscal_configuration_id: string | null;
    };
    redelivery: {
        id: string;
        number: number;
        products: number;
    } | null;
    debtReduction: number;
    customerCredit: number;
    sourceId: string | null;
    invoiced: boolean;
}
export declare class SalesOrderRedeliveryService {
    private readonly dataSource;
    private readonly settings;
    private readonly salesOrders;
    private readonly fulfillment;
    private readonly invoices;
    private readonly debtLedger;
    private readonly creditLedger;
    private readonly realtime;
    private readonly documents;
    private readonly logger;
    constructor(dataSource: DataSource, settings: ControlDeskSettingsService, salesOrders: SalesOrderService, fulfillment: SalesOrderFulfillmentService, invoices: ElectronicInvoiceService, debtLedger: CustomerDebtLedgerService, creditLedger: CustomerCreditLedgerService, realtime: RealtimeGateway, documents: OrderDocumentService);
    isEnabled(tenantId: string): Promise<boolean>;
    resolveStop(manager: EntityManager, params: {
        tenantId: string;
        userId: string;
        stop: ShippingStop;
        lines: ShippingStopLine[];
        enabled: boolean;
    }): Promise<DeliveryFollowUp | null>;
    afterCommit(followUp: DeliveryFollowUp): Promise<string[]>;
    cancelOpen(salesOrderId: string, tenantId: string, userId: string): Promise<{
        deliveries: {
            number: number;
            folio: string;
            status: import("../../../entities/sales-orders/sales-order-redelivery.entity").SalesOrderRedeliveryStatus;
            result: "delivered" | "partial" | "not_delivered" | null;
            trip_id: string | null;
            trip_folio: string | null;
            trip_status: string | null;
            shipping_date: string | null;
            driver_name: string | null;
            receiver_name: string | null;
            reported_at: Date | null;
            lines: ({
                quantity: number;
                delivered: number | null;
                product_name: string;
                uom_name: string;
            } | {
                quantity: number;
                delivered: number | null;
                product_name: string;
                uom_name: null;
            })[];
        }[];
        open_number: number | null;
        can_cancel_open: boolean;
        dropped: ({
            quantity: number;
            amount: number;
            status: import("../../../entities/sales-orders/sales-order-delivery-drop.entity").SalesOrderDeliveryDropStatus;
            created_at: Date;
            product_name: string;
            uom_name: string;
        } | {
            quantity: number;
            amount: number;
            status: import("../../../entities/sales-orders/sales-order-delivery-drop.entity").SalesOrderDeliveryDropStatus;
            created_at: Date;
            product_name: string;
            uom_name: null;
        })[];
        customer_credit: number;
        credit_note_pending: number;
        credit_note_invoice_id: string | null;
        can_apply_drops: boolean;
    } | null>;
    applyPendingDrops(salesOrderId: string, tenantId: string, userId: string): Promise<{
        deliveries: {
            number: number;
            folio: string;
            status: import("../../../entities/sales-orders/sales-order-redelivery.entity").SalesOrderRedeliveryStatus;
            result: "delivered" | "partial" | "not_delivered" | null;
            trip_id: string | null;
            trip_folio: string | null;
            trip_status: string | null;
            shipping_date: string | null;
            driver_name: string | null;
            receiver_name: string | null;
            reported_at: Date | null;
            lines: ({
                quantity: number;
                delivered: number | null;
                product_name: string;
                uom_name: string;
            } | {
                quantity: number;
                delivered: number | null;
                product_name: string;
                uom_name: null;
            })[];
        }[];
        open_number: number | null;
        can_cancel_open: boolean;
        dropped: ({
            quantity: number;
            amount: number;
            status: import("../../../entities/sales-orders/sales-order-delivery-drop.entity").SalesOrderDeliveryDropStatus;
            created_at: Date;
            product_name: string;
            uom_name: string;
        } | {
            quantity: number;
            amount: number;
            status: import("../../../entities/sales-orders/sales-order-delivery-drop.entity").SalesOrderDeliveryDropStatus;
            created_at: Date;
            product_name: string;
            uom_name: null;
        })[];
        customer_credit: number;
        credit_note_pending: number;
        credit_note_invoice_id: string | null;
        can_apply_drops: boolean;
    } | null>;
    forOrder(salesOrderId: string, tenantId: string): Promise<{
        deliveries: {
            number: number;
            folio: string;
            status: import("../../../entities/sales-orders/sales-order-redelivery.entity").SalesOrderRedeliveryStatus;
            result: "delivered" | "partial" | "not_delivered" | null;
            trip_id: string | null;
            trip_folio: string | null;
            trip_status: string | null;
            shipping_date: string | null;
            driver_name: string | null;
            receiver_name: string | null;
            reported_at: Date | null;
            lines: ({
                quantity: number;
                delivered: number | null;
                product_name: string;
                uom_name: string;
            } | {
                quantity: number;
                delivered: number | null;
                product_name: string;
                uom_name: null;
            })[];
        }[];
        open_number: number | null;
        can_cancel_open: boolean;
        dropped: ({
            quantity: number;
            amount: number;
            status: import("../../../entities/sales-orders/sales-order-delivery-drop.entity").SalesOrderDeliveryDropStatus;
            created_at: Date;
            product_name: string;
            uom_name: string;
        } | {
            quantity: number;
            amount: number;
            status: import("../../../entities/sales-orders/sales-order-delivery-drop.entity").SalesOrderDeliveryDropStatus;
            created_at: Date;
            product_name: string;
            uom_name: null;
        })[];
        customer_credit: number;
        credit_note_pending: number;
        credit_note_invoice_id: string | null;
        can_apply_drops: boolean;
    } | null>;
    private openNext;
    private applyDrops;
    private lowerTotal;
    private amountOf;
    private finalStatus;
    private isInvoiced;
    private incomeInvoice;
    private creditedDrops;
    private lockOrder;
    private followUp;
    private baseFactor;
}
