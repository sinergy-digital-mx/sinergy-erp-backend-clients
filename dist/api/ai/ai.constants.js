"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AI_CONFIG_CATEGORY = exports.PURCHASE_ORDER_AI_ACTION = exports.PURCHASE_ORDER_AI_ENTITY = exports.AI_FEATURES = exports.AI_PROVIDERS = void 0;
exports.findAiProvider = findAiProvider;
exports.AI_PROVIDERS = [
    {
        code: 'anthropic',
        label: 'Claude (Anthropic)',
        description: 'Lee fotos y documentos (licencias, identificaciones) y extrae los datos.',
        fields: [
            {
                key: 'api_key',
                label: 'API key',
                placeholder: 'sk-ant-…',
                secret: true,
                help: 'Créala en console.anthropic.com › API keys. Se guarda cifrada.',
            },
        ],
        models: [
            { id: 'claude-opus-5-5', label: 'Claude Opus 5.5 (recomendado)' },
            { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5 (más económico)' },
            { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5 (el más económico)' },
        ],
        default_model: 'claude-opus-5-5',
        key_url: 'https://console.anthropic.com/settings/keys',
    },
];
exports.AI_FEATURES = [
    {
        code: 'driver_license_read',
        label: 'Leer licencia del chofer',
        description: 'En Logística › Agregar chofer, llena nombre y número de licencia desde la foto.',
    },
    {
        code: 'sales_order_assistant',
        label: 'Crear orden con IA',
        description: 'En Órdenes de venta › Crear orden con IA: chat con voz y capturas; arma los renglones, los busca en el catálogo y pregunta cuando hay dudas.',
    },
    {
        code: 'purchase_order_assistant',
        label: 'Crear orden de compra con IA',
        description: 'En Órdenes de compra › Crear orden con IA: lee la factura o cotización del proveedor, busca los productos y separa los gastos.',
    },
    {
        code: 'price_list_format',
        label: 'Formato de listas de precio',
        description: 'En Actualización de precio › Envío de listas: describe cómo quiere la lista tu cliente o adjunta un ejemplo y arma el PDF o Excel.',
    },
];
exports.PURCHASE_ORDER_AI_ENTITY = 'purchase_order_ai';
exports.PURCHASE_ORDER_AI_ACTION = 'Create';
exports.AI_CONFIG_CATEGORY = 'ai';
function findAiProvider(code) {
    return exports.AI_PROVIDERS.find((provider) => provider.code === code);
}
//# sourceMappingURL=ai.constants.js.map