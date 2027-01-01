import { AiSettingsService } from './services/ai-settings.service';
import { AiClientService } from './services/ai-client.service';
import { DriverLicenseReaderService } from './services/driver-license-reader.service';
import { BankCoverReaderService } from './services/bank-cover-reader.service';
import { UpdateAiSettingsDto } from './dto/update-ai-settings.dto';
import { SalesOrderAssistantLearnDto, SalesOrderAssistantTurnDto, SalesOrderAssistantUnitsDto } from './dto/sales-order-assistant.dto';
import { SalesOrderAssistantService } from './services/sales-order-assistant.service';
import { PurchaseOrderAssistantService } from './services/purchase-order-assistant.service';
import { PurchaseOrderAssistantLearnDto, PurchaseOrderAssistantReviewDto, PurchaseOrderAssistantTurnDto } from './dto/purchase-order-assistant.dto';
import { CentralAssistantService } from './services/central-assistant.service';
import { AssistantWhatsappSendDto, CentralAssistantTurnDto } from './dto/central-assistant.dto';
export declare class AiController {
    private readonly settings;
    private readonly client;
    private readonly driverLicense;
    private readonly bankCover;
    private readonly orderAssistant;
    private readonly centralAssistant;
    private readonly purchaseAssistant;
    constructor(settings: AiSettingsService, client: AiClientService, driverLicense: DriverLicenseReaderService, bankCover: BankCoverReaderService, orderAssistant: SalesOrderAssistantService, centralAssistant: CentralAssistantService, purchaseAssistant: PurchaseOrderAssistantService);
    assistantWhatsapp(dto: AssistantWhatsappSendDto, file: Express.Multer.File | undefined, req: any): Promise<{
        status: string;
        phone: string;
        phone_saved: boolean;
    }>;
    assistantTurn(dto: CentralAssistantTurnDto, files: Express.Multer.File[], req: any): Promise<import("./services/central-assistant.service").CentralAssistantTurnResult>;
    readBankCover(file: Express.Multer.File | undefined, req: any): Promise<import("./utils/bank-cover.util").BankCoverReading>;
    getSettings(req: any): Promise<{
        provider: string | null;
        model: string | null;
        is_enabled: boolean;
        has_key: boolean;
        key_hint: any;
        last_tested_at: Date | null;
        updated_at: Date | null;
        provider_label: string | null;
        providers: import("./ai.constants").AiProviderDefinition[];
        features: readonly [{
            readonly code: "driver_license_read";
            readonly label: "Leer licencia del chofer";
            readonly description: "En Logística › Agregar chofer, llena nombre y número de licencia desde la foto.";
        }, {
            readonly code: "sales_order_assistant";
            readonly label: "Crear orden con IA";
            readonly description: "En Órdenes de venta › Crear orden con IA: chat con voz y capturas; arma los renglones, los busca en el catálogo y pregunta cuando hay dudas.";
        }, {
            readonly code: "purchase_order_assistant";
            readonly label: "Crear orden de compra con IA";
            readonly description: "En Órdenes de compra › Crear orden con IA: lee la factura o cotización del proveedor, busca los productos y separa los gastos.";
        }, {
            readonly code: "price_list_format";
            readonly label: "Formato de listas de precio";
            readonly description: "En Actualización de precio › Envío de listas: describe cómo quiere la lista tu cliente o adjunta un ejemplo y arma el PDF o Excel.";
        }];
    }>;
    updateSettings(dto: UpdateAiSettingsDto, req: any): Promise<{
        provider: string | null;
        model: string | null;
        is_enabled: boolean;
        has_key: boolean;
        key_hint: any;
        last_tested_at: Date | null;
        updated_at: Date | null;
        provider_label: string | null;
        providers: import("./ai.constants").AiProviderDefinition[];
        features: readonly [{
            readonly code: "driver_license_read";
            readonly label: "Leer licencia del chofer";
            readonly description: "En Logística › Agregar chofer, llena nombre y número de licencia desde la foto.";
        }, {
            readonly code: "sales_order_assistant";
            readonly label: "Crear orden con IA";
            readonly description: "En Órdenes de venta › Crear orden con IA: chat con voz y capturas; arma los renglones, los busca en el catálogo y pregunta cuando hay dudas.";
        }, {
            readonly code: "purchase_order_assistant";
            readonly label: "Crear orden de compra con IA";
            readonly description: "En Órdenes de compra › Crear orden con IA: lee la factura o cotización del proveedor, busca los productos y separa los gastos.";
        }, {
            readonly code: "price_list_format";
            readonly label: "Formato de listas de precio";
            readonly description: "En Actualización de precio › Envío de listas: describe cómo quiere la lista tu cliente o adjunta un ejemplo y arma el PDF o Excel.";
        }];
    }>;
    removeSettings(req: any): Promise<{
        provider: string | null;
        model: string | null;
        is_enabled: boolean;
        has_key: boolean;
        key_hint: any;
        last_tested_at: Date | null;
        updated_at: Date | null;
        provider_label: string | null;
        providers: import("./ai.constants").AiProviderDefinition[];
        features: readonly [{
            readonly code: "driver_license_read";
            readonly label: "Leer licencia del chofer";
            readonly description: "En Logística › Agregar chofer, llena nombre y número de licencia desde la foto.";
        }, {
            readonly code: "sales_order_assistant";
            readonly label: "Crear orden con IA";
            readonly description: "En Órdenes de venta › Crear orden con IA: chat con voz y capturas; arma los renglones, los busca en el catálogo y pregunta cuando hay dudas.";
        }, {
            readonly code: "purchase_order_assistant";
            readonly label: "Crear orden de compra con IA";
            readonly description: "En Órdenes de compra › Crear orden con IA: lee la factura o cotización del proveedor, busca los productos y separa los gastos.";
        }, {
            readonly code: "price_list_format";
            readonly label: "Formato de listas de precio";
            readonly description: "En Actualización de precio › Envío de listas: describe cómo quiere la lista tu cliente o adjunta un ejemplo y arma el PDF o Excel.";
        }];
    }>;
    test(req: any): Promise<{
        ok: true;
        model: string;
    }>;
    readDriverLicense(file: Express.Multer.File, req: any): Promise<import("./utils/driver-license.util").DriverLicenseReading>;
    salesOrderTurn(dto: SalesOrderAssistantTurnDto, files: Express.Multer.File[], req: any): Promise<import("./services/sales-order-assistant.service").AssistantTurnResult>;
    salesOrderProducts(search: string, branchId: string, req: any): Promise<import("./services/order-assistant.base").AssistantProduct[]>;
    salesOrderUnits(dto: SalesOrderAssistantUnitsDto, req: any): Promise<import("./services/sales-order-assistant.service").AssistantProductUnit[]>;
    salesOrderLearn(dto: SalesOrderAssistantLearnDto, req: any): Promise<{
        saved: number;
    }>;
    purchaseOrderTurn(dto: PurchaseOrderAssistantTurnDto, files: Express.Multer.File[], req: any): Promise<import("./services/purchase-order-assistant.service").PurchaseTurnResult>;
    purchaseOrderProducts(search: string, branchId: string, req: any): Promise<import("./services/order-assistant.base").AssistantProduct[]>;
    purchaseOrderReview(dto: PurchaseOrderAssistantReviewDto, req: any): Promise<import("./services/purchase-order-assistant.service").PurchaseReview>;
    purchaseOrderLearn(dto: PurchaseOrderAssistantLearnDto, req: any): Promise<{
        saved: number;
    }>;
    private tenantId;
}
