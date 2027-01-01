export type AiProviderCode = 'anthropic';
export interface AiProviderField {
    key: 'api_key';
    label: string;
    placeholder: string;
    secret: boolean;
    help: string;
}
export interface AiProviderModel {
    id: string;
    label: string;
}
export interface AiProviderDefinition {
    code: AiProviderCode;
    label: string;
    description: string;
    fields: AiProviderField[];
    models: AiProviderModel[];
    default_model: string;
    key_url: string;
}
export declare const AI_PROVIDERS: AiProviderDefinition[];
export declare const AI_FEATURES: readonly [{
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
export declare const PURCHASE_ORDER_AI_ENTITY = "purchase_order_ai";
export declare const PURCHASE_ORDER_AI_ACTION = "Create";
export declare const AI_CONFIG_CATEGORY = "ai";
export declare function findAiProvider(code: string | null | undefined): AiProviderDefinition | undefined;
