import { DataSource } from 'typeorm';
import { SalesOrderService } from '../services/sales-order.service';
import { SalesOrderDocumentsService } from '../services/sales-order-documents.service';
import { SalesOrderPosReceiptService } from '../services/sales-order-pos-receipt.service';
import { SalesOrderExportService } from '../services/sales-order-export.service';
import { SalesOrderInvoicingService } from '../services/sales-order-invoicing.service';
import { SalesOrderInvoiceEmailService } from '../services/sales-order-invoice-email.service';
import { ShippingsService } from '../../shippings/shippings.service';
import { CancelElectronicInvoiceDto } from '../../electronic-invoicing/dto/cancel-electronic-invoice.dto';
import { StampSalesOrderInvoiceDto } from '../dto/stamp-sales-order-invoice.dto';
import { StampAdvanceInvoiceDto } from '../../electronic-invoicing/dto/stamp-advance-invoice.dto';
import { StampPaymentComplementDto } from '../dto/stamp-payment-complement.dto';
import { ApplyAdvanceInvoiceDto } from '../../electronic-invoicing/dto/apply-advance-invoice.dto';
import { InventoryService } from '../../inventory/inventory.service';
import { SalesOrderProductsPickerService } from '../services/sales-order-products-picker.service';
import { CreateSalesOrderDto, CreateSalesOrderLineItemDto, CloneSalesOrderDto, UpdateSalesOrderLineItemDto, QuerySalesOrderDto, QuerySalesOrderProductsSummaryDto, FulfillSalesOrderDto, RegenerateDocumentDto, UpdateSalesOrderNotesDto, UpdateSalesOrderForShippingDto, QuerySalesOrderHeaderExportDto, QuerySalesOrderDetailExportDto, CreateSalesOrderPaymentDto, UpdateSalesOrderSellerDto, UpdateSalesOrderAssignedSellerDto, SendSalesOrderInvoiceEmailDto, SendSalesOrderInvoiceWhatsappDto, UpdateInvoiceEmailTemplateDto, UpdateSalesOrderCreationSettingsDto, ApplySalesOrderChangesDto } from '../dto';
import { SalesOrderCreationSettingsService } from '../services/sales-order-creation-settings.service';
import { ProductMovementHistoryService } from '../services/product-movement-history.service';
import { SalesOrderConfirmationService } from '../services/sales-order-confirmation.service';
import { SendOrderConfirmationDto } from '../dto/send-order-confirmation.dto';
import { SalesOrderChangeNoticeService } from '../services/sales-order-change-notice.service';
import { SalesOrderRedeliveryService } from '../services/sales-order-redelivery.service';
import { SalesOrderStockWaitService } from '../services/sales-order-stock-wait.service';
import { UpdateSalesOrderStockPolicyDto } from '../dto/update-sales-order-stock-policy.dto';
import { CustomerOptionsService } from '../services/customer-options.service';
import { PosCancellationsService } from '../../pos-cancellations/pos-cancellations.service';
import { UpdateManualCajaSettingsDto } from '../dto/update-manual-caja-settings.dto';
export declare class SalesOrderController {
    private readonly salesOrderService;
    private readonly documentsService;
    private readonly posReceiptService;
    private readonly inventoryService;
    private readonly productsPicker;
    private readonly exportService;
    private readonly invoicingService;
    private readonly invoiceEmailService;
    private readonly shippingsService;
    private readonly creationSettings;
    private readonly stockWait;
    private readonly redeliveries;
    private readonly changeNotice;
    private readonly confirmations;
    private readonly productMovements;
    private readonly dataSource;
    private readonly customerOptions;
    private readonly cancellations;
    constructor(salesOrderService: SalesOrderService, documentsService: SalesOrderDocumentsService, posReceiptService: SalesOrderPosReceiptService, inventoryService: InventoryService, productsPicker: SalesOrderProductsPickerService, exportService: SalesOrderExportService, invoicingService: SalesOrderInvoicingService, invoiceEmailService: SalesOrderInvoiceEmailService, shippingsService: ShippingsService, creationSettings: SalesOrderCreationSettingsService, stockWait: SalesOrderStockWaitService, redeliveries: SalesOrderRedeliveryService, changeNotice: SalesOrderChangeNoticeService, confirmations: SalesOrderConfirmationService, productMovements: ProductMovementHistoryService, dataSource: DataSource, customerOptions: CustomerOptionsService, cancellations: PosCancellationsService);
    getSalesTrend(filters: QuerySalesOrderDto, req: any): Promise<{
        from: string;
        to: string;
        total: number;
        orders_count: number;
        months: import("../../customers/utils/customer-purchase-trend.util").PurchaseTrendMonthPoint[];
        currency: string;
    }>;
    getOperationStats(filters: QuerySalesOrderDto, req: any): Promise<import("../utils/sales-order-operation-stats.util").SalesOrderOperationStats>;
    getCustomerOptions(search: string, req: any): Promise<import("../services/customer-options.service").CustomerOptions>;
    getNoticeGroups(req: any): Promise<{
        data: {
            id: string;
            name: string;
        }[];
    }>;
    getConfirmationGroups(req: any): Promise<{
        data: {
            id: string;
            name: string;
        }[];
    }>;
    getConfirmation(id: string, req: any): Promise<{
        folio: string;
        customer_name: string;
        configured: boolean;
        whatsapp: boolean;
        phone: string;
        group: {
            id: string;
            name: string;
        } | null;
        send_email: boolean;
        email: string;
        documents: {
            key: import("../utils/order-confirmation.util").OrderConfirmationDocument;
            label: string;
        }[];
        last_sent: any;
    }>;
    sendConfirmation(id: string, dto: SendOrderConfirmationDto, req: any): Promise<{
        whatsapp?: import("../services/sales-order-confirmation.service").ChannelResult;
        email?: import("../services/sales-order-confirmation.service").ChannelResult;
    }>;
    getCustomerPurchases(productId: string, customerId: number, req: any): Promise<import("../services/product-movement-history.service").CustomerProductPurchase[]>;
    getProductMovements(productId: string, customerId: string | undefined, excludeOrderId: string | undefined, req: any): Promise<import("../services/product-movement-history.service").ProductMovementHistory>;
    getCreationSettings(req: any): Promise<{
        fields: import("../utils/sales-order-creation-settings.util").SalesOrderCreationFields;
        routes_enabled: boolean;
        routes: {
            id: string;
            name: string;
            code: string;
        }[];
        manual_caja: import("../services/sales-order-creation-settings.service").FiscalOrderDefaults[];
        allow_out_of_stock: boolean;
        rules: import("../utils/sales-order-rules.util").SalesOrderRules;
        delivery_billing: boolean;
    }>;
    updateCreationSettings(dto: UpdateSalesOrderCreationSettingsDto, req: any): Promise<{
        fields: import("../utils/sales-order-creation-settings.util").SalesOrderCreationFields;
    }>;
    updateStockPolicy(dto: UpdateSalesOrderStockPolicyDto, req: any): Promise<{
        allow_out_of_stock: boolean;
    }>;
    updateRules(body: Record<string, unknown>, req: any): Promise<{
        rules: import("../utils/sales-order-rules.util").SalesOrderRules;
    }>;
    updateManualCajaSettings(dto: UpdateManualCajaSettingsDto, req: any): Promise<import("../services/sales-order-creation-settings.service").FiscalOrderDefaults[]>;
    create(dto: CreateSalesOrderDto, req: any): Promise<import("../../../entities/sales-orders").SalesOrder & {
        special_order?: {
            id: string;
            folio: string;
        } | null;
    }>;
    pendingSpecialOrderSales(req: any): Promise<{
        count: number;
        data: any[];
    }>;
    markSpecialOrderPurchased(id: string, req: any): Promise<{
        ok: boolean;
    }>;
    clone(id: string, dto: CloneSalesOrderDto, req: any): Promise<import("../../../entities/sales-orders").SalesOrder>;
    replace(id: string, dto: CreateSalesOrderDto, req: any): Promise<import("../../../entities/sales-orders").SalesOrder>;
    addLineItem(id: string, dto: CreateSalesOrderLineItemDto, req: any): Promise<{
        from: string;
        to: string;
        total: number;
        orders_count: number;
        months: import("../../customers/utils/customer-purchase-trend.util").PurchaseTrendMonthPoint[];
        currency: string;
    } | {
        data: {
            header: {
                public_invoice_code: string | null;
                self_invoice_url: string | null;
                customer_display_name: string | null;
                customer_summary: {
                    id: number;
                    name: string;
                    lastname: string;
                    company_name: string;
                    fiscal_razon_social: string;
                    display_name: string | null;
                    is_walk_in: boolean;
                } | null;
                seller_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                assigned_seller_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                terminal_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                collected_by_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                corroborated_by_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                pos_collection: {
                    id: string;
                    sales_order_id: string;
                    pos_daily_shift_id: string;
                    customer_id: number;
                    customer: {
                        id: number;
                        name: string;
                        lastname: string;
                        company_name: string;
                        fiscal_razon_social: string;
                        display_name: string | null;
                        is_walk_in: boolean;
                    } | null;
                    payment_method: import("../../../entities/pos/pos-sale-payment-method.enum").PosSalePaymentMethod;
                    order_total_mxn: number;
                    amount_cash_mxn: number;
                    amount_cash_usd: number;
                    usd_exchange_rate: number | null;
                    amount_transfer_mxn: number;
                    transfer_reference: string | null;
                    transfer_payments: import("../../pos-shifts/utils/pos-transfer-payments.util").PosTransferPayment[];
                    transfer_payer_name: string | null;
                    transfer_payer_business_name: string | null;
                    amount_card_mxn: number;
                    amount_credit_mxn: number;
                    amount_check_mxn: number;
                    amount_check_usd: number;
                    check_reference: string | null;
                    check_payer_name: string | null;
                    check_payer_phone: string | null;
                    card_reference: string | null;
                    card_kind: "credit" | "debit" | null;
                    card_payer_name: string | null;
                    card_payer_phone: string | null;
                    card_payments: import("../../pos-shifts/utils/pos-card-payments.util").PosCardPayment[];
                    received_cash_mxn: number;
                    received_cash_usd: number;
                    change_cash_mxn: number;
                    change_cash_usd: number;
                    collected_by_user_id: string;
                    collected_by_user: {
                        id: string;
                        first_name: string;
                        last_name: string;
                        pos_user_code: number | null;
                        pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                    } | null;
                    notes: string | null;
                    collected_at: Date;
                    created_at: Date;
                } | null;
                payment_method: import("../../../entities/pos/pos-sale-payment-method.enum").PosSalePaymentMethod | null;
                payment_method_label: string | null;
                payment_breakdown_label: string | null;
                payment_display: import("../utils/sales-order-payment-display.util").SalesOrderPaymentDisplay;
                collection_channel: "mixed" | "manual" | "pos_cobranza" | null;
                collection_channel_label: string | null;
                payments: {
                    id: string;
                    sales_order_id: string;
                    payment_date: Date;
                    amount: number;
                    currency: string;
                    received_currency: "MXN" | "USD" | null;
                    received_amount: number | null;
                    exchange_rate: number | null;
                    payment_method: import("../../../entities/pos/pos-sale-payment-method.enum").PosSalePaymentMethod;
                    reference_number: string | null;
                    notes: string | null;
                    source: string;
                    source_label: string | null;
                    created_by: string;
                    created_by_name: string | null;
                    created_at: Date;
                    documents: {
                        id: string;
                        payment_id: string;
                        file_name: string;
                        mime_type: string;
                        file_size: number;
                        notes: string | null;
                        uploaded_by: string | null;
                        created_at: Date;
                        url: string | null;
                    }[];
                }[];
                payments_summary: {
                    amount_paid: number;
                    amount_pending: number;
                    payment_status: string;
                    currency: string;
                    order_total: number;
                    credit_notes_total: number;
                    customer_credit: number;
                };
                applied_line_discounts: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedLineDiscountDto[];
                applied_global_discount: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedGlobalDiscountDto | null;
                applied_discounts: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedLineDiscountDto[];
                discount_summary: {
                    line_discount_total: number;
                    global_discount_amount: number;
                    discount_total: number;
                    line_items: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedLineDiscountDto[];
                    global_discount: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedGlobalDiscountDto | null;
                };
                can_cancel: boolean;
                cancel_blocked_reason: string | null;
                can_send_to_collection: boolean;
                can_withdraw_from_collection: boolean;
                collection_send_blocked_reason: string | null;
                collection_withdraw_blocked_reason: string | null;
                advance_invoicing_enabled: boolean;
                advances_pos_only: boolean;
                can_stamp_advance: boolean;
                can_apply_advance: boolean;
                advance_invoice: import("../../electronic-invoicing/services/advance-cfdi.service").AdvanceInvoiceSummary | null;
                can_edit_lines: boolean;
                full_edit: boolean;
                control_desk: {
                    id: string;
                    sales_order_id: string;
                    folio: string;
                    customer_name: string | null;
                    customer_display_name: string | null;
                    expected_delivery_date: Date;
                    status: "cancelled" | "released" | "picking" | "waiting_assembly" | "assembling" | "assembled";
                    has_shortage: boolean;
                    assembly_started_at: Date | null;
                    stored_at: Date | null;
                    planned_shipment_id: string | null;
                    created_at: Date;
                    updated_at: Date;
                    sales_order: {
                        id: string;
                        folio: string;
                        general_status: string;
                        expected_delivery_date: Date;
                        notes: string | null;
                        total: number;
                        created_at: Date;
                        customer_display_name: string | null;
                        customer: {
                            id: number;
                            name: string;
                            lastname: string;
                            display_name: string | null;
                            phone: string;
                            company_name: string;
                        } | null;
                    } | null;
                    billing_branch: {
                        id: string;
                        code: string;
                        display_name: string;
                    } | null;
                    position: {
                        id: string;
                        code: string;
                        name: string | null;
                        row: number;
                        col: number;
                        kind: "assembly" | "storage";
                    } | null;
                    progress: {
                        warehouses_done: number;
                        warehouses_total: number;
                    };
                    tasks: {
                        id: string;
                        status: "pending" | "short" | "cancelled" | "in_progress" | "picked";
                        warehouse: {
                            id: string;
                            name: string;
                            code: string;
                            storage_kind: string | null;
                        } | null;
                        started_at: Date | null;
                        completed_at: Date | null;
                        return_note: string | null;
                        returned_at: Date | null;
                        return_count: number;
                        started_by_user: {
                            id: string;
                            first_name: string;
                            last_name: string;
                            pos_user_code: number | null;
                            pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                        } | null;
                        completed_by_user: {
                            id: string;
                            first_name: string;
                            last_name: string;
                            pos_user_code: number | null;
                            pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                        } | null;
                        lines_count: number;
                        quantity_requested_total: number;
                        lines: {
                            id: string;
                            sales_order_detail_id: string;
                            product_id: string;
                            product_name: string;
                            product_sku: string;
                            quantity: number;
                            quantity_picked: number;
                            uom_name: string;
                            weighed: boolean;
                            open_quantity: boolean;
                            uom_factor: number;
                            verify_issue: string | null;
                            verify_qty: number | null;
                            quantity_base_requested: number;
                            quantity_base_picked: number;
                            quantity_base_missing: number;
                            status: "pending" | "short" | "cancelled" | "picked";
                        }[];
                    }[];
                    pick_tasks: {
                        id: string;
                        status: "pending" | "short" | "cancelled" | "in_progress" | "picked";
                        warehouse: {
                            id: string;
                            name: string;
                            code: string;
                            storage_kind: string | null;
                        } | null;
                        started_at: Date | null;
                        completed_at: Date | null;
                        return_note: string | null;
                        returned_at: Date | null;
                        return_count: number;
                        started_by_user: {
                            id: string;
                            first_name: string;
                            last_name: string;
                            pos_user_code: number | null;
                            pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                        } | null;
                        completed_by_user: {
                            id: string;
                            first_name: string;
                            last_name: string;
                            pos_user_code: number | null;
                            pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                        } | null;
                        lines_count: number;
                        quantity_requested_total: number;
                        lines: {
                            id: string;
                            sales_order_detail_id: string;
                            product_id: string;
                            product_name: string;
                            product_sku: string;
                            quantity: number;
                            quantity_picked: number;
                            uom_name: string;
                            weighed: boolean;
                            open_quantity: boolean;
                            uom_factor: number;
                            verify_issue: string | null;
                            verify_qty: number | null;
                            quantity_base_requested: number;
                            quantity_base_picked: number;
                            quantity_base_missing: number;
                            status: "pending" | "short" | "cancelled" | "picked";
                        }[];
                    }[];
                    missing: {
                        warehouse_id: string | null;
                        warehouse_name: string | null;
                        product_name: string;
                        product_sku: string;
                        quantity_base_missing: number;
                    }[];
                } | null;
                razon_social: string;
                sucursal: string | null;
                fiscal_configuration: {
                    id: string;
                    razon_social: string;
                    rfc: string;
                } | null;
                billing_branch_id: string | null;
                billing_branch: {
                    id: string;
                    code: string;
                    address: string;
                    city: string;
                    state: string;
                    country: string;
                    postal_code: string;
                } | null;
                id: string;
                tenant: import("../../rbac").RBACTenant;
                tenant_id: string;
                folio: string;
                fiscal_configuration_id: string;
                warehouse_id: string | null;
                customer: import("../../../entities/customers/customer.entity").Customer;
                customer_id: number;
                expected_delivery_date: Date;
                expected_delivery_time: string | null;
                sales_order_type: string;
                fiscal_razon_social: string;
                payment_status: string;
                is_credit: boolean;
                invoice_requested: boolean;
                delivery_document: "invoice" | "remission" | null;
                delivery_payment: "cash" | "transfer" | "credit" | null;
                general_status: string;
                notes: string | null;
                walk_in_name: string | null;
                walk_in_phone: string | null;
                walk_in_rfc: string | null;
                is_special_order: boolean;
                special_order_parent_id: string | null;
                backorder_of_id: string | null;
                backorder_reason: string | null;
                delivery_date_pending: boolean;
                special_order_purchased_at: Date | null;
                special_order_purchased_by: string | null;
                converted_from_quotation_id: string | null;
                advance_invoice_id: string | null;
                sale_scope: import("../../../entities/sales-orders").SalesOrderSaleScope;
                requires_selection_assembly: boolean;
                for_shipping: boolean;
                corroborator: import("../../../entities/users/user.entity").User | null;
                corroborated_by: string | null;
                corroborated_at: Date | null;
                subtotal: number;
                iva_total: number;
                ieps_total: number;
                discount_total: number;
                global_discount: import("../../../entities/global-discounts/global-discount.entity").GlobalDiscount | null;
                global_discount_id: string | null;
                global_discount_amount: number;
                total: number;
                currency: string;
                exchange_rate: number | null;
                creator: import("../../../entities/users/user.entity").User;
                created_by: string;
                terminal_user_id: string | null;
                seller_user_id: string | null;
                assigned_seller_user_id: string | null;
                pos_daily_shift: import("../../../entities/pos/pos-daily-shift.entity").PosDailyShift;
                pos_daily_shift_id: string | null;
                pos_stage: import("../../../entities/sales-orders").SalesOrderPosStage | null;
                pos_caja_opened_at: Date | null;
                pos_caja_opened_by: string | null;
                collected_by_user_id: string | null;
                created_at: Date;
                updated_by: string;
                updated_at: Date;
                created_with_ai: boolean;
                line_items: import("../../../entities/sales-orders").SalesOrderDetail[];
            };
            line_items: any[];
            documents: any[];
            pos_collection: {
                id: string;
                sales_order_id: string;
                pos_daily_shift_id: string;
                customer_id: number;
                customer: {
                    id: number;
                    name: string;
                    lastname: string;
                    company_name: string;
                    fiscal_razon_social: string;
                    display_name: string | null;
                    is_walk_in: boolean;
                } | null;
                payment_method: import("../../../entities/pos/pos-sale-payment-method.enum").PosSalePaymentMethod;
                order_total_mxn: number;
                amount_cash_mxn: number;
                amount_cash_usd: number;
                usd_exchange_rate: number | null;
                amount_transfer_mxn: number;
                transfer_reference: string | null;
                transfer_payments: import("../../pos-shifts/utils/pos-transfer-payments.util").PosTransferPayment[];
                transfer_payer_name: string | null;
                transfer_payer_business_name: string | null;
                amount_card_mxn: number;
                amount_credit_mxn: number;
                amount_check_mxn: number;
                amount_check_usd: number;
                check_reference: string | null;
                check_payer_name: string | null;
                check_payer_phone: string | null;
                card_reference: string | null;
                card_kind: "credit" | "debit" | null;
                card_payer_name: string | null;
                card_payer_phone: string | null;
                card_payments: import("../../pos-shifts/utils/pos-card-payments.util").PosCardPayment[];
                received_cash_mxn: number;
                received_cash_usd: number;
                change_cash_mxn: number;
                change_cash_usd: number;
                collected_by_user_id: string;
                collected_by_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                notes: string | null;
                collected_at: Date;
                created_at: Date;
            } | null;
            payment_display: import("../utils/sales-order-payment-display.util").SalesOrderPaymentDisplay;
            payments: {
                id: string;
                sales_order_id: string;
                payment_date: Date;
                amount: number;
                currency: string;
                received_currency: "MXN" | "USD" | null;
                received_amount: number | null;
                exchange_rate: number | null;
                payment_method: import("../../../entities/pos/pos-sale-payment-method.enum").PosSalePaymentMethod;
                reference_number: string | null;
                notes: string | null;
                source: string;
                source_label: string | null;
                created_by: string;
                created_by_name: string | null;
                created_at: Date;
                documents: {
                    id: string;
                    payment_id: string;
                    file_name: string;
                    mime_type: string;
                    file_size: number;
                    notes: string | null;
                    uploaded_by: string | null;
                    created_at: Date;
                    url: string | null;
                }[];
            }[];
            payments_summary: {
                amount_paid: number;
                amount_pending: number;
                payment_status: string;
                currency: string;
                order_total: number;
                credit_notes_total: number;
                customer_credit: number;
            };
            discount_summary: {
                line_discount_total: number;
                global_discount_amount: number;
                discount_total: number;
                line_items: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedLineDiscountDto[];
                global_discount: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedGlobalDiscountDto | null;
            };
            applied_line_discounts: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedLineDiscountDto[];
            applied_global_discount: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedGlobalDiscountDto | null;
            shipping: {
                has_shipping: boolean;
                shipping_id: null;
                status: null;
                driver_name: null;
                truck_name: null;
                stop_sequence: null;
                route_summary: null;
                delivery?: undefined;
            } | {
                has_shipping: boolean;
                shipping_id: string;
                status: "Cancelado" | "En Ruta" | "Creado" | "Completado";
                delivery: {
                    reported_status: "delivered" | "partial" | "not_delivered" | null;
                    reason: "missing" | "other" | "customer_rejected_good" | "damaged" | "customer_absent" | null;
                    notes: string | null;
                    reported_at: Date | null;
                    approved_status: "delivered" | "partial" | "not_delivered" | null;
                    approved_at: Date | null;
                    lines: {
                        sales_order_detail_id: string;
                        ordered_quantity: number;
                        delivered_quantity: number | null;
                        returned_good_quantity: number | null;
                        returned_damaged_quantity: number | null;
                    }[];
                };
                driver_name: string | null;
                truck_name: string | null;
                stop_sequence: number;
                route_summary: {
                    distance_km: number | null;
                    stops_count: number;
                };
            };
            redeliveries: {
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
            } | null;
            backorder_links: {
                parent: {
                    id: string;
                    folio: string;
                    general_status: string;
                } | null;
                children: {
                    id: string;
                    folio: string;
                    general_status: string;
                }[];
            };
        };
    }>;
    applyChanges(id: string, dto: ApplySalesOrderChangesDto, req: any): Promise<{
        notice: {
            sent: boolean;
            message?: string;
        } | null;
        in_control_desk: boolean;
        moved_to_waiting: boolean;
        summary: string[];
    }>;
    updateLineItem(orderId: string, lineItemId: string, dto: UpdateSalesOrderLineItemDto, req: any): Promise<{
        from: string;
        to: string;
        total: number;
        orders_count: number;
        months: import("../../customers/utils/customer-purchase-trend.util").PurchaseTrendMonthPoint[];
        currency: string;
    } | {
        data: {
            header: {
                public_invoice_code: string | null;
                self_invoice_url: string | null;
                customer_display_name: string | null;
                customer_summary: {
                    id: number;
                    name: string;
                    lastname: string;
                    company_name: string;
                    fiscal_razon_social: string;
                    display_name: string | null;
                    is_walk_in: boolean;
                } | null;
                seller_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                assigned_seller_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                terminal_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                collected_by_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                corroborated_by_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                pos_collection: {
                    id: string;
                    sales_order_id: string;
                    pos_daily_shift_id: string;
                    customer_id: number;
                    customer: {
                        id: number;
                        name: string;
                        lastname: string;
                        company_name: string;
                        fiscal_razon_social: string;
                        display_name: string | null;
                        is_walk_in: boolean;
                    } | null;
                    payment_method: import("../../../entities/pos/pos-sale-payment-method.enum").PosSalePaymentMethod;
                    order_total_mxn: number;
                    amount_cash_mxn: number;
                    amount_cash_usd: number;
                    usd_exchange_rate: number | null;
                    amount_transfer_mxn: number;
                    transfer_reference: string | null;
                    transfer_payments: import("../../pos-shifts/utils/pos-transfer-payments.util").PosTransferPayment[];
                    transfer_payer_name: string | null;
                    transfer_payer_business_name: string | null;
                    amount_card_mxn: number;
                    amount_credit_mxn: number;
                    amount_check_mxn: number;
                    amount_check_usd: number;
                    check_reference: string | null;
                    check_payer_name: string | null;
                    check_payer_phone: string | null;
                    card_reference: string | null;
                    card_kind: "credit" | "debit" | null;
                    card_payer_name: string | null;
                    card_payer_phone: string | null;
                    card_payments: import("../../pos-shifts/utils/pos-card-payments.util").PosCardPayment[];
                    received_cash_mxn: number;
                    received_cash_usd: number;
                    change_cash_mxn: number;
                    change_cash_usd: number;
                    collected_by_user_id: string;
                    collected_by_user: {
                        id: string;
                        first_name: string;
                        last_name: string;
                        pos_user_code: number | null;
                        pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                    } | null;
                    notes: string | null;
                    collected_at: Date;
                    created_at: Date;
                } | null;
                payment_method: import("../../../entities/pos/pos-sale-payment-method.enum").PosSalePaymentMethod | null;
                payment_method_label: string | null;
                payment_breakdown_label: string | null;
                payment_display: import("../utils/sales-order-payment-display.util").SalesOrderPaymentDisplay;
                collection_channel: "mixed" | "manual" | "pos_cobranza" | null;
                collection_channel_label: string | null;
                payments: {
                    id: string;
                    sales_order_id: string;
                    payment_date: Date;
                    amount: number;
                    currency: string;
                    received_currency: "MXN" | "USD" | null;
                    received_amount: number | null;
                    exchange_rate: number | null;
                    payment_method: import("../../../entities/pos/pos-sale-payment-method.enum").PosSalePaymentMethod;
                    reference_number: string | null;
                    notes: string | null;
                    source: string;
                    source_label: string | null;
                    created_by: string;
                    created_by_name: string | null;
                    created_at: Date;
                    documents: {
                        id: string;
                        payment_id: string;
                        file_name: string;
                        mime_type: string;
                        file_size: number;
                        notes: string | null;
                        uploaded_by: string | null;
                        created_at: Date;
                        url: string | null;
                    }[];
                }[];
                payments_summary: {
                    amount_paid: number;
                    amount_pending: number;
                    payment_status: string;
                    currency: string;
                    order_total: number;
                    credit_notes_total: number;
                    customer_credit: number;
                };
                applied_line_discounts: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedLineDiscountDto[];
                applied_global_discount: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedGlobalDiscountDto | null;
                applied_discounts: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedLineDiscountDto[];
                discount_summary: {
                    line_discount_total: number;
                    global_discount_amount: number;
                    discount_total: number;
                    line_items: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedLineDiscountDto[];
                    global_discount: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedGlobalDiscountDto | null;
                };
                can_cancel: boolean;
                cancel_blocked_reason: string | null;
                can_send_to_collection: boolean;
                can_withdraw_from_collection: boolean;
                collection_send_blocked_reason: string | null;
                collection_withdraw_blocked_reason: string | null;
                advance_invoicing_enabled: boolean;
                advances_pos_only: boolean;
                can_stamp_advance: boolean;
                can_apply_advance: boolean;
                advance_invoice: import("../../electronic-invoicing/services/advance-cfdi.service").AdvanceInvoiceSummary | null;
                can_edit_lines: boolean;
                full_edit: boolean;
                control_desk: {
                    id: string;
                    sales_order_id: string;
                    folio: string;
                    customer_name: string | null;
                    customer_display_name: string | null;
                    expected_delivery_date: Date;
                    status: "cancelled" | "released" | "picking" | "waiting_assembly" | "assembling" | "assembled";
                    has_shortage: boolean;
                    assembly_started_at: Date | null;
                    stored_at: Date | null;
                    planned_shipment_id: string | null;
                    created_at: Date;
                    updated_at: Date;
                    sales_order: {
                        id: string;
                        folio: string;
                        general_status: string;
                        expected_delivery_date: Date;
                        notes: string | null;
                        total: number;
                        created_at: Date;
                        customer_display_name: string | null;
                        customer: {
                            id: number;
                            name: string;
                            lastname: string;
                            display_name: string | null;
                            phone: string;
                            company_name: string;
                        } | null;
                    } | null;
                    billing_branch: {
                        id: string;
                        code: string;
                        display_name: string;
                    } | null;
                    position: {
                        id: string;
                        code: string;
                        name: string | null;
                        row: number;
                        col: number;
                        kind: "assembly" | "storage";
                    } | null;
                    progress: {
                        warehouses_done: number;
                        warehouses_total: number;
                    };
                    tasks: {
                        id: string;
                        status: "pending" | "short" | "cancelled" | "in_progress" | "picked";
                        warehouse: {
                            id: string;
                            name: string;
                            code: string;
                            storage_kind: string | null;
                        } | null;
                        started_at: Date | null;
                        completed_at: Date | null;
                        return_note: string | null;
                        returned_at: Date | null;
                        return_count: number;
                        started_by_user: {
                            id: string;
                            first_name: string;
                            last_name: string;
                            pos_user_code: number | null;
                            pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                        } | null;
                        completed_by_user: {
                            id: string;
                            first_name: string;
                            last_name: string;
                            pos_user_code: number | null;
                            pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                        } | null;
                        lines_count: number;
                        quantity_requested_total: number;
                        lines: {
                            id: string;
                            sales_order_detail_id: string;
                            product_id: string;
                            product_name: string;
                            product_sku: string;
                            quantity: number;
                            quantity_picked: number;
                            uom_name: string;
                            weighed: boolean;
                            open_quantity: boolean;
                            uom_factor: number;
                            verify_issue: string | null;
                            verify_qty: number | null;
                            quantity_base_requested: number;
                            quantity_base_picked: number;
                            quantity_base_missing: number;
                            status: "pending" | "short" | "cancelled" | "picked";
                        }[];
                    }[];
                    pick_tasks: {
                        id: string;
                        status: "pending" | "short" | "cancelled" | "in_progress" | "picked";
                        warehouse: {
                            id: string;
                            name: string;
                            code: string;
                            storage_kind: string | null;
                        } | null;
                        started_at: Date | null;
                        completed_at: Date | null;
                        return_note: string | null;
                        returned_at: Date | null;
                        return_count: number;
                        started_by_user: {
                            id: string;
                            first_name: string;
                            last_name: string;
                            pos_user_code: number | null;
                            pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                        } | null;
                        completed_by_user: {
                            id: string;
                            first_name: string;
                            last_name: string;
                            pos_user_code: number | null;
                            pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                        } | null;
                        lines_count: number;
                        quantity_requested_total: number;
                        lines: {
                            id: string;
                            sales_order_detail_id: string;
                            product_id: string;
                            product_name: string;
                            product_sku: string;
                            quantity: number;
                            quantity_picked: number;
                            uom_name: string;
                            weighed: boolean;
                            open_quantity: boolean;
                            uom_factor: number;
                            verify_issue: string | null;
                            verify_qty: number | null;
                            quantity_base_requested: number;
                            quantity_base_picked: number;
                            quantity_base_missing: number;
                            status: "pending" | "short" | "cancelled" | "picked";
                        }[];
                    }[];
                    missing: {
                        warehouse_id: string | null;
                        warehouse_name: string | null;
                        product_name: string;
                        product_sku: string;
                        quantity_base_missing: number;
                    }[];
                } | null;
                razon_social: string;
                sucursal: string | null;
                fiscal_configuration: {
                    id: string;
                    razon_social: string;
                    rfc: string;
                } | null;
                billing_branch_id: string | null;
                billing_branch: {
                    id: string;
                    code: string;
                    address: string;
                    city: string;
                    state: string;
                    country: string;
                    postal_code: string;
                } | null;
                id: string;
                tenant: import("../../rbac").RBACTenant;
                tenant_id: string;
                folio: string;
                fiscal_configuration_id: string;
                warehouse_id: string | null;
                customer: import("../../../entities/customers/customer.entity").Customer;
                customer_id: number;
                expected_delivery_date: Date;
                expected_delivery_time: string | null;
                sales_order_type: string;
                fiscal_razon_social: string;
                payment_status: string;
                is_credit: boolean;
                invoice_requested: boolean;
                delivery_document: "invoice" | "remission" | null;
                delivery_payment: "cash" | "transfer" | "credit" | null;
                general_status: string;
                notes: string | null;
                walk_in_name: string | null;
                walk_in_phone: string | null;
                walk_in_rfc: string | null;
                is_special_order: boolean;
                special_order_parent_id: string | null;
                backorder_of_id: string | null;
                backorder_reason: string | null;
                delivery_date_pending: boolean;
                special_order_purchased_at: Date | null;
                special_order_purchased_by: string | null;
                converted_from_quotation_id: string | null;
                advance_invoice_id: string | null;
                sale_scope: import("../../../entities/sales-orders").SalesOrderSaleScope;
                requires_selection_assembly: boolean;
                for_shipping: boolean;
                corroborator: import("../../../entities/users/user.entity").User | null;
                corroborated_by: string | null;
                corroborated_at: Date | null;
                subtotal: number;
                iva_total: number;
                ieps_total: number;
                discount_total: number;
                global_discount: import("../../../entities/global-discounts/global-discount.entity").GlobalDiscount | null;
                global_discount_id: string | null;
                global_discount_amount: number;
                total: number;
                currency: string;
                exchange_rate: number | null;
                creator: import("../../../entities/users/user.entity").User;
                created_by: string;
                terminal_user_id: string | null;
                seller_user_id: string | null;
                assigned_seller_user_id: string | null;
                pos_daily_shift: import("../../../entities/pos/pos-daily-shift.entity").PosDailyShift;
                pos_daily_shift_id: string | null;
                pos_stage: import("../../../entities/sales-orders").SalesOrderPosStage | null;
                pos_caja_opened_at: Date | null;
                pos_caja_opened_by: string | null;
                collected_by_user_id: string | null;
                created_at: Date;
                updated_by: string;
                updated_at: Date;
                created_with_ai: boolean;
                line_items: import("../../../entities/sales-orders").SalesOrderDetail[];
            };
            line_items: any[];
            documents: any[];
            pos_collection: {
                id: string;
                sales_order_id: string;
                pos_daily_shift_id: string;
                customer_id: number;
                customer: {
                    id: number;
                    name: string;
                    lastname: string;
                    company_name: string;
                    fiscal_razon_social: string;
                    display_name: string | null;
                    is_walk_in: boolean;
                } | null;
                payment_method: import("../../../entities/pos/pos-sale-payment-method.enum").PosSalePaymentMethod;
                order_total_mxn: number;
                amount_cash_mxn: number;
                amount_cash_usd: number;
                usd_exchange_rate: number | null;
                amount_transfer_mxn: number;
                transfer_reference: string | null;
                transfer_payments: import("../../pos-shifts/utils/pos-transfer-payments.util").PosTransferPayment[];
                transfer_payer_name: string | null;
                transfer_payer_business_name: string | null;
                amount_card_mxn: number;
                amount_credit_mxn: number;
                amount_check_mxn: number;
                amount_check_usd: number;
                check_reference: string | null;
                check_payer_name: string | null;
                check_payer_phone: string | null;
                card_reference: string | null;
                card_kind: "credit" | "debit" | null;
                card_payer_name: string | null;
                card_payer_phone: string | null;
                card_payments: import("../../pos-shifts/utils/pos-card-payments.util").PosCardPayment[];
                received_cash_mxn: number;
                received_cash_usd: number;
                change_cash_mxn: number;
                change_cash_usd: number;
                collected_by_user_id: string;
                collected_by_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                notes: string | null;
                collected_at: Date;
                created_at: Date;
            } | null;
            payment_display: import("../utils/sales-order-payment-display.util").SalesOrderPaymentDisplay;
            payments: {
                id: string;
                sales_order_id: string;
                payment_date: Date;
                amount: number;
                currency: string;
                received_currency: "MXN" | "USD" | null;
                received_amount: number | null;
                exchange_rate: number | null;
                payment_method: import("../../../entities/pos/pos-sale-payment-method.enum").PosSalePaymentMethod;
                reference_number: string | null;
                notes: string | null;
                source: string;
                source_label: string | null;
                created_by: string;
                created_by_name: string | null;
                created_at: Date;
                documents: {
                    id: string;
                    payment_id: string;
                    file_name: string;
                    mime_type: string;
                    file_size: number;
                    notes: string | null;
                    uploaded_by: string | null;
                    created_at: Date;
                    url: string | null;
                }[];
            }[];
            payments_summary: {
                amount_paid: number;
                amount_pending: number;
                payment_status: string;
                currency: string;
                order_total: number;
                credit_notes_total: number;
                customer_credit: number;
            };
            discount_summary: {
                line_discount_total: number;
                global_discount_amount: number;
                discount_total: number;
                line_items: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedLineDiscountDto[];
                global_discount: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedGlobalDiscountDto | null;
            };
            applied_line_discounts: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedLineDiscountDto[];
            applied_global_discount: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedGlobalDiscountDto | null;
            shipping: {
                has_shipping: boolean;
                shipping_id: null;
                status: null;
                driver_name: null;
                truck_name: null;
                stop_sequence: null;
                route_summary: null;
                delivery?: undefined;
            } | {
                has_shipping: boolean;
                shipping_id: string;
                status: "Cancelado" | "En Ruta" | "Creado" | "Completado";
                delivery: {
                    reported_status: "delivered" | "partial" | "not_delivered" | null;
                    reason: "missing" | "other" | "customer_rejected_good" | "damaged" | "customer_absent" | null;
                    notes: string | null;
                    reported_at: Date | null;
                    approved_status: "delivered" | "partial" | "not_delivered" | null;
                    approved_at: Date | null;
                    lines: {
                        sales_order_detail_id: string;
                        ordered_quantity: number;
                        delivered_quantity: number | null;
                        returned_good_quantity: number | null;
                        returned_damaged_quantity: number | null;
                    }[];
                };
                driver_name: string | null;
                truck_name: string | null;
                stop_sequence: number;
                route_summary: {
                    distance_km: number | null;
                    stops_count: number;
                };
            };
            redeliveries: {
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
            } | null;
            backorder_links: {
                parent: {
                    id: string;
                    folio: string;
                    general_status: string;
                } | null;
                children: {
                    id: string;
                    folio: string;
                    general_status: string;
                }[];
            };
        };
    }>;
    removeLineItem(orderId: string, lineItemId: string, req: any): Promise<{
        from: string;
        to: string;
        total: number;
        orders_count: number;
        months: import("../../customers/utils/customer-purchase-trend.util").PurchaseTrendMonthPoint[];
        currency: string;
    } | {
        data: {
            header: {
                public_invoice_code: string | null;
                self_invoice_url: string | null;
                customer_display_name: string | null;
                customer_summary: {
                    id: number;
                    name: string;
                    lastname: string;
                    company_name: string;
                    fiscal_razon_social: string;
                    display_name: string | null;
                    is_walk_in: boolean;
                } | null;
                seller_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                assigned_seller_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                terminal_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                collected_by_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                corroborated_by_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                pos_collection: {
                    id: string;
                    sales_order_id: string;
                    pos_daily_shift_id: string;
                    customer_id: number;
                    customer: {
                        id: number;
                        name: string;
                        lastname: string;
                        company_name: string;
                        fiscal_razon_social: string;
                        display_name: string | null;
                        is_walk_in: boolean;
                    } | null;
                    payment_method: import("../../../entities/pos/pos-sale-payment-method.enum").PosSalePaymentMethod;
                    order_total_mxn: number;
                    amount_cash_mxn: number;
                    amount_cash_usd: number;
                    usd_exchange_rate: number | null;
                    amount_transfer_mxn: number;
                    transfer_reference: string | null;
                    transfer_payments: import("../../pos-shifts/utils/pos-transfer-payments.util").PosTransferPayment[];
                    transfer_payer_name: string | null;
                    transfer_payer_business_name: string | null;
                    amount_card_mxn: number;
                    amount_credit_mxn: number;
                    amount_check_mxn: number;
                    amount_check_usd: number;
                    check_reference: string | null;
                    check_payer_name: string | null;
                    check_payer_phone: string | null;
                    card_reference: string | null;
                    card_kind: "credit" | "debit" | null;
                    card_payer_name: string | null;
                    card_payer_phone: string | null;
                    card_payments: import("../../pos-shifts/utils/pos-card-payments.util").PosCardPayment[];
                    received_cash_mxn: number;
                    received_cash_usd: number;
                    change_cash_mxn: number;
                    change_cash_usd: number;
                    collected_by_user_id: string;
                    collected_by_user: {
                        id: string;
                        first_name: string;
                        last_name: string;
                        pos_user_code: number | null;
                        pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                    } | null;
                    notes: string | null;
                    collected_at: Date;
                    created_at: Date;
                } | null;
                payment_method: import("../../../entities/pos/pos-sale-payment-method.enum").PosSalePaymentMethod | null;
                payment_method_label: string | null;
                payment_breakdown_label: string | null;
                payment_display: import("../utils/sales-order-payment-display.util").SalesOrderPaymentDisplay;
                collection_channel: "mixed" | "manual" | "pos_cobranza" | null;
                collection_channel_label: string | null;
                payments: {
                    id: string;
                    sales_order_id: string;
                    payment_date: Date;
                    amount: number;
                    currency: string;
                    received_currency: "MXN" | "USD" | null;
                    received_amount: number | null;
                    exchange_rate: number | null;
                    payment_method: import("../../../entities/pos/pos-sale-payment-method.enum").PosSalePaymentMethod;
                    reference_number: string | null;
                    notes: string | null;
                    source: string;
                    source_label: string | null;
                    created_by: string;
                    created_by_name: string | null;
                    created_at: Date;
                    documents: {
                        id: string;
                        payment_id: string;
                        file_name: string;
                        mime_type: string;
                        file_size: number;
                        notes: string | null;
                        uploaded_by: string | null;
                        created_at: Date;
                        url: string | null;
                    }[];
                }[];
                payments_summary: {
                    amount_paid: number;
                    amount_pending: number;
                    payment_status: string;
                    currency: string;
                    order_total: number;
                    credit_notes_total: number;
                    customer_credit: number;
                };
                applied_line_discounts: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedLineDiscountDto[];
                applied_global_discount: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedGlobalDiscountDto | null;
                applied_discounts: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedLineDiscountDto[];
                discount_summary: {
                    line_discount_total: number;
                    global_discount_amount: number;
                    discount_total: number;
                    line_items: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedLineDiscountDto[];
                    global_discount: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedGlobalDiscountDto | null;
                };
                can_cancel: boolean;
                cancel_blocked_reason: string | null;
                can_send_to_collection: boolean;
                can_withdraw_from_collection: boolean;
                collection_send_blocked_reason: string | null;
                collection_withdraw_blocked_reason: string | null;
                advance_invoicing_enabled: boolean;
                advances_pos_only: boolean;
                can_stamp_advance: boolean;
                can_apply_advance: boolean;
                advance_invoice: import("../../electronic-invoicing/services/advance-cfdi.service").AdvanceInvoiceSummary | null;
                can_edit_lines: boolean;
                full_edit: boolean;
                control_desk: {
                    id: string;
                    sales_order_id: string;
                    folio: string;
                    customer_name: string | null;
                    customer_display_name: string | null;
                    expected_delivery_date: Date;
                    status: "cancelled" | "released" | "picking" | "waiting_assembly" | "assembling" | "assembled";
                    has_shortage: boolean;
                    assembly_started_at: Date | null;
                    stored_at: Date | null;
                    planned_shipment_id: string | null;
                    created_at: Date;
                    updated_at: Date;
                    sales_order: {
                        id: string;
                        folio: string;
                        general_status: string;
                        expected_delivery_date: Date;
                        notes: string | null;
                        total: number;
                        created_at: Date;
                        customer_display_name: string | null;
                        customer: {
                            id: number;
                            name: string;
                            lastname: string;
                            display_name: string | null;
                            phone: string;
                            company_name: string;
                        } | null;
                    } | null;
                    billing_branch: {
                        id: string;
                        code: string;
                        display_name: string;
                    } | null;
                    position: {
                        id: string;
                        code: string;
                        name: string | null;
                        row: number;
                        col: number;
                        kind: "assembly" | "storage";
                    } | null;
                    progress: {
                        warehouses_done: number;
                        warehouses_total: number;
                    };
                    tasks: {
                        id: string;
                        status: "pending" | "short" | "cancelled" | "in_progress" | "picked";
                        warehouse: {
                            id: string;
                            name: string;
                            code: string;
                            storage_kind: string | null;
                        } | null;
                        started_at: Date | null;
                        completed_at: Date | null;
                        return_note: string | null;
                        returned_at: Date | null;
                        return_count: number;
                        started_by_user: {
                            id: string;
                            first_name: string;
                            last_name: string;
                            pos_user_code: number | null;
                            pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                        } | null;
                        completed_by_user: {
                            id: string;
                            first_name: string;
                            last_name: string;
                            pos_user_code: number | null;
                            pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                        } | null;
                        lines_count: number;
                        quantity_requested_total: number;
                        lines: {
                            id: string;
                            sales_order_detail_id: string;
                            product_id: string;
                            product_name: string;
                            product_sku: string;
                            quantity: number;
                            quantity_picked: number;
                            uom_name: string;
                            weighed: boolean;
                            open_quantity: boolean;
                            uom_factor: number;
                            verify_issue: string | null;
                            verify_qty: number | null;
                            quantity_base_requested: number;
                            quantity_base_picked: number;
                            quantity_base_missing: number;
                            status: "pending" | "short" | "cancelled" | "picked";
                        }[];
                    }[];
                    pick_tasks: {
                        id: string;
                        status: "pending" | "short" | "cancelled" | "in_progress" | "picked";
                        warehouse: {
                            id: string;
                            name: string;
                            code: string;
                            storage_kind: string | null;
                        } | null;
                        started_at: Date | null;
                        completed_at: Date | null;
                        return_note: string | null;
                        returned_at: Date | null;
                        return_count: number;
                        started_by_user: {
                            id: string;
                            first_name: string;
                            last_name: string;
                            pos_user_code: number | null;
                            pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                        } | null;
                        completed_by_user: {
                            id: string;
                            first_name: string;
                            last_name: string;
                            pos_user_code: number | null;
                            pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                        } | null;
                        lines_count: number;
                        quantity_requested_total: number;
                        lines: {
                            id: string;
                            sales_order_detail_id: string;
                            product_id: string;
                            product_name: string;
                            product_sku: string;
                            quantity: number;
                            quantity_picked: number;
                            uom_name: string;
                            weighed: boolean;
                            open_quantity: boolean;
                            uom_factor: number;
                            verify_issue: string | null;
                            verify_qty: number | null;
                            quantity_base_requested: number;
                            quantity_base_picked: number;
                            quantity_base_missing: number;
                            status: "pending" | "short" | "cancelled" | "picked";
                        }[];
                    }[];
                    missing: {
                        warehouse_id: string | null;
                        warehouse_name: string | null;
                        product_name: string;
                        product_sku: string;
                        quantity_base_missing: number;
                    }[];
                } | null;
                razon_social: string;
                sucursal: string | null;
                fiscal_configuration: {
                    id: string;
                    razon_social: string;
                    rfc: string;
                } | null;
                billing_branch_id: string | null;
                billing_branch: {
                    id: string;
                    code: string;
                    address: string;
                    city: string;
                    state: string;
                    country: string;
                    postal_code: string;
                } | null;
                id: string;
                tenant: import("../../rbac").RBACTenant;
                tenant_id: string;
                folio: string;
                fiscal_configuration_id: string;
                warehouse_id: string | null;
                customer: import("../../../entities/customers/customer.entity").Customer;
                customer_id: number;
                expected_delivery_date: Date;
                expected_delivery_time: string | null;
                sales_order_type: string;
                fiscal_razon_social: string;
                payment_status: string;
                is_credit: boolean;
                invoice_requested: boolean;
                delivery_document: "invoice" | "remission" | null;
                delivery_payment: "cash" | "transfer" | "credit" | null;
                general_status: string;
                notes: string | null;
                walk_in_name: string | null;
                walk_in_phone: string | null;
                walk_in_rfc: string | null;
                is_special_order: boolean;
                special_order_parent_id: string | null;
                backorder_of_id: string | null;
                backorder_reason: string | null;
                delivery_date_pending: boolean;
                special_order_purchased_at: Date | null;
                special_order_purchased_by: string | null;
                converted_from_quotation_id: string | null;
                advance_invoice_id: string | null;
                sale_scope: import("../../../entities/sales-orders").SalesOrderSaleScope;
                requires_selection_assembly: boolean;
                for_shipping: boolean;
                corroborator: import("../../../entities/users/user.entity").User | null;
                corroborated_by: string | null;
                corroborated_at: Date | null;
                subtotal: number;
                iva_total: number;
                ieps_total: number;
                discount_total: number;
                global_discount: import("../../../entities/global-discounts/global-discount.entity").GlobalDiscount | null;
                global_discount_id: string | null;
                global_discount_amount: number;
                total: number;
                currency: string;
                exchange_rate: number | null;
                creator: import("../../../entities/users/user.entity").User;
                created_by: string;
                terminal_user_id: string | null;
                seller_user_id: string | null;
                assigned_seller_user_id: string | null;
                pos_daily_shift: import("../../../entities/pos/pos-daily-shift.entity").PosDailyShift;
                pos_daily_shift_id: string | null;
                pos_stage: import("../../../entities/sales-orders").SalesOrderPosStage | null;
                pos_caja_opened_at: Date | null;
                pos_caja_opened_by: string | null;
                collected_by_user_id: string | null;
                created_at: Date;
                updated_by: string;
                updated_at: Date;
                created_with_ai: boolean;
                line_items: import("../../../entities/sales-orders").SalesOrderDetail[];
            };
            line_items: any[];
            documents: any[];
            pos_collection: {
                id: string;
                sales_order_id: string;
                pos_daily_shift_id: string;
                customer_id: number;
                customer: {
                    id: number;
                    name: string;
                    lastname: string;
                    company_name: string;
                    fiscal_razon_social: string;
                    display_name: string | null;
                    is_walk_in: boolean;
                } | null;
                payment_method: import("../../../entities/pos/pos-sale-payment-method.enum").PosSalePaymentMethod;
                order_total_mxn: number;
                amount_cash_mxn: number;
                amount_cash_usd: number;
                usd_exchange_rate: number | null;
                amount_transfer_mxn: number;
                transfer_reference: string | null;
                transfer_payments: import("../../pos-shifts/utils/pos-transfer-payments.util").PosTransferPayment[];
                transfer_payer_name: string | null;
                transfer_payer_business_name: string | null;
                amount_card_mxn: number;
                amount_credit_mxn: number;
                amount_check_mxn: number;
                amount_check_usd: number;
                check_reference: string | null;
                check_payer_name: string | null;
                check_payer_phone: string | null;
                card_reference: string | null;
                card_kind: "credit" | "debit" | null;
                card_payer_name: string | null;
                card_payer_phone: string | null;
                card_payments: import("../../pos-shifts/utils/pos-card-payments.util").PosCardPayment[];
                received_cash_mxn: number;
                received_cash_usd: number;
                change_cash_mxn: number;
                change_cash_usd: number;
                collected_by_user_id: string;
                collected_by_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                notes: string | null;
                collected_at: Date;
                created_at: Date;
            } | null;
            payment_display: import("../utils/sales-order-payment-display.util").SalesOrderPaymentDisplay;
            payments: {
                id: string;
                sales_order_id: string;
                payment_date: Date;
                amount: number;
                currency: string;
                received_currency: "MXN" | "USD" | null;
                received_amount: number | null;
                exchange_rate: number | null;
                payment_method: import("../../../entities/pos/pos-sale-payment-method.enum").PosSalePaymentMethod;
                reference_number: string | null;
                notes: string | null;
                source: string;
                source_label: string | null;
                created_by: string;
                created_by_name: string | null;
                created_at: Date;
                documents: {
                    id: string;
                    payment_id: string;
                    file_name: string;
                    mime_type: string;
                    file_size: number;
                    notes: string | null;
                    uploaded_by: string | null;
                    created_at: Date;
                    url: string | null;
                }[];
            }[];
            payments_summary: {
                amount_paid: number;
                amount_pending: number;
                payment_status: string;
                currency: string;
                order_total: number;
                credit_notes_total: number;
                customer_credit: number;
            };
            discount_summary: {
                line_discount_total: number;
                global_discount_amount: number;
                discount_total: number;
                line_items: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedLineDiscountDto[];
                global_discount: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedGlobalDiscountDto | null;
            };
            applied_line_discounts: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedLineDiscountDto[];
            applied_global_discount: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedGlobalDiscountDto | null;
            shipping: {
                has_shipping: boolean;
                shipping_id: null;
                status: null;
                driver_name: null;
                truck_name: null;
                stop_sequence: null;
                route_summary: null;
                delivery?: undefined;
            } | {
                has_shipping: boolean;
                shipping_id: string;
                status: "Cancelado" | "En Ruta" | "Creado" | "Completado";
                delivery: {
                    reported_status: "delivered" | "partial" | "not_delivered" | null;
                    reason: "missing" | "other" | "customer_rejected_good" | "damaged" | "customer_absent" | null;
                    notes: string | null;
                    reported_at: Date | null;
                    approved_status: "delivered" | "partial" | "not_delivered" | null;
                    approved_at: Date | null;
                    lines: {
                        sales_order_detail_id: string;
                        ordered_quantity: number;
                        delivered_quantity: number | null;
                        returned_good_quantity: number | null;
                        returned_damaged_quantity: number | null;
                    }[];
                };
                driver_name: string | null;
                truck_name: string | null;
                stop_sequence: number;
                route_summary: {
                    distance_km: number | null;
                    stops_count: number;
                };
            };
            redeliveries: {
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
            } | null;
            backorder_links: {
                parent: {
                    id: string;
                    folio: string;
                    general_status: string;
                } | null;
                children: {
                    id: string;
                    folio: string;
                    general_status: string;
                }[];
            };
        };
    }>;
    updateNotes(id: string, dto: UpdateSalesOrderNotesDto, req: any): Promise<import("../../../entities/sales-orders").SalesOrder>;
    updateForShipping(id: string, dto: UpdateSalesOrderForShippingDto, req: any): Promise<import("../../../entities/sales-orders").SalesOrder>;
    updateSeller(id: string, dto: UpdateSalesOrderSellerDto, req: any): Promise<{
        from: string;
        to: string;
        total: number;
        orders_count: number;
        months: import("../../customers/utils/customer-purchase-trend.util").PurchaseTrendMonthPoint[];
        currency: string;
    } | {
        data: {
            header: {
                public_invoice_code: string | null;
                self_invoice_url: string | null;
                customer_display_name: string | null;
                customer_summary: {
                    id: number;
                    name: string;
                    lastname: string;
                    company_name: string;
                    fiscal_razon_social: string;
                    display_name: string | null;
                    is_walk_in: boolean;
                } | null;
                seller_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                assigned_seller_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                terminal_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                collected_by_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                corroborated_by_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                pos_collection: {
                    id: string;
                    sales_order_id: string;
                    pos_daily_shift_id: string;
                    customer_id: number;
                    customer: {
                        id: number;
                        name: string;
                        lastname: string;
                        company_name: string;
                        fiscal_razon_social: string;
                        display_name: string | null;
                        is_walk_in: boolean;
                    } | null;
                    payment_method: import("../../../entities/pos/pos-sale-payment-method.enum").PosSalePaymentMethod;
                    order_total_mxn: number;
                    amount_cash_mxn: number;
                    amount_cash_usd: number;
                    usd_exchange_rate: number | null;
                    amount_transfer_mxn: number;
                    transfer_reference: string | null;
                    transfer_payments: import("../../pos-shifts/utils/pos-transfer-payments.util").PosTransferPayment[];
                    transfer_payer_name: string | null;
                    transfer_payer_business_name: string | null;
                    amount_card_mxn: number;
                    amount_credit_mxn: number;
                    amount_check_mxn: number;
                    amount_check_usd: number;
                    check_reference: string | null;
                    check_payer_name: string | null;
                    check_payer_phone: string | null;
                    card_reference: string | null;
                    card_kind: "credit" | "debit" | null;
                    card_payer_name: string | null;
                    card_payer_phone: string | null;
                    card_payments: import("../../pos-shifts/utils/pos-card-payments.util").PosCardPayment[];
                    received_cash_mxn: number;
                    received_cash_usd: number;
                    change_cash_mxn: number;
                    change_cash_usd: number;
                    collected_by_user_id: string;
                    collected_by_user: {
                        id: string;
                        first_name: string;
                        last_name: string;
                        pos_user_code: number | null;
                        pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                    } | null;
                    notes: string | null;
                    collected_at: Date;
                    created_at: Date;
                } | null;
                payment_method: import("../../../entities/pos/pos-sale-payment-method.enum").PosSalePaymentMethod | null;
                payment_method_label: string | null;
                payment_breakdown_label: string | null;
                payment_display: import("../utils/sales-order-payment-display.util").SalesOrderPaymentDisplay;
                collection_channel: "mixed" | "manual" | "pos_cobranza" | null;
                collection_channel_label: string | null;
                payments: {
                    id: string;
                    sales_order_id: string;
                    payment_date: Date;
                    amount: number;
                    currency: string;
                    received_currency: "MXN" | "USD" | null;
                    received_amount: number | null;
                    exchange_rate: number | null;
                    payment_method: import("../../../entities/pos/pos-sale-payment-method.enum").PosSalePaymentMethod;
                    reference_number: string | null;
                    notes: string | null;
                    source: string;
                    source_label: string | null;
                    created_by: string;
                    created_by_name: string | null;
                    created_at: Date;
                    documents: {
                        id: string;
                        payment_id: string;
                        file_name: string;
                        mime_type: string;
                        file_size: number;
                        notes: string | null;
                        uploaded_by: string | null;
                        created_at: Date;
                        url: string | null;
                    }[];
                }[];
                payments_summary: {
                    amount_paid: number;
                    amount_pending: number;
                    payment_status: string;
                    currency: string;
                    order_total: number;
                    credit_notes_total: number;
                    customer_credit: number;
                };
                applied_line_discounts: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedLineDiscountDto[];
                applied_global_discount: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedGlobalDiscountDto | null;
                applied_discounts: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedLineDiscountDto[];
                discount_summary: {
                    line_discount_total: number;
                    global_discount_amount: number;
                    discount_total: number;
                    line_items: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedLineDiscountDto[];
                    global_discount: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedGlobalDiscountDto | null;
                };
                can_cancel: boolean;
                cancel_blocked_reason: string | null;
                can_send_to_collection: boolean;
                can_withdraw_from_collection: boolean;
                collection_send_blocked_reason: string | null;
                collection_withdraw_blocked_reason: string | null;
                advance_invoicing_enabled: boolean;
                advances_pos_only: boolean;
                can_stamp_advance: boolean;
                can_apply_advance: boolean;
                advance_invoice: import("../../electronic-invoicing/services/advance-cfdi.service").AdvanceInvoiceSummary | null;
                can_edit_lines: boolean;
                full_edit: boolean;
                control_desk: {
                    id: string;
                    sales_order_id: string;
                    folio: string;
                    customer_name: string | null;
                    customer_display_name: string | null;
                    expected_delivery_date: Date;
                    status: "cancelled" | "released" | "picking" | "waiting_assembly" | "assembling" | "assembled";
                    has_shortage: boolean;
                    assembly_started_at: Date | null;
                    stored_at: Date | null;
                    planned_shipment_id: string | null;
                    created_at: Date;
                    updated_at: Date;
                    sales_order: {
                        id: string;
                        folio: string;
                        general_status: string;
                        expected_delivery_date: Date;
                        notes: string | null;
                        total: number;
                        created_at: Date;
                        customer_display_name: string | null;
                        customer: {
                            id: number;
                            name: string;
                            lastname: string;
                            display_name: string | null;
                            phone: string;
                            company_name: string;
                        } | null;
                    } | null;
                    billing_branch: {
                        id: string;
                        code: string;
                        display_name: string;
                    } | null;
                    position: {
                        id: string;
                        code: string;
                        name: string | null;
                        row: number;
                        col: number;
                        kind: "assembly" | "storage";
                    } | null;
                    progress: {
                        warehouses_done: number;
                        warehouses_total: number;
                    };
                    tasks: {
                        id: string;
                        status: "pending" | "short" | "cancelled" | "in_progress" | "picked";
                        warehouse: {
                            id: string;
                            name: string;
                            code: string;
                            storage_kind: string | null;
                        } | null;
                        started_at: Date | null;
                        completed_at: Date | null;
                        return_note: string | null;
                        returned_at: Date | null;
                        return_count: number;
                        started_by_user: {
                            id: string;
                            first_name: string;
                            last_name: string;
                            pos_user_code: number | null;
                            pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                        } | null;
                        completed_by_user: {
                            id: string;
                            first_name: string;
                            last_name: string;
                            pos_user_code: number | null;
                            pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                        } | null;
                        lines_count: number;
                        quantity_requested_total: number;
                        lines: {
                            id: string;
                            sales_order_detail_id: string;
                            product_id: string;
                            product_name: string;
                            product_sku: string;
                            quantity: number;
                            quantity_picked: number;
                            uom_name: string;
                            weighed: boolean;
                            open_quantity: boolean;
                            uom_factor: number;
                            verify_issue: string | null;
                            verify_qty: number | null;
                            quantity_base_requested: number;
                            quantity_base_picked: number;
                            quantity_base_missing: number;
                            status: "pending" | "short" | "cancelled" | "picked";
                        }[];
                    }[];
                    pick_tasks: {
                        id: string;
                        status: "pending" | "short" | "cancelled" | "in_progress" | "picked";
                        warehouse: {
                            id: string;
                            name: string;
                            code: string;
                            storage_kind: string | null;
                        } | null;
                        started_at: Date | null;
                        completed_at: Date | null;
                        return_note: string | null;
                        returned_at: Date | null;
                        return_count: number;
                        started_by_user: {
                            id: string;
                            first_name: string;
                            last_name: string;
                            pos_user_code: number | null;
                            pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                        } | null;
                        completed_by_user: {
                            id: string;
                            first_name: string;
                            last_name: string;
                            pos_user_code: number | null;
                            pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                        } | null;
                        lines_count: number;
                        quantity_requested_total: number;
                        lines: {
                            id: string;
                            sales_order_detail_id: string;
                            product_id: string;
                            product_name: string;
                            product_sku: string;
                            quantity: number;
                            quantity_picked: number;
                            uom_name: string;
                            weighed: boolean;
                            open_quantity: boolean;
                            uom_factor: number;
                            verify_issue: string | null;
                            verify_qty: number | null;
                            quantity_base_requested: number;
                            quantity_base_picked: number;
                            quantity_base_missing: number;
                            status: "pending" | "short" | "cancelled" | "picked";
                        }[];
                    }[];
                    missing: {
                        warehouse_id: string | null;
                        warehouse_name: string | null;
                        product_name: string;
                        product_sku: string;
                        quantity_base_missing: number;
                    }[];
                } | null;
                razon_social: string;
                sucursal: string | null;
                fiscal_configuration: {
                    id: string;
                    razon_social: string;
                    rfc: string;
                } | null;
                billing_branch_id: string | null;
                billing_branch: {
                    id: string;
                    code: string;
                    address: string;
                    city: string;
                    state: string;
                    country: string;
                    postal_code: string;
                } | null;
                id: string;
                tenant: import("../../rbac").RBACTenant;
                tenant_id: string;
                folio: string;
                fiscal_configuration_id: string;
                warehouse_id: string | null;
                customer: import("../../../entities/customers/customer.entity").Customer;
                customer_id: number;
                expected_delivery_date: Date;
                expected_delivery_time: string | null;
                sales_order_type: string;
                fiscal_razon_social: string;
                payment_status: string;
                is_credit: boolean;
                invoice_requested: boolean;
                delivery_document: "invoice" | "remission" | null;
                delivery_payment: "cash" | "transfer" | "credit" | null;
                general_status: string;
                notes: string | null;
                walk_in_name: string | null;
                walk_in_phone: string | null;
                walk_in_rfc: string | null;
                is_special_order: boolean;
                special_order_parent_id: string | null;
                backorder_of_id: string | null;
                backorder_reason: string | null;
                delivery_date_pending: boolean;
                special_order_purchased_at: Date | null;
                special_order_purchased_by: string | null;
                converted_from_quotation_id: string | null;
                advance_invoice_id: string | null;
                sale_scope: import("../../../entities/sales-orders").SalesOrderSaleScope;
                requires_selection_assembly: boolean;
                for_shipping: boolean;
                corroborator: import("../../../entities/users/user.entity").User | null;
                corroborated_by: string | null;
                corroborated_at: Date | null;
                subtotal: number;
                iva_total: number;
                ieps_total: number;
                discount_total: number;
                global_discount: import("../../../entities/global-discounts/global-discount.entity").GlobalDiscount | null;
                global_discount_id: string | null;
                global_discount_amount: number;
                total: number;
                currency: string;
                exchange_rate: number | null;
                creator: import("../../../entities/users/user.entity").User;
                created_by: string;
                terminal_user_id: string | null;
                seller_user_id: string | null;
                assigned_seller_user_id: string | null;
                pos_daily_shift: import("../../../entities/pos/pos-daily-shift.entity").PosDailyShift;
                pos_daily_shift_id: string | null;
                pos_stage: import("../../../entities/sales-orders").SalesOrderPosStage | null;
                pos_caja_opened_at: Date | null;
                pos_caja_opened_by: string | null;
                collected_by_user_id: string | null;
                created_at: Date;
                updated_by: string;
                updated_at: Date;
                created_with_ai: boolean;
                line_items: import("../../../entities/sales-orders").SalesOrderDetail[];
            };
            line_items: any[];
            documents: any[];
            pos_collection: {
                id: string;
                sales_order_id: string;
                pos_daily_shift_id: string;
                customer_id: number;
                customer: {
                    id: number;
                    name: string;
                    lastname: string;
                    company_name: string;
                    fiscal_razon_social: string;
                    display_name: string | null;
                    is_walk_in: boolean;
                } | null;
                payment_method: import("../../../entities/pos/pos-sale-payment-method.enum").PosSalePaymentMethod;
                order_total_mxn: number;
                amount_cash_mxn: number;
                amount_cash_usd: number;
                usd_exchange_rate: number | null;
                amount_transfer_mxn: number;
                transfer_reference: string | null;
                transfer_payments: import("../../pos-shifts/utils/pos-transfer-payments.util").PosTransferPayment[];
                transfer_payer_name: string | null;
                transfer_payer_business_name: string | null;
                amount_card_mxn: number;
                amount_credit_mxn: number;
                amount_check_mxn: number;
                amount_check_usd: number;
                check_reference: string | null;
                check_payer_name: string | null;
                check_payer_phone: string | null;
                card_reference: string | null;
                card_kind: "credit" | "debit" | null;
                card_payer_name: string | null;
                card_payer_phone: string | null;
                card_payments: import("../../pos-shifts/utils/pos-card-payments.util").PosCardPayment[];
                received_cash_mxn: number;
                received_cash_usd: number;
                change_cash_mxn: number;
                change_cash_usd: number;
                collected_by_user_id: string;
                collected_by_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                notes: string | null;
                collected_at: Date;
                created_at: Date;
            } | null;
            payment_display: import("../utils/sales-order-payment-display.util").SalesOrderPaymentDisplay;
            payments: {
                id: string;
                sales_order_id: string;
                payment_date: Date;
                amount: number;
                currency: string;
                received_currency: "MXN" | "USD" | null;
                received_amount: number | null;
                exchange_rate: number | null;
                payment_method: import("../../../entities/pos/pos-sale-payment-method.enum").PosSalePaymentMethod;
                reference_number: string | null;
                notes: string | null;
                source: string;
                source_label: string | null;
                created_by: string;
                created_by_name: string | null;
                created_at: Date;
                documents: {
                    id: string;
                    payment_id: string;
                    file_name: string;
                    mime_type: string;
                    file_size: number;
                    notes: string | null;
                    uploaded_by: string | null;
                    created_at: Date;
                    url: string | null;
                }[];
            }[];
            payments_summary: {
                amount_paid: number;
                amount_pending: number;
                payment_status: string;
                currency: string;
                order_total: number;
                credit_notes_total: number;
                customer_credit: number;
            };
            discount_summary: {
                line_discount_total: number;
                global_discount_amount: number;
                discount_total: number;
                line_items: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedLineDiscountDto[];
                global_discount: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedGlobalDiscountDto | null;
            };
            applied_line_discounts: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedLineDiscountDto[];
            applied_global_discount: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedGlobalDiscountDto | null;
            shipping: {
                has_shipping: boolean;
                shipping_id: null;
                status: null;
                driver_name: null;
                truck_name: null;
                stop_sequence: null;
                route_summary: null;
                delivery?: undefined;
            } | {
                has_shipping: boolean;
                shipping_id: string;
                status: "Cancelado" | "En Ruta" | "Creado" | "Completado";
                delivery: {
                    reported_status: "delivered" | "partial" | "not_delivered" | null;
                    reason: "missing" | "other" | "customer_rejected_good" | "damaged" | "customer_absent" | null;
                    notes: string | null;
                    reported_at: Date | null;
                    approved_status: "delivered" | "partial" | "not_delivered" | null;
                    approved_at: Date | null;
                    lines: {
                        sales_order_detail_id: string;
                        ordered_quantity: number;
                        delivered_quantity: number | null;
                        returned_good_quantity: number | null;
                        returned_damaged_quantity: number | null;
                    }[];
                };
                driver_name: string | null;
                truck_name: string | null;
                stop_sequence: number;
                route_summary: {
                    distance_km: number | null;
                    stops_count: number;
                };
            };
            redeliveries: {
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
            } | null;
            backorder_links: {
                parent: {
                    id: string;
                    folio: string;
                    general_status: string;
                } | null;
                children: {
                    id: string;
                    folio: string;
                    general_status: string;
                }[];
            };
        };
    }>;
    updateAssignedSeller(id: string, dto: UpdateSalesOrderAssignedSellerDto, req: any): Promise<{
        from: string;
        to: string;
        total: number;
        orders_count: number;
        months: import("../../customers/utils/customer-purchase-trend.util").PurchaseTrendMonthPoint[];
        currency: string;
    } | {
        data: {
            header: {
                public_invoice_code: string | null;
                self_invoice_url: string | null;
                customer_display_name: string | null;
                customer_summary: {
                    id: number;
                    name: string;
                    lastname: string;
                    company_name: string;
                    fiscal_razon_social: string;
                    display_name: string | null;
                    is_walk_in: boolean;
                } | null;
                seller_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                assigned_seller_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                terminal_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                collected_by_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                corroborated_by_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                pos_collection: {
                    id: string;
                    sales_order_id: string;
                    pos_daily_shift_id: string;
                    customer_id: number;
                    customer: {
                        id: number;
                        name: string;
                        lastname: string;
                        company_name: string;
                        fiscal_razon_social: string;
                        display_name: string | null;
                        is_walk_in: boolean;
                    } | null;
                    payment_method: import("../../../entities/pos/pos-sale-payment-method.enum").PosSalePaymentMethod;
                    order_total_mxn: number;
                    amount_cash_mxn: number;
                    amount_cash_usd: number;
                    usd_exchange_rate: number | null;
                    amount_transfer_mxn: number;
                    transfer_reference: string | null;
                    transfer_payments: import("../../pos-shifts/utils/pos-transfer-payments.util").PosTransferPayment[];
                    transfer_payer_name: string | null;
                    transfer_payer_business_name: string | null;
                    amount_card_mxn: number;
                    amount_credit_mxn: number;
                    amount_check_mxn: number;
                    amount_check_usd: number;
                    check_reference: string | null;
                    check_payer_name: string | null;
                    check_payer_phone: string | null;
                    card_reference: string | null;
                    card_kind: "credit" | "debit" | null;
                    card_payer_name: string | null;
                    card_payer_phone: string | null;
                    card_payments: import("../../pos-shifts/utils/pos-card-payments.util").PosCardPayment[];
                    received_cash_mxn: number;
                    received_cash_usd: number;
                    change_cash_mxn: number;
                    change_cash_usd: number;
                    collected_by_user_id: string;
                    collected_by_user: {
                        id: string;
                        first_name: string;
                        last_name: string;
                        pos_user_code: number | null;
                        pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                    } | null;
                    notes: string | null;
                    collected_at: Date;
                    created_at: Date;
                } | null;
                payment_method: import("../../../entities/pos/pos-sale-payment-method.enum").PosSalePaymentMethod | null;
                payment_method_label: string | null;
                payment_breakdown_label: string | null;
                payment_display: import("../utils/sales-order-payment-display.util").SalesOrderPaymentDisplay;
                collection_channel: "mixed" | "manual" | "pos_cobranza" | null;
                collection_channel_label: string | null;
                payments: {
                    id: string;
                    sales_order_id: string;
                    payment_date: Date;
                    amount: number;
                    currency: string;
                    received_currency: "MXN" | "USD" | null;
                    received_amount: number | null;
                    exchange_rate: number | null;
                    payment_method: import("../../../entities/pos/pos-sale-payment-method.enum").PosSalePaymentMethod;
                    reference_number: string | null;
                    notes: string | null;
                    source: string;
                    source_label: string | null;
                    created_by: string;
                    created_by_name: string | null;
                    created_at: Date;
                    documents: {
                        id: string;
                        payment_id: string;
                        file_name: string;
                        mime_type: string;
                        file_size: number;
                        notes: string | null;
                        uploaded_by: string | null;
                        created_at: Date;
                        url: string | null;
                    }[];
                }[];
                payments_summary: {
                    amount_paid: number;
                    amount_pending: number;
                    payment_status: string;
                    currency: string;
                    order_total: number;
                    credit_notes_total: number;
                    customer_credit: number;
                };
                applied_line_discounts: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedLineDiscountDto[];
                applied_global_discount: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedGlobalDiscountDto | null;
                applied_discounts: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedLineDiscountDto[];
                discount_summary: {
                    line_discount_total: number;
                    global_discount_amount: number;
                    discount_total: number;
                    line_items: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedLineDiscountDto[];
                    global_discount: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedGlobalDiscountDto | null;
                };
                can_cancel: boolean;
                cancel_blocked_reason: string | null;
                can_send_to_collection: boolean;
                can_withdraw_from_collection: boolean;
                collection_send_blocked_reason: string | null;
                collection_withdraw_blocked_reason: string | null;
                advance_invoicing_enabled: boolean;
                advances_pos_only: boolean;
                can_stamp_advance: boolean;
                can_apply_advance: boolean;
                advance_invoice: import("../../electronic-invoicing/services/advance-cfdi.service").AdvanceInvoiceSummary | null;
                can_edit_lines: boolean;
                full_edit: boolean;
                control_desk: {
                    id: string;
                    sales_order_id: string;
                    folio: string;
                    customer_name: string | null;
                    customer_display_name: string | null;
                    expected_delivery_date: Date;
                    status: "cancelled" | "released" | "picking" | "waiting_assembly" | "assembling" | "assembled";
                    has_shortage: boolean;
                    assembly_started_at: Date | null;
                    stored_at: Date | null;
                    planned_shipment_id: string | null;
                    created_at: Date;
                    updated_at: Date;
                    sales_order: {
                        id: string;
                        folio: string;
                        general_status: string;
                        expected_delivery_date: Date;
                        notes: string | null;
                        total: number;
                        created_at: Date;
                        customer_display_name: string | null;
                        customer: {
                            id: number;
                            name: string;
                            lastname: string;
                            display_name: string | null;
                            phone: string;
                            company_name: string;
                        } | null;
                    } | null;
                    billing_branch: {
                        id: string;
                        code: string;
                        display_name: string;
                    } | null;
                    position: {
                        id: string;
                        code: string;
                        name: string | null;
                        row: number;
                        col: number;
                        kind: "assembly" | "storage";
                    } | null;
                    progress: {
                        warehouses_done: number;
                        warehouses_total: number;
                    };
                    tasks: {
                        id: string;
                        status: "pending" | "short" | "cancelled" | "in_progress" | "picked";
                        warehouse: {
                            id: string;
                            name: string;
                            code: string;
                            storage_kind: string | null;
                        } | null;
                        started_at: Date | null;
                        completed_at: Date | null;
                        return_note: string | null;
                        returned_at: Date | null;
                        return_count: number;
                        started_by_user: {
                            id: string;
                            first_name: string;
                            last_name: string;
                            pos_user_code: number | null;
                            pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                        } | null;
                        completed_by_user: {
                            id: string;
                            first_name: string;
                            last_name: string;
                            pos_user_code: number | null;
                            pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                        } | null;
                        lines_count: number;
                        quantity_requested_total: number;
                        lines: {
                            id: string;
                            sales_order_detail_id: string;
                            product_id: string;
                            product_name: string;
                            product_sku: string;
                            quantity: number;
                            quantity_picked: number;
                            uom_name: string;
                            weighed: boolean;
                            open_quantity: boolean;
                            uom_factor: number;
                            verify_issue: string | null;
                            verify_qty: number | null;
                            quantity_base_requested: number;
                            quantity_base_picked: number;
                            quantity_base_missing: number;
                            status: "pending" | "short" | "cancelled" | "picked";
                        }[];
                    }[];
                    pick_tasks: {
                        id: string;
                        status: "pending" | "short" | "cancelled" | "in_progress" | "picked";
                        warehouse: {
                            id: string;
                            name: string;
                            code: string;
                            storage_kind: string | null;
                        } | null;
                        started_at: Date | null;
                        completed_at: Date | null;
                        return_note: string | null;
                        returned_at: Date | null;
                        return_count: number;
                        started_by_user: {
                            id: string;
                            first_name: string;
                            last_name: string;
                            pos_user_code: number | null;
                            pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                        } | null;
                        completed_by_user: {
                            id: string;
                            first_name: string;
                            last_name: string;
                            pos_user_code: number | null;
                            pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                        } | null;
                        lines_count: number;
                        quantity_requested_total: number;
                        lines: {
                            id: string;
                            sales_order_detail_id: string;
                            product_id: string;
                            product_name: string;
                            product_sku: string;
                            quantity: number;
                            quantity_picked: number;
                            uom_name: string;
                            weighed: boolean;
                            open_quantity: boolean;
                            uom_factor: number;
                            verify_issue: string | null;
                            verify_qty: number | null;
                            quantity_base_requested: number;
                            quantity_base_picked: number;
                            quantity_base_missing: number;
                            status: "pending" | "short" | "cancelled" | "picked";
                        }[];
                    }[];
                    missing: {
                        warehouse_id: string | null;
                        warehouse_name: string | null;
                        product_name: string;
                        product_sku: string;
                        quantity_base_missing: number;
                    }[];
                } | null;
                razon_social: string;
                sucursal: string | null;
                fiscal_configuration: {
                    id: string;
                    razon_social: string;
                    rfc: string;
                } | null;
                billing_branch_id: string | null;
                billing_branch: {
                    id: string;
                    code: string;
                    address: string;
                    city: string;
                    state: string;
                    country: string;
                    postal_code: string;
                } | null;
                id: string;
                tenant: import("../../rbac").RBACTenant;
                tenant_id: string;
                folio: string;
                fiscal_configuration_id: string;
                warehouse_id: string | null;
                customer: import("../../../entities/customers/customer.entity").Customer;
                customer_id: number;
                expected_delivery_date: Date;
                expected_delivery_time: string | null;
                sales_order_type: string;
                fiscal_razon_social: string;
                payment_status: string;
                is_credit: boolean;
                invoice_requested: boolean;
                delivery_document: "invoice" | "remission" | null;
                delivery_payment: "cash" | "transfer" | "credit" | null;
                general_status: string;
                notes: string | null;
                walk_in_name: string | null;
                walk_in_phone: string | null;
                walk_in_rfc: string | null;
                is_special_order: boolean;
                special_order_parent_id: string | null;
                backorder_of_id: string | null;
                backorder_reason: string | null;
                delivery_date_pending: boolean;
                special_order_purchased_at: Date | null;
                special_order_purchased_by: string | null;
                converted_from_quotation_id: string | null;
                advance_invoice_id: string | null;
                sale_scope: import("../../../entities/sales-orders").SalesOrderSaleScope;
                requires_selection_assembly: boolean;
                for_shipping: boolean;
                corroborator: import("../../../entities/users/user.entity").User | null;
                corroborated_by: string | null;
                corroborated_at: Date | null;
                subtotal: number;
                iva_total: number;
                ieps_total: number;
                discount_total: number;
                global_discount: import("../../../entities/global-discounts/global-discount.entity").GlobalDiscount | null;
                global_discount_id: string | null;
                global_discount_amount: number;
                total: number;
                currency: string;
                exchange_rate: number | null;
                creator: import("../../../entities/users/user.entity").User;
                created_by: string;
                terminal_user_id: string | null;
                seller_user_id: string | null;
                assigned_seller_user_id: string | null;
                pos_daily_shift: import("../../../entities/pos/pos-daily-shift.entity").PosDailyShift;
                pos_daily_shift_id: string | null;
                pos_stage: import("../../../entities/sales-orders").SalesOrderPosStage | null;
                pos_caja_opened_at: Date | null;
                pos_caja_opened_by: string | null;
                collected_by_user_id: string | null;
                created_at: Date;
                updated_by: string;
                updated_at: Date;
                created_with_ai: boolean;
                line_items: import("../../../entities/sales-orders").SalesOrderDetail[];
            };
            line_items: any[];
            documents: any[];
            pos_collection: {
                id: string;
                sales_order_id: string;
                pos_daily_shift_id: string;
                customer_id: number;
                customer: {
                    id: number;
                    name: string;
                    lastname: string;
                    company_name: string;
                    fiscal_razon_social: string;
                    display_name: string | null;
                    is_walk_in: boolean;
                } | null;
                payment_method: import("../../../entities/pos/pos-sale-payment-method.enum").PosSalePaymentMethod;
                order_total_mxn: number;
                amount_cash_mxn: number;
                amount_cash_usd: number;
                usd_exchange_rate: number | null;
                amount_transfer_mxn: number;
                transfer_reference: string | null;
                transfer_payments: import("../../pos-shifts/utils/pos-transfer-payments.util").PosTransferPayment[];
                transfer_payer_name: string | null;
                transfer_payer_business_name: string | null;
                amount_card_mxn: number;
                amount_credit_mxn: number;
                amount_check_mxn: number;
                amount_check_usd: number;
                check_reference: string | null;
                check_payer_name: string | null;
                check_payer_phone: string | null;
                card_reference: string | null;
                card_kind: "credit" | "debit" | null;
                card_payer_name: string | null;
                card_payer_phone: string | null;
                card_payments: import("../../pos-shifts/utils/pos-card-payments.util").PosCardPayment[];
                received_cash_mxn: number;
                received_cash_usd: number;
                change_cash_mxn: number;
                change_cash_usd: number;
                collected_by_user_id: string;
                collected_by_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                notes: string | null;
                collected_at: Date;
                created_at: Date;
            } | null;
            payment_display: import("../utils/sales-order-payment-display.util").SalesOrderPaymentDisplay;
            payments: {
                id: string;
                sales_order_id: string;
                payment_date: Date;
                amount: number;
                currency: string;
                received_currency: "MXN" | "USD" | null;
                received_amount: number | null;
                exchange_rate: number | null;
                payment_method: import("../../../entities/pos/pos-sale-payment-method.enum").PosSalePaymentMethod;
                reference_number: string | null;
                notes: string | null;
                source: string;
                source_label: string | null;
                created_by: string;
                created_by_name: string | null;
                created_at: Date;
                documents: {
                    id: string;
                    payment_id: string;
                    file_name: string;
                    mime_type: string;
                    file_size: number;
                    notes: string | null;
                    uploaded_by: string | null;
                    created_at: Date;
                    url: string | null;
                }[];
            }[];
            payments_summary: {
                amount_paid: number;
                amount_pending: number;
                payment_status: string;
                currency: string;
                order_total: number;
                credit_notes_total: number;
                customer_credit: number;
            };
            discount_summary: {
                line_discount_total: number;
                global_discount_amount: number;
                discount_total: number;
                line_items: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedLineDiscountDto[];
                global_discount: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedGlobalDiscountDto | null;
            };
            applied_line_discounts: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedLineDiscountDto[];
            applied_global_discount: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedGlobalDiscountDto | null;
            shipping: {
                has_shipping: boolean;
                shipping_id: null;
                status: null;
                driver_name: null;
                truck_name: null;
                stop_sequence: null;
                route_summary: null;
                delivery?: undefined;
            } | {
                has_shipping: boolean;
                shipping_id: string;
                status: "Cancelado" | "En Ruta" | "Creado" | "Completado";
                delivery: {
                    reported_status: "delivered" | "partial" | "not_delivered" | null;
                    reason: "missing" | "other" | "customer_rejected_good" | "damaged" | "customer_absent" | null;
                    notes: string | null;
                    reported_at: Date | null;
                    approved_status: "delivered" | "partial" | "not_delivered" | null;
                    approved_at: Date | null;
                    lines: {
                        sales_order_detail_id: string;
                        ordered_quantity: number;
                        delivered_quantity: number | null;
                        returned_good_quantity: number | null;
                        returned_damaged_quantity: number | null;
                    }[];
                };
                driver_name: string | null;
                truck_name: string | null;
                stop_sequence: number;
                route_summary: {
                    distance_km: number | null;
                    stops_count: number;
                };
            };
            redeliveries: {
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
            } | null;
            backorder_links: {
                parent: {
                    id: string;
                    folio: string;
                    general_status: string;
                } | null;
                children: {
                    id: string;
                    folio: string;
                    general_status: string;
                }[];
            };
        };
    }>;
    getPayments(id: string, req: any): Promise<{
        payments: {
            id: string;
            sales_order_id: string;
            payment_date: Date;
            amount: number;
            currency: string;
            received_currency: "MXN" | "USD" | null;
            received_amount: number | null;
            exchange_rate: number | null;
            payment_method: import("../../../entities/pos/pos-sale-payment-method.enum").PosSalePaymentMethod;
            reference_number: string | null;
            notes: string | null;
            source: string;
            source_label: string | null;
            created_by: string;
            created_by_name: string | null;
            created_at: Date;
            documents: {
                id: string;
                payment_id: string;
                file_name: string;
                mime_type: string;
                file_size: number;
                notes: string | null;
                uploaded_by: string | null;
                created_at: Date;
                url: string | null;
            }[];
        }[];
        summary: {
            amount_paid: number;
            amount_pending: number;
            payment_status: string;
            currency: string;
            order_total: number;
            credit_notes_total: number;
            customer_credit: number;
        };
    }>;
    getPaymentQuote(id: string, date: string | undefined, req: any): Promise<{
        enabled: false;
        usd_debt?: undefined;
        debt_rate?: undefined;
        exchange_rate?: undefined;
        pending_mxn?: undefined;
        pending_usd?: undefined;
    } | {
        enabled: true;
        usd_debt: boolean;
        debt_rate: number | null;
        exchange_rate: number | null;
        pending_mxn: number;
        pending_usd: number | null;
    }>;
    createPayment(id: string, dto: CreateSalesOrderPaymentDto, req: any): Promise<{
        payment: {
            id: string;
            sales_order_id: string;
            payment_date: Date;
            amount: number;
            currency: string;
            received_currency: "MXN" | "USD" | null;
            received_amount: number | null;
            exchange_rate: number | null;
            payment_method: import("../../../entities/pos/pos-sale-payment-method.enum").PosSalePaymentMethod;
            reference_number: string | null;
            notes: string | null;
            source: string;
            source_label: string | null;
            created_by: string;
            created_by_name: string | null;
            created_at: Date;
            documents: {
                id: string;
                payment_id: string;
                file_name: string;
                mime_type: string;
                file_size: number;
                notes: string | null;
                uploaded_by: string | null;
                created_at: Date;
                url: string | null;
            }[];
        };
        summary: {
            amount_paid: number;
            amount_pending: number;
            payment_status: string;
            currency: string;
            order_total: number;
            credit_notes_total: number;
            customer_credit: number;
        };
    }>;
    deletePayment(id: string, paymentId: string, req: any): Promise<{
        success: true;
        id: string;
        summary: {
            amount_paid: number;
            amount_pending: number;
            payment_status: string;
            currency: string;
            order_total: number;
            credit_notes_total: number;
            customer_credit: number;
        };
    }>;
    getPaymentDocuments(id: string, paymentId: string, req: any): Promise<{
        id: string;
        payment_id: string;
        file_name: string;
        mime_type: string;
        file_size: number;
        notes: string | null;
        uploaded_by: string | null;
        created_at: Date;
        url: string | null;
    }[]>;
    uploadPaymentDocument(id: string, paymentId: string, file: any, notes: string | undefined, req: any): Promise<{
        id: string;
        payment_id: string;
        file_name: string;
        mime_type: string;
        file_size: number;
        notes: string | null;
        uploaded_by: string | null;
        created_at: Date;
        url: string | null;
    }>;
    deletePaymentDocument(id: string, paymentId: string, documentId: string, req: any): Promise<{
        success: true;
        id: string;
    }>;
    attachManualInvoiceFiles(id: string, invoiceId: string, files: {
        xml?: {
            buffer: Buffer;
            originalname?: string;
        }[];
        pdf?: {
            buffer: Buffer;
            originalname?: string;
        }[];
    }, body: {
        owner_confirmed?: string;
    }, req: any): Promise<import("../../../entities/electronic-invoicing").ElectronicInvoice>;
    unlinkManualInvoice(id: string, invoiceId: string, req: any): Promise<void>;
    registerExistingInvoice(id: string, files: {
        xml?: {
            buffer: Buffer;
            originalname?: string;
        }[];
        pdf?: {
            buffer: Buffer;
            originalname?: string;
        }[];
    }, body: {
        uuid?: string;
        owner_confirmed?: string;
    }, req: any): Promise<import("../../../entities/electronic-invoicing").ElectronicInvoice>;
    getInvoices(id: string, req: any): Promise<import("../../../entities/electronic-invoicing").ElectronicInvoice[]>;
    getPaymentComplement(id: string, req: any): Promise<import("../services/sales-order-invoicing.service").PaymentComplementStatus>;
    stampPaymentComplement(id: string, dto: StampPaymentComplementDto, req: any): Promise<import("../../../entities/electronic-invoicing").ElectronicInvoice>;
    stampInvoice(id: string, dto: StampSalesOrderInvoiceDto, req: any): Promise<import("../../../entities/electronic-invoicing").ElectronicInvoice>;
    stampAdvance(id: string, dto: StampAdvanceInvoiceDto, req: any): Promise<import("../../../entities/electronic-invoicing").ElectronicInvoice>;
    applyAdvance(id: string, dto: ApplyAdvanceInvoiceDto, req: any): Promise<{
        merchandise: import("../../../entities/electronic-invoicing").ElectronicInvoice;
        application: import("../../../entities/electronic-invoicing").ElectronicInvoice | null;
    }>;
    cancelInvoice(id: string, invoiceId: string, dto: CancelElectronicInvoiceDto, req: any): Promise<import("../../../entities/electronic-invoicing").ElectronicInvoice>;
    syncInvoiceSat(id: string, invoiceId: string, req: any): Promise<import("../../../entities/electronic-invoicing").ElectronicInvoice>;
    getInvoicePdf(id: string, invoiceId: string, regenerate: string | undefined, preview: string | undefined, req: any): Promise<import("../../electronic-invoicing/services/electronic-invoice-pdf.service").ElectronicInvoicePdfUploadResult>;
    getInvoiceXml(id: string, invoiceId: string, req: any, res: any): Promise<void>;
    getInvoiceEmailCompose(id: string, invoiceId: string, req: any): Promise<{
        to_email: string;
        additional_email: string | null;
        customer_name: string;
        customer_company: string;
        subject: string;
        preview_html: string;
        body_html: string;
        values: Record<string, string>;
        variables: readonly [{
            readonly key: "customer_name";
            readonly label: "Nombre del cliente";
        }, {
            readonly key: "customer_company";
            readonly label: "Empresa del cliente";
        }, {
            readonly key: "issuer_name";
            readonly label: "Razón social emisora";
        }, {
            readonly key: "order_folio";
            readonly label: "Folio de la orden";
        }, {
            readonly key: "invoice_folio";
            readonly label: "Serie y folio de la factura";
        }, {
            readonly key: "uuid";
            readonly label: "UUID / folio fiscal";
        }, {
            readonly key: "total";
            readonly label: "Total";
        }, {
            readonly key: "subtotal";
            readonly label: "Subtotal";
        }, {
            readonly key: "stamped_at";
            readonly label: "Fecha de timbrado";
        }, {
            readonly key: "extra_message";
            readonly label: "Nota personalizada del envío";
        }];
        attachments: {
            kind: "pdf" | "xml";
            fileName: string;
        }[];
        can_send: boolean;
        block_reason: string | null;
    }>;
    sendInvoiceEmail(id: string, invoiceId: string, dto: SendSalesOrderInvoiceEmailDto, req: any): Promise<{
        id: string;
        invoice_id: string;
        to_email: string;
        cc: string[];
        subject: string;
        message: string | null;
        sent_at: Date;
        sent_by: {
            id: string;
            first_name: string;
            last_name: string;
            display_name: string | null;
        } | null;
    }>;
    getInvoiceWhatsappCompose(id: string, invoiceId: string, req: any): Promise<{
        phone: string;
        customer_name: string;
        customer_company: string;
        invoice_folio: string;
        attachments: {
            kind: "pdf" | "xml";
            fileName: string;
        }[];
        can_send: boolean;
        block_reason: string | null;
    }>;
    sendInvoiceWhatsapp(id: string, invoiceId: string, dto: SendSalesOrderInvoiceWhatsappDto, req: any): Promise<{
        sent_to: string;
        image_sent: boolean;
        pdf_sent: boolean;
        xml_sent: boolean;
    }>;
    listInvoiceEmails(id: string, req: any): Promise<{
        id: string;
        invoice_id: string;
        to_email: string;
        cc: string[];
        subject: string;
        message: string | null;
        sent_at: Date;
        sent_by: {
            id: string;
            first_name: string;
            last_name: string;
            display_name: string | null;
        } | null;
    }[]>;
    findAll(filters: QuerySalesOrderDto, req: any): Promise<{
        data: ({
            document_folios?: string[] | undefined;
            downloads: import("../utils/sales-order-downloads.util").OrderDownloads | {
                invoice: import("../utils/sales-order-downloads.util").OrderDownloads["invoice"];
                ticket: {
                    id: string;
                    file_name: string;
                } | null;
                order_document: {
                    id: string;
                    file_name: string;
                    kind: "original" | "delivery";
                    url: string | null;
                } | null;
            };
            customer_display_name: string | null;
            customer_summary: {
                id: number;
                name: string;
                lastname: string;
                company_name: string;
                fiscal_razon_social: string;
                display_name: string | null;
                is_walk_in: boolean;
            } | null;
            payment_method: import("../../../entities/pos/pos-sale-payment-method.enum").PosSalePaymentMethod | null;
            payment_method_label: string | null;
            payment_breakdown_label: string | null;
            payment_display: import("../utils/sales-order-payment-display.util").SalesOrderPaymentDisplay;
            collection_channel: "mixed" | "manual" | "pos_cobranza" | null;
            collection_channel_label: string | null;
            razon_social: string;
            sucursal: string | null;
            fiscal_configuration: {
                id: string;
                razon_social: string;
                rfc: string;
            } | null;
            billing_branch_id: string | null;
            billing_branch: {
                id: string;
                code: string;
                address: string;
                city: string;
                state: string;
                country: string;
                postal_code: string;
            } | null;
            id: string;
            tenant: import("../../rbac").RBACTenant;
            tenant_id: string;
            folio: string;
            public_invoice_code: string | null;
            fiscal_configuration_id: string;
            warehouse_id: string | null;
            customer: import("../../../entities/customers/customer.entity").Customer;
            customer_id: number;
            expected_delivery_date: Date;
            expected_delivery_time: string | null;
            sales_order_type: string;
            fiscal_razon_social: string;
            payment_status: string;
            is_credit: boolean;
            invoice_requested: boolean;
            delivery_document: "invoice" | "remission" | null;
            delivery_payment: "cash" | "transfer" | "credit" | null;
            general_status: string;
            notes: string | null;
            walk_in_name: string | null;
            walk_in_phone: string | null;
            walk_in_rfc: string | null;
            is_special_order: boolean;
            special_order_parent_id: string | null;
            backorder_of_id: string | null;
            backorder_reason: string | null;
            delivery_date_pending: boolean;
            special_order_purchased_at: Date | null;
            special_order_purchased_by: string | null;
            converted_from_quotation_id: string | null;
            advance_invoice_id: string | null;
            sale_scope: import("../../../entities/sales-orders").SalesOrderSaleScope;
            requires_selection_assembly: boolean;
            for_shipping: boolean;
            corroborator: import("../../../entities/users/user.entity").User | null;
            corroborated_by: string | null;
            corroborated_at: Date | null;
            subtotal: number;
            iva_total: number;
            ieps_total: number;
            discount_total: number;
            global_discount: import("../../../entities/global-discounts/global-discount.entity").GlobalDiscount | null;
            global_discount_id: string | null;
            global_discount_amount: number;
            total: number;
            currency: string;
            exchange_rate: number | null;
            creator: import("../../../entities/users/user.entity").User;
            created_by: string;
            terminal_user: import("../../../entities/users/user.entity").User;
            terminal_user_id: string | null;
            seller_user: import("../../../entities/users/user.entity").User;
            seller_user_id: string | null;
            assigned_seller_user: import("../../../entities/users/user.entity").User | null;
            assigned_seller_user_id: string | null;
            pos_daily_shift: import("../../../entities/pos/pos-daily-shift.entity").PosDailyShift;
            pos_daily_shift_id: string | null;
            pos_stage: import("../../../entities/sales-orders").SalesOrderPosStage | null;
            pos_caja_opened_at: Date | null;
            pos_caja_opened_by: string | null;
            collected_by_user: import("../../../entities/users/user.entity").User;
            collected_by_user_id: string | null;
            created_at: Date;
            updated_by: string;
            updated_at: Date;
            created_with_ai: boolean;
            line_items: import("../../../entities/sales-orders").SalesOrderDetail[];
        } | {
            document_folios?: string[] | undefined;
            invoice: import("../utils/sales-order-downloads.util").OrderInvoiceShortcut | null;
            customer_display_name: string | null;
            customer_summary: {
                id: number;
                name: string;
                lastname: string;
                company_name: string;
                fiscal_razon_social: string;
                display_name: string | null;
                is_walk_in: boolean;
            } | null;
            payment_method: import("../../../entities/pos/pos-sale-payment-method.enum").PosSalePaymentMethod | null;
            payment_method_label: string | null;
            payment_breakdown_label: string | null;
            payment_display: import("../utils/sales-order-payment-display.util").SalesOrderPaymentDisplay;
            collection_channel: "mixed" | "manual" | "pos_cobranza" | null;
            collection_channel_label: string | null;
            razon_social: string;
            sucursal: string | null;
            fiscal_configuration: {
                id: string;
                razon_social: string;
                rfc: string;
            } | null;
            billing_branch_id: string | null;
            billing_branch: {
                id: string;
                code: string;
                address: string;
                city: string;
                state: string;
                country: string;
                postal_code: string;
            } | null;
            id: string;
            tenant: import("../../rbac").RBACTenant;
            tenant_id: string;
            folio: string;
            public_invoice_code: string | null;
            fiscal_configuration_id: string;
            warehouse_id: string | null;
            customer: import("../../../entities/customers/customer.entity").Customer;
            customer_id: number;
            expected_delivery_date: Date;
            expected_delivery_time: string | null;
            sales_order_type: string;
            fiscal_razon_social: string;
            payment_status: string;
            is_credit: boolean;
            invoice_requested: boolean;
            delivery_document: "invoice" | "remission" | null;
            delivery_payment: "cash" | "transfer" | "credit" | null;
            general_status: string;
            notes: string | null;
            walk_in_name: string | null;
            walk_in_phone: string | null;
            walk_in_rfc: string | null;
            is_special_order: boolean;
            special_order_parent_id: string | null;
            backorder_of_id: string | null;
            backorder_reason: string | null;
            delivery_date_pending: boolean;
            special_order_purchased_at: Date | null;
            special_order_purchased_by: string | null;
            converted_from_quotation_id: string | null;
            advance_invoice_id: string | null;
            sale_scope: import("../../../entities/sales-orders").SalesOrderSaleScope;
            requires_selection_assembly: boolean;
            for_shipping: boolean;
            corroborator: import("../../../entities/users/user.entity").User | null;
            corroborated_by: string | null;
            corroborated_at: Date | null;
            subtotal: number;
            iva_total: number;
            ieps_total: number;
            discount_total: number;
            global_discount: import("../../../entities/global-discounts/global-discount.entity").GlobalDiscount | null;
            global_discount_id: string | null;
            global_discount_amount: number;
            total: number;
            currency: string;
            exchange_rate: number | null;
            creator: import("../../../entities/users/user.entity").User;
            created_by: string;
            terminal_user: import("../../../entities/users/user.entity").User;
            terminal_user_id: string | null;
            seller_user: import("../../../entities/users/user.entity").User;
            seller_user_id: string | null;
            assigned_seller_user: import("../../../entities/users/user.entity").User | null;
            assigned_seller_user_id: string | null;
            pos_daily_shift: import("../../../entities/pos/pos-daily-shift.entity").PosDailyShift;
            pos_daily_shift_id: string | null;
            pos_stage: import("../../../entities/sales-orders").SalesOrderPosStage | null;
            pos_caja_opened_at: Date | null;
            pos_caja_opened_by: string | null;
            collected_by_user: import("../../../entities/users/user.entity").User;
            collected_by_user_id: string | null;
            created_at: Date;
            updated_by: string;
            updated_at: Date;
            created_with_ai: boolean;
            line_items: import("../../../entities/sales-orders").SalesOrderDetail[];
        })[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
        hasNext: boolean;
        hasPrev: boolean;
        stats?: import("../utils/sales-order-list-stats.util").SalesOrderListStats | undefined;
    }>;
    exportHeadersExcel(filters: QuerySalesOrderHeaderExportDto, req: any, res: any): Promise<void>;
    exportDetailsExcel(filters: QuerySalesOrderDetailExportDto, req: any, res: any): Promise<void>;
    getProductsSummary(query: QuerySalesOrderProductsSummaryDto, req: any): Promise<import("../../inventory/dto/pos-session-inventory-summary-response.dto").PosSessionInventorySummaryResponseDto>;
    getInvoiceEmailTemplate(req: any): Promise<{
        id: string;
        subject: string;
        body_html: string;
        variables: readonly [{
            readonly key: "customer_name";
            readonly label: "Nombre del cliente";
        }, {
            readonly key: "customer_company";
            readonly label: "Empresa del cliente";
        }, {
            readonly key: "issuer_name";
            readonly label: "Razón social emisora";
        }, {
            readonly key: "order_folio";
            readonly label: "Folio de la orden";
        }, {
            readonly key: "invoice_folio";
            readonly label: "Serie y folio de la factura";
        }, {
            readonly key: "uuid";
            readonly label: "UUID / folio fiscal";
        }, {
            readonly key: "total";
            readonly label: "Total";
        }, {
            readonly key: "subtotal";
            readonly label: "Subtotal";
        }, {
            readonly key: "stamped_at";
            readonly label: "Fecha de timbrado";
        }, {
            readonly key: "extra_message";
            readonly label: "Nota personalizada del envío";
        }];
        sample_values: Record<string, string>;
        sample_html: string;
        sample_subject: string;
        updated_at: Date;
        updated_by: {
            id: string;
            display_name: string | null;
        } | null;
    }>;
    updateInvoiceEmailTemplate(dto: UpdateInvoiceEmailTemplateDto, req: any): Promise<{
        id: string;
        subject: string;
        body_html: string;
        variables: readonly [{
            readonly key: "customer_name";
            readonly label: "Nombre del cliente";
        }, {
            readonly key: "customer_company";
            readonly label: "Empresa del cliente";
        }, {
            readonly key: "issuer_name";
            readonly label: "Razón social emisora";
        }, {
            readonly key: "order_folio";
            readonly label: "Folio de la orden";
        }, {
            readonly key: "invoice_folio";
            readonly label: "Serie y folio de la factura";
        }, {
            readonly key: "uuid";
            readonly label: "UUID / folio fiscal";
        }, {
            readonly key: "total";
            readonly label: "Total";
        }, {
            readonly key: "subtotal";
            readonly label: "Subtotal";
        }, {
            readonly key: "stamped_at";
            readonly label: "Fecha de timbrado";
        }, {
            readonly key: "extra_message";
            readonly label: "Nota personalizada del envío";
        }];
        sample_values: Record<string, string>;
        sample_html: string;
        sample_subject: string;
        updated_at: Date;
        updated_by: {
            id: string;
            display_name: string | null;
        } | null;
    }>;
    getWarehouseProductsSummary(warehouseId: string, req: any): Promise<import("../../inventory/dto/inventory-summary-response.dto").InventorySummaryResponseDto>;
    regenerateDocumentoOriginal(id: string, dto: RegenerateDocumentDto, req: any): Promise<{
        success: boolean;
        message: string;
        document_language: import("../../../common/enums/document-language.enum").DocumentLanguage;
        keep_previous: boolean;
    }>;
    getTicketRecibo(id: string, req: any): Promise<{
        success: boolean;
        message: string;
        regenerated: boolean;
        receipt: import("../services/sales-order-pos-receipt.service").PosReceiptResult;
    }>;
    reprintTicketRecibo(id: string, req: any): Promise<{
        success: boolean;
        message: string;
        regenerated: boolean;
        receipt: import("../services/sales-order-pos-receipt.service").PosReceiptResult;
    }>;
    regenerateTicketRecibo(id: string, req: any): Promise<{
        success: boolean;
        message: string;
        regenerated: boolean;
        receipt: import("../services/sales-order-pos-receipt.service").PosReceiptResult;
        documents: any[];
    }>;
    downloadTicketReciboPdf(id: string, req: any, res: any): Promise<void>;
    downloadTicketReciboRaw(id: string, req: any, res: any): Promise<void>;
    waitingBackorders(req: any): Promise<{
        count: number;
        pending_date_count: number;
        items: {
            delivery_date_pending: boolean;
        }[];
    }>;
    findOne(id: string, req: any, filters?: QuerySalesOrderDto): Promise<{
        from: string;
        to: string;
        total: number;
        orders_count: number;
        months: import("../../customers/utils/customer-purchase-trend.util").PurchaseTrendMonthPoint[];
        currency: string;
    } | {
        data: {
            header: {
                public_invoice_code: string | null;
                self_invoice_url: string | null;
                customer_display_name: string | null;
                customer_summary: {
                    id: number;
                    name: string;
                    lastname: string;
                    company_name: string;
                    fiscal_razon_social: string;
                    display_name: string | null;
                    is_walk_in: boolean;
                } | null;
                seller_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                assigned_seller_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                terminal_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                collected_by_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                corroborated_by_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                pos_collection: {
                    id: string;
                    sales_order_id: string;
                    pos_daily_shift_id: string;
                    customer_id: number;
                    customer: {
                        id: number;
                        name: string;
                        lastname: string;
                        company_name: string;
                        fiscal_razon_social: string;
                        display_name: string | null;
                        is_walk_in: boolean;
                    } | null;
                    payment_method: import("../../../entities/pos/pos-sale-payment-method.enum").PosSalePaymentMethod;
                    order_total_mxn: number;
                    amount_cash_mxn: number;
                    amount_cash_usd: number;
                    usd_exchange_rate: number | null;
                    amount_transfer_mxn: number;
                    transfer_reference: string | null;
                    transfer_payments: import("../../pos-shifts/utils/pos-transfer-payments.util").PosTransferPayment[];
                    transfer_payer_name: string | null;
                    transfer_payer_business_name: string | null;
                    amount_card_mxn: number;
                    amount_credit_mxn: number;
                    amount_check_mxn: number;
                    amount_check_usd: number;
                    check_reference: string | null;
                    check_payer_name: string | null;
                    check_payer_phone: string | null;
                    card_reference: string | null;
                    card_kind: "credit" | "debit" | null;
                    card_payer_name: string | null;
                    card_payer_phone: string | null;
                    card_payments: import("../../pos-shifts/utils/pos-card-payments.util").PosCardPayment[];
                    received_cash_mxn: number;
                    received_cash_usd: number;
                    change_cash_mxn: number;
                    change_cash_usd: number;
                    collected_by_user_id: string;
                    collected_by_user: {
                        id: string;
                        first_name: string;
                        last_name: string;
                        pos_user_code: number | null;
                        pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                    } | null;
                    notes: string | null;
                    collected_at: Date;
                    created_at: Date;
                } | null;
                payment_method: import("../../../entities/pos/pos-sale-payment-method.enum").PosSalePaymentMethod | null;
                payment_method_label: string | null;
                payment_breakdown_label: string | null;
                payment_display: import("../utils/sales-order-payment-display.util").SalesOrderPaymentDisplay;
                collection_channel: "mixed" | "manual" | "pos_cobranza" | null;
                collection_channel_label: string | null;
                payments: {
                    id: string;
                    sales_order_id: string;
                    payment_date: Date;
                    amount: number;
                    currency: string;
                    received_currency: "MXN" | "USD" | null;
                    received_amount: number | null;
                    exchange_rate: number | null;
                    payment_method: import("../../../entities/pos/pos-sale-payment-method.enum").PosSalePaymentMethod;
                    reference_number: string | null;
                    notes: string | null;
                    source: string;
                    source_label: string | null;
                    created_by: string;
                    created_by_name: string | null;
                    created_at: Date;
                    documents: {
                        id: string;
                        payment_id: string;
                        file_name: string;
                        mime_type: string;
                        file_size: number;
                        notes: string | null;
                        uploaded_by: string | null;
                        created_at: Date;
                        url: string | null;
                    }[];
                }[];
                payments_summary: {
                    amount_paid: number;
                    amount_pending: number;
                    payment_status: string;
                    currency: string;
                    order_total: number;
                    credit_notes_total: number;
                    customer_credit: number;
                };
                applied_line_discounts: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedLineDiscountDto[];
                applied_global_discount: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedGlobalDiscountDto | null;
                applied_discounts: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedLineDiscountDto[];
                discount_summary: {
                    line_discount_total: number;
                    global_discount_amount: number;
                    discount_total: number;
                    line_items: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedLineDiscountDto[];
                    global_discount: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedGlobalDiscountDto | null;
                };
                can_cancel: boolean;
                cancel_blocked_reason: string | null;
                can_send_to_collection: boolean;
                can_withdraw_from_collection: boolean;
                collection_send_blocked_reason: string | null;
                collection_withdraw_blocked_reason: string | null;
                advance_invoicing_enabled: boolean;
                advances_pos_only: boolean;
                can_stamp_advance: boolean;
                can_apply_advance: boolean;
                advance_invoice: import("../../electronic-invoicing/services/advance-cfdi.service").AdvanceInvoiceSummary | null;
                can_edit_lines: boolean;
                full_edit: boolean;
                control_desk: {
                    id: string;
                    sales_order_id: string;
                    folio: string;
                    customer_name: string | null;
                    customer_display_name: string | null;
                    expected_delivery_date: Date;
                    status: "cancelled" | "released" | "picking" | "waiting_assembly" | "assembling" | "assembled";
                    has_shortage: boolean;
                    assembly_started_at: Date | null;
                    stored_at: Date | null;
                    planned_shipment_id: string | null;
                    created_at: Date;
                    updated_at: Date;
                    sales_order: {
                        id: string;
                        folio: string;
                        general_status: string;
                        expected_delivery_date: Date;
                        notes: string | null;
                        total: number;
                        created_at: Date;
                        customer_display_name: string | null;
                        customer: {
                            id: number;
                            name: string;
                            lastname: string;
                            display_name: string | null;
                            phone: string;
                            company_name: string;
                        } | null;
                    } | null;
                    billing_branch: {
                        id: string;
                        code: string;
                        display_name: string;
                    } | null;
                    position: {
                        id: string;
                        code: string;
                        name: string | null;
                        row: number;
                        col: number;
                        kind: "assembly" | "storage";
                    } | null;
                    progress: {
                        warehouses_done: number;
                        warehouses_total: number;
                    };
                    tasks: {
                        id: string;
                        status: "pending" | "short" | "cancelled" | "in_progress" | "picked";
                        warehouse: {
                            id: string;
                            name: string;
                            code: string;
                            storage_kind: string | null;
                        } | null;
                        started_at: Date | null;
                        completed_at: Date | null;
                        return_note: string | null;
                        returned_at: Date | null;
                        return_count: number;
                        started_by_user: {
                            id: string;
                            first_name: string;
                            last_name: string;
                            pos_user_code: number | null;
                            pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                        } | null;
                        completed_by_user: {
                            id: string;
                            first_name: string;
                            last_name: string;
                            pos_user_code: number | null;
                            pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                        } | null;
                        lines_count: number;
                        quantity_requested_total: number;
                        lines: {
                            id: string;
                            sales_order_detail_id: string;
                            product_id: string;
                            product_name: string;
                            product_sku: string;
                            quantity: number;
                            quantity_picked: number;
                            uom_name: string;
                            weighed: boolean;
                            open_quantity: boolean;
                            uom_factor: number;
                            verify_issue: string | null;
                            verify_qty: number | null;
                            quantity_base_requested: number;
                            quantity_base_picked: number;
                            quantity_base_missing: number;
                            status: "pending" | "short" | "cancelled" | "picked";
                        }[];
                    }[];
                    pick_tasks: {
                        id: string;
                        status: "pending" | "short" | "cancelled" | "in_progress" | "picked";
                        warehouse: {
                            id: string;
                            name: string;
                            code: string;
                            storage_kind: string | null;
                        } | null;
                        started_at: Date | null;
                        completed_at: Date | null;
                        return_note: string | null;
                        returned_at: Date | null;
                        return_count: number;
                        started_by_user: {
                            id: string;
                            first_name: string;
                            last_name: string;
                            pos_user_code: number | null;
                            pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                        } | null;
                        completed_by_user: {
                            id: string;
                            first_name: string;
                            last_name: string;
                            pos_user_code: number | null;
                            pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                        } | null;
                        lines_count: number;
                        quantity_requested_total: number;
                        lines: {
                            id: string;
                            sales_order_detail_id: string;
                            product_id: string;
                            product_name: string;
                            product_sku: string;
                            quantity: number;
                            quantity_picked: number;
                            uom_name: string;
                            weighed: boolean;
                            open_quantity: boolean;
                            uom_factor: number;
                            verify_issue: string | null;
                            verify_qty: number | null;
                            quantity_base_requested: number;
                            quantity_base_picked: number;
                            quantity_base_missing: number;
                            status: "pending" | "short" | "cancelled" | "picked";
                        }[];
                    }[];
                    missing: {
                        warehouse_id: string | null;
                        warehouse_name: string | null;
                        product_name: string;
                        product_sku: string;
                        quantity_base_missing: number;
                    }[];
                } | null;
                razon_social: string;
                sucursal: string | null;
                fiscal_configuration: {
                    id: string;
                    razon_social: string;
                    rfc: string;
                } | null;
                billing_branch_id: string | null;
                billing_branch: {
                    id: string;
                    code: string;
                    address: string;
                    city: string;
                    state: string;
                    country: string;
                    postal_code: string;
                } | null;
                id: string;
                tenant: import("../../rbac").RBACTenant;
                tenant_id: string;
                folio: string;
                fiscal_configuration_id: string;
                warehouse_id: string | null;
                customer: import("../../../entities/customers/customer.entity").Customer;
                customer_id: number;
                expected_delivery_date: Date;
                expected_delivery_time: string | null;
                sales_order_type: string;
                fiscal_razon_social: string;
                payment_status: string;
                is_credit: boolean;
                invoice_requested: boolean;
                delivery_document: "invoice" | "remission" | null;
                delivery_payment: "cash" | "transfer" | "credit" | null;
                general_status: string;
                notes: string | null;
                walk_in_name: string | null;
                walk_in_phone: string | null;
                walk_in_rfc: string | null;
                is_special_order: boolean;
                special_order_parent_id: string | null;
                backorder_of_id: string | null;
                backorder_reason: string | null;
                delivery_date_pending: boolean;
                special_order_purchased_at: Date | null;
                special_order_purchased_by: string | null;
                converted_from_quotation_id: string | null;
                advance_invoice_id: string | null;
                sale_scope: import("../../../entities/sales-orders").SalesOrderSaleScope;
                requires_selection_assembly: boolean;
                for_shipping: boolean;
                corroborator: import("../../../entities/users/user.entity").User | null;
                corroborated_by: string | null;
                corroborated_at: Date | null;
                subtotal: number;
                iva_total: number;
                ieps_total: number;
                discount_total: number;
                global_discount: import("../../../entities/global-discounts/global-discount.entity").GlobalDiscount | null;
                global_discount_id: string | null;
                global_discount_amount: number;
                total: number;
                currency: string;
                exchange_rate: number | null;
                creator: import("../../../entities/users/user.entity").User;
                created_by: string;
                terminal_user_id: string | null;
                seller_user_id: string | null;
                assigned_seller_user_id: string | null;
                pos_daily_shift: import("../../../entities/pos/pos-daily-shift.entity").PosDailyShift;
                pos_daily_shift_id: string | null;
                pos_stage: import("../../../entities/sales-orders").SalesOrderPosStage | null;
                pos_caja_opened_at: Date | null;
                pos_caja_opened_by: string | null;
                collected_by_user_id: string | null;
                created_at: Date;
                updated_by: string;
                updated_at: Date;
                created_with_ai: boolean;
                line_items: import("../../../entities/sales-orders").SalesOrderDetail[];
            };
            line_items: any[];
            documents: any[];
            pos_collection: {
                id: string;
                sales_order_id: string;
                pos_daily_shift_id: string;
                customer_id: number;
                customer: {
                    id: number;
                    name: string;
                    lastname: string;
                    company_name: string;
                    fiscal_razon_social: string;
                    display_name: string | null;
                    is_walk_in: boolean;
                } | null;
                payment_method: import("../../../entities/pos/pos-sale-payment-method.enum").PosSalePaymentMethod;
                order_total_mxn: number;
                amount_cash_mxn: number;
                amount_cash_usd: number;
                usd_exchange_rate: number | null;
                amount_transfer_mxn: number;
                transfer_reference: string | null;
                transfer_payments: import("../../pos-shifts/utils/pos-transfer-payments.util").PosTransferPayment[];
                transfer_payer_name: string | null;
                transfer_payer_business_name: string | null;
                amount_card_mxn: number;
                amount_credit_mxn: number;
                amount_check_mxn: number;
                amount_check_usd: number;
                check_reference: string | null;
                check_payer_name: string | null;
                check_payer_phone: string | null;
                card_reference: string | null;
                card_kind: "credit" | "debit" | null;
                card_payer_name: string | null;
                card_payer_phone: string | null;
                card_payments: import("../../pos-shifts/utils/pos-card-payments.util").PosCardPayment[];
                received_cash_mxn: number;
                received_cash_usd: number;
                change_cash_mxn: number;
                change_cash_usd: number;
                collected_by_user_id: string;
                collected_by_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                notes: string | null;
                collected_at: Date;
                created_at: Date;
            } | null;
            payment_display: import("../utils/sales-order-payment-display.util").SalesOrderPaymentDisplay;
            payments: {
                id: string;
                sales_order_id: string;
                payment_date: Date;
                amount: number;
                currency: string;
                received_currency: "MXN" | "USD" | null;
                received_amount: number | null;
                exchange_rate: number | null;
                payment_method: import("../../../entities/pos/pos-sale-payment-method.enum").PosSalePaymentMethod;
                reference_number: string | null;
                notes: string | null;
                source: string;
                source_label: string | null;
                created_by: string;
                created_by_name: string | null;
                created_at: Date;
                documents: {
                    id: string;
                    payment_id: string;
                    file_name: string;
                    mime_type: string;
                    file_size: number;
                    notes: string | null;
                    uploaded_by: string | null;
                    created_at: Date;
                    url: string | null;
                }[];
            }[];
            payments_summary: {
                amount_paid: number;
                amount_pending: number;
                payment_status: string;
                currency: string;
                order_total: number;
                credit_notes_total: number;
                customer_credit: number;
            };
            discount_summary: {
                line_discount_total: number;
                global_discount_amount: number;
                discount_total: number;
                line_items: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedLineDiscountDto[];
                global_discount: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedGlobalDiscountDto | null;
            };
            applied_line_discounts: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedLineDiscountDto[];
            applied_global_discount: import("../mappers/sales-order-discount.mapper").SalesOrderAppliedGlobalDiscountDto | null;
            shipping: {
                has_shipping: boolean;
                shipping_id: null;
                status: null;
                driver_name: null;
                truck_name: null;
                stop_sequence: null;
                route_summary: null;
                delivery?: undefined;
            } | {
                has_shipping: boolean;
                shipping_id: string;
                status: "Cancelado" | "En Ruta" | "Creado" | "Completado";
                delivery: {
                    reported_status: "delivered" | "partial" | "not_delivered" | null;
                    reason: "missing" | "other" | "customer_rejected_good" | "damaged" | "customer_absent" | null;
                    notes: string | null;
                    reported_at: Date | null;
                    approved_status: "delivered" | "partial" | "not_delivered" | null;
                    approved_at: Date | null;
                    lines: {
                        sales_order_detail_id: string;
                        ordered_quantity: number;
                        delivered_quantity: number | null;
                        returned_good_quantity: number | null;
                        returned_damaged_quantity: number | null;
                    }[];
                };
                driver_name: string | null;
                truck_name: string | null;
                stop_sequence: number;
                route_summary: {
                    distance_km: number | null;
                    stops_count: number;
                };
            };
            redeliveries: {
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
            } | null;
            backorder_links: {
                parent: {
                    id: string;
                    folio: string;
                    general_status: string;
                } | null;
                children: {
                    id: string;
                    folio: string;
                    general_status: string;
                }[];
            };
        };
    }>;
    setDeliveryDate(id: string, body: {
        expected_delivery_date?: string;
        expected_delivery_time?: string | null;
    }, req: any): Promise<{
        id: string;
        folio: string;
        expected_delivery_date: string;
        delivery_date_pending: boolean;
    }>;
    cancelRedelivery(id: string, req: any): Promise<{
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
    applyDeliveryDrops(id: string, req: any): Promise<{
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
    holdStock(id: string, req: any): Promise<{
        id: string;
        folio: string;
        general_status: string;
        fully_held: boolean;
        lines: {
            product_id: string;
            added: number;
            needed: number;
            held: number;
            base_uom_id: string | null;
        }[];
    }>;
    fulfill(id: string, dto: FulfillSalesOrderDto, req: any): Promise<import("../../../entities/sales-orders").SalesOrder>;
    cancelPost(id: string, req: any): Promise<import("../../../entities/sales-orders").SalesOrder>;
    setControlDesk(id: string, body: {
        enabled?: boolean;
    }, req: any): Promise<import("../../../entities/sales-orders").SalesOrder>;
    sendToCollection(id: string, req: any): Promise<import("../../../entities/sales-orders").SalesOrder>;
    withdrawFromCollection(id: string, req: any): Promise<import("../../../entities/sales-orders").SalesOrder>;
    cancel(id: string, req: any): Promise<import("../../../entities/sales-orders").SalesOrder>;
    private cancelAndOfferStock;
    private assertCanViewSalesStats;
}
