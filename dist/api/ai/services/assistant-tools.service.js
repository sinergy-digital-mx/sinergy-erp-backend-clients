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
var AssistantToolsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AssistantToolsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const permission_service_1 = require("../../rbac/services/permission.service");
const s3_service_1 = require("../../../common/services/s3.service");
const product_search_correction_util_1 = require("../../products/utils/product-search-correction.util");
const customer_match_util_1 = require("../utils/customer-match.util");
const assistant_metrics_service_1 = require("./assistant-metrics.service");
const RFC_PERSONA_FISICA = /^[A-ZÑ&]{4}\d{6}[A-Z0-9]{3}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
let AssistantToolsService = AssistantToolsService_1 = class AssistantToolsService {
    dataSource;
    permissions;
    s3;
    metrics;
    logger = new common_1.Logger(AssistantToolsService_1.name);
    constructor(dataSource, permissions, s3, metrics) {
        this.dataSource = dataSource;
        this.permissions = permissions;
        this.s3 = s3;
        this.metrics = metrics;
    }
    tools = [
        {
            name: 'sales_summary',
            description: 'Resumen de órdenes de venta en un rango de fechas de creación: cuántas, total por moneda y por estatus. Para "cuántas órdenes tuve hoy/esta semana", "cuánto vendí".',
            permission: { entity: 'sales_orders', action: 'Read' },
            input_schema: {
                type: 'object',
                properties: {
                    date_from: { type: 'string', description: 'AAAA-MM-DD inclusive' },
                    date_to: { type: 'string', description: 'AAAA-MM-DD inclusive' },
                },
                required: ['date_from', 'date_to'],
            },
        },
        {
            name: 'sales_chart',
            description: 'Muestra en el chat una gráfica de órdenes de venta: cuántas (orders) o su importe (total), agrupadas por día, semana, mes, sucursal, estatus, vendedor, cliente o producto. Úsala si piden gráfica, tendencia, comparación o «los que más»: mejores clientes, productos más vendidos, ventas por sucursal o vendedor. Las canceladas solo salen al agrupar por estatus.',
            permission: { entity: 'sales_orders', action: 'Read' },
            input_schema: {
                type: 'object',
                properties: {
                    group_by: { type: 'string', enum: [...assistant_metrics_service_1.CHART_GROUPS] },
                    measure: { type: 'string', enum: ['orders', 'total'], description: 'orders = número de órdenes; total = importe vendido' },
                    date_from: { type: 'string', description: 'AAAA-MM-DD inclusive' },
                    date_to: { type: 'string', description: 'AAAA-MM-DD inclusive' },
                    currency: { type: 'string', description: 'Opcional, solo con total: MXN o USD. Por omisión la más usada.' },
                },
                required: ['group_by', 'measure', 'date_from', 'date_to'],
            },
        },
        {
            name: 'customer_metrics',
            description: 'Métricas de clientes en un periodo: cuántos hay registrados, cuántos compraron, cuántos repitieron, cuántos compraron por primera vez y cuántos compraron en cada sucursal (con gráfica).',
            permission: { entity: 'customers', action: 'Read' },
            input_schema: {
                type: 'object',
                properties: {
                    date_from: { type: 'string', description: 'AAAA-MM-DD inclusive' },
                    date_to: { type: 'string', description: 'AAAA-MM-DD inclusive' },
                },
                required: ['date_from', 'date_to'],
            },
        },
        {
            name: 'inactive_customers',
            description: 'Clientes que ya compraron antes y llevan cierto número de días sin comprar. Los de más órdenes primero, hasta 20.',
            permission: { entity: 'customers', action: 'Read' },
            input_schema: {
                type: 'object',
                properties: { days: { type: 'integer', description: 'Días sin comprar. Por omisión 30.' } },
            },
        },
        {
            name: 'find_sales_orders',
            description: 'Busca órdenes de venta por folio, cliente, estatus, pago, fecha de creación o fecha de entrega. Devuelve hasta 20, las más recientes primero, y en total_found cuántas hay en total.',
            permission: { entity: 'sales_orders', action: 'Read' },
            input_schema: {
                type: 'object',
                properties: {
                    folio: { type: 'string', description: 'Folio completo o parte' },
                    customer: { type: 'string', description: 'Nombre o razón social del cliente' },
                    status: { type: 'string', description: 'Estatus: Creada, Reservada, En Selección, Surtida, En Camino, Entregada, Cancelada…' },
                    payment_status: { type: 'string', enum: ['Pendiente', 'Pagado'] },
                    date_from: { type: 'string', description: 'Creada desde, AAAA-MM-DD' },
                    date_to: { type: 'string', description: 'Creada hasta, AAAA-MM-DD' },
                    delivery_from: { type: 'string', description: 'Entrega desde, AAAA-MM-DD' },
                    delivery_to: { type: 'string', description: 'Entrega hasta, AAAA-MM-DD' },
                    limit: { type: 'integer', minimum: 1, maximum: 20 },
                },
            },
        },
        {
            name: 'get_sales_order',
            description: 'Detalle de una orden de venta por folio exacto: cliente, estatus, pago, fechas y renglones.',
            permission: { entity: 'sales_orders', action: 'Read' },
            input_schema: {
                type: 'object',
                properties: { folio: { type: 'string' } },
                required: ['folio'],
            },
        },
        {
            name: 'find_customers',
            description: 'Busca clientes por nombre, razón social, RFC, correo o teléfono. Hasta 15. Si no hay exacto regresa los de nombre parecido en similar_customers.',
            permission: { entity: 'customers', action: 'Read' },
            input_schema: {
                type: 'object',
                properties: { search: { type: 'string' } },
                required: ['search'],
            },
        },
        {
            name: 'find_products',
            description: 'Busca productos por nombre o SKU. Hasta 15, con su unidad base.',
            permission: { entity: 'Product', action: 'Read' },
            input_schema: {
                type: 'object',
                properties: { search: { type: 'string' } },
                required: ['search'],
            },
        },
        {
            name: 'list_drivers',
            description: 'Choferes activos de la empresa (nombre, correo, teléfono, licencia).',
            permission: { entity: 'Shipping', action: 'Read' },
            input_schema: {
                type: 'object',
                properties: { search: { type: 'string', description: 'Opcional: parte del nombre' } },
            },
        },
        {
            name: 'prepare_driver',
            description: 'Prepara el alta de un chofer. Manda los datos que tengas (de la licencia o del mensaje). Responde qué falta; si está completo, la pantalla muestra una tarjeta para que el usuario confirme y ponga la contraseña. No lo crea por sí solo.',
            permission: { entity: 'Shipping', action: 'Read' },
            input_schema: {
                type: 'object',
                properties: {
                    first_name: { type: 'string' },
                    last_name: { type: 'string' },
                    email: { type: 'string', description: 'Correo con el que entra al portal del chofer' },
                    phone: { type: 'string' },
                    driver_license_number: { type: 'string', description: 'Número de licencia federal' },
                    driver_rfc: { type: 'string', description: 'RFC de persona física (13)' },
                },
            },
        },
        {
            name: 'prepare_product_photo',
            description: 'Para poner una foto adjunta como foto de uno o varios productos. Manda una búsqueda (nombre o SKU) por cada producto o grupo que pidió el usuario. La pantalla muestra la lista con la foto actual de cada producto para que el usuario marque y confirme; no sube nada por sí sola.',
            permission: { entity: 'Product', action: 'Update' },
            input_schema: {
                type: 'object',
                properties: {
                    searches: { type: 'array', items: { type: 'string' }, description: 'Nombres o SKUs de los productos' },
                    image_number: { type: 'integer', description: 'Qué foto adjunta usar (1 = la primera). Por omisión 1.' },
                },
                required: ['searches'],
            },
        },
        {
            name: 'prepare_whatsapp',
            description: 'Para mandar un WhatsApp (texto y/o la foto o PDF adjunto) a un cliente registrado o a un número. Manda en `searches` el nombre, razón social, RFC o teléfono de cada cliente, y/o `phone` si dieron un número. La pantalla muestra las opciones con sus teléfonos; ahí el usuario elige, corrige o agrega el número (y puede guardarlo en el cliente) y confirma el envío. No envía por sí sola.',
            permission: { entity: 'whatsapp', action: 'Create' },
            input_schema: {
                type: 'object',
                properties: {
                    searches: { type: 'array', items: { type: 'string' }, description: 'Clientes a buscar' },
                    phone: { type: 'string', description: 'Número dicho por el usuario (opcional)' },
                    message: { type: 'string', description: 'Texto del mensaje, si lo indicó o se puede redactar' },
                    attachment_number: { type: 'integer', description: 'Qué adjunto del chat mandar (1 = el primero). 0 si no hay que mandar archivo.' },
                },
            },
        },
        {
            name: 'start_sales_order',
            description: 'Para crear una orden de venta: abre «Crear orden con IA» con el pedido ya escrito (cliente, productos, cantidades). Úsala cuando el usuario pida crear o levantar una orden.',
            permission: { entity: 'sales_orders', action: 'Create' },
            input_schema: {
                type: 'object',
                properties: { request: { type: 'string', description: 'El pedido tal como lo dijo el usuario' } },
                required: ['request'],
            },
        },
    ];
    async available(caller) {
        const allowed = [];
        for (const tool of this.tools) {
            if (await this.can(caller, tool.permission))
                allowed.push(tool);
        }
        return allowed.map(({ name, description, input_schema }) => ({ name, description, input_schema }));
    }
    async run(caller, name, input) {
        const tool = this.tools.find((item) => item.name === name);
        if (!tool)
            return { content: { error: 'Herramienta no disponible' } };
        if (!(await this.can(caller, tool.permission))) {
            return { content: { error: 'El usuario no tiene permiso para esto' } };
        }
        try {
            switch (name) {
                case 'sales_summary':
                    return { content: await this.salesSummary(caller.tenantId, input) };
                case 'sales_chart':
                    return await this.metrics.salesChart(caller.tenantId, input);
                case 'customer_metrics':
                    return await this.metrics.customerMetrics(caller.tenantId, input);
                case 'inactive_customers':
                    return await this.metrics.inactiveCustomers(caller.tenantId, input);
                case 'find_sales_orders':
                    return { content: await this.findSalesOrders(caller.tenantId, input) };
                case 'get_sales_order':
                    return { content: await this.getSalesOrder(caller.tenantId, input) };
                case 'find_customers':
                    return { content: await this.findCustomers(caller.tenantId, input) };
                case 'find_products':
                    return { content: await this.findProducts(caller.tenantId, input) };
                case 'list_drivers':
                    return { content: await this.listDrivers(caller.tenantId, input) };
                case 'prepare_driver':
                    return this.prepareDriver(caller.tenantId, input);
                case 'start_sales_order':
                    return this.startSalesOrder(input);
                case 'prepare_whatsapp':
                    return await this.prepareWhatsapp(caller.tenantId, input);
                case 'prepare_product_photo':
                    return await this.prepareProductPhoto(caller.tenantId, input);
            }
        }
        catch (error) {
            this.logger.warn(`Herramienta ${name} falló: ${error?.message}`);
            return { content: { error: 'No se pudo consultar. Intenta de otra forma.' } };
        }
        return { content: { error: 'Herramienta no disponible' } };
    }
    allowed(caller, entity, action) {
        return this.can(caller, { entity, action });
    }
    async can(caller, permission) {
        try {
            return await this.permissions.hasPermission(caller.userId, caller.tenantId, permission.entity, permission.action);
        }
        catch {
            return false;
        }
    }
    async salesSummary(tenantId, input) {
        const from = dateArg(input.date_from);
        const to = dateArg(input.date_to);
        if (!from || !to)
            return { error: 'Fechas inválidas (AAAA-MM-DD)' };
        const byStatus = await this.dataSource.query(`SELECT general_status AS status, COUNT(*) AS orders, ROUND(SUM(total), 2) AS total, currency
         FROM inv_s_sales_orders
        WHERE tenant_id = ? AND DATE(CONVERT_TZ(created_at, '+00:00', 'America/Tijuana')) BETWEEN ? AND ?
        GROUP BY general_status, currency
        ORDER BY orders DESC`, [tenantId, from, to]);
        const active = byStatus.filter((row) => row.status !== 'Cancelada');
        const totals = {};
        for (const row of active)
            totals[row.currency || 'MXN'] = round2((totals[row.currency || 'MXN'] ?? 0) + Number(row.total || 0));
        return {
            date_from: from,
            date_to: to,
            orders_without_canceled: active.reduce((sum, row) => sum + Number(row.orders), 0),
            canceled: byStatus
                .filter((row) => row.status === 'Cancelada')
                .reduce((sum, row) => sum + Number(row.orders), 0),
            total_without_canceled_by_currency: totals,
            by_status: byStatus.map((row) => ({ ...row, orders: Number(row.orders), total: Number(row.total) })),
        };
    }
    async findSalesOrders(tenantId, input) {
        const where = ['so.tenant_id = ?'];
        const params = [tenantId];
        const folio = textArg(input.folio);
        const customer = textArg(input.customer);
        const status = textArg(input.status);
        const from = dateArg(input.date_from);
        const to = dateArg(input.date_to);
        if (folio) {
            where.push('so.folio LIKE ?');
            params.push(`%${folio}%`);
        }
        if (customer) {
            where.push(`(CONCAT_WS(' ', c.name, c.lastname) LIKE ? OR c.fiscal_razon_social LIKE ? OR c.company_name LIKE ? OR so.walk_in_name LIKE ?)`);
            params.push(`%${customer}%`, `%${customer}%`, `%${customer}%`, `%${customer}%`);
        }
        if (status) {
            where.push(`REPLACE(LOWER(so.general_status), ' ', '') = REPLACE(LOWER(?), ' ', '')`);
            params.push(status);
        }
        if (from) {
            where.push(`DATE(CONVERT_TZ(so.created_at, '+00:00', 'America/Tijuana')) >= ?`);
            params.push(from);
        }
        if (to) {
            where.push(`DATE(CONVERT_TZ(so.created_at, '+00:00', 'America/Tijuana')) <= ?`);
            params.push(to);
        }
        const payment = textArg(input.payment_status);
        const deliveryFrom = dateArg(input.delivery_from);
        const deliveryTo = dateArg(input.delivery_to);
        if (payment) {
            where.push('so.payment_status = ?');
            params.push(payment);
        }
        if (deliveryFrom) {
            where.push('DATE(so.expected_delivery_date) >= ?');
            params.push(deliveryFrom);
        }
        if (deliveryTo) {
            where.push('DATE(so.expected_delivery_date) <= ?');
            params.push(deliveryTo);
        }
        const limit = Math.min(Math.max(Number(input.limit) || 10, 1), 20);
        const rows = await this.dataSource.query(`SELECT so.folio, so.general_status AS status, so.payment_status, so.total, so.currency,
              DATE_FORMAT(CONVERT_TZ(so.created_at, '+00:00', 'America/Tijuana'), '%Y-%m-%d %H:%i') AS created_at,
              DATE_FORMAT(so.expected_delivery_date, '%Y-%m-%d') AS expected_delivery_date,
              COALESCE(NULLIF(c.fiscal_razon_social, ''), CONCAT_WS(' ', c.name, c.lastname), so.walk_in_name, 'Público en general') AS customer
         FROM inv_s_sales_orders so
         LEFT JOIN customers c ON c.id = so.customer_id AND c.tenant_id = so.tenant_id
        WHERE ${where.join(' AND ')}
        ORDER BY so.created_at DESC
        LIMIT ${limit}`, params);
        if (!rows.length && customer) {
            return { count: 0, orders: [], ...(await this.similarCustomersHint(tenantId, customer)) };
        }
        const [found] = await this.dataSource.query(`SELECT COUNT(*) AS total
         FROM inv_s_sales_orders so
         LEFT JOIN customers c ON c.id = so.customer_id AND c.tenant_id = so.tenant_id
        WHERE ${where.join(' AND ')}`, params);
        return { total_found: Number(found?.total ?? rows.length), count: rows.length, orders: rows.map(numbers('total')) };
    }
    async getSalesOrder(tenantId, input) {
        const folio = textArg(input.folio);
        if (!folio)
            return { error: 'Falta el folio' };
        const [order] = await this.dataSource.query(`SELECT so.id, so.folio, so.general_status AS status, so.payment_status, so.subtotal, so.iva_total, so.total, so.currency,
              so.notes, DATE_FORMAT(CONVERT_TZ(so.created_at, '+00:00', 'America/Tijuana'), '%Y-%m-%d %H:%i') AS created_at, DATE_FORMAT(so.expected_delivery_date, '%Y-%m-%d') AS expected_delivery_date,
              so.expected_delivery_time, so.fiscal_razon_social AS issuer,
              COALESCE(NULLIF(c.fiscal_razon_social, ''), CONCAT_WS(' ', c.name, c.lastname), so.walk_in_name, 'Público en general') AS customer
         FROM inv_s_sales_orders so
         LEFT JOIN customers c ON c.id = so.customer_id AND c.tenant_id = so.tenant_id
        WHERE so.tenant_id = ? AND so.folio = ?
        LIMIT 1`, [tenantId, folio]);
        if (!order)
            return { error: `No hay orden con folio ${folio}` };
        const lines = await this.dataSource.query(`SELECT p.sku, COALESCE(NULLIF(d.custom_description, ''), p.name) AS product, d.quantity, u.name AS uom, d.unit_price, d.notes
         FROM inv_s_sales_order_details d
         LEFT JOIN products p ON p.id = d.product_id AND p.tenant_id = ?
         LEFT JOIN product_uoms pu ON pu.id = d.product_uom_id
         LEFT JOIN uom_catalog u ON u.id = pu.uom_catalog_id
        WHERE d.sales_order_id = ?
        LIMIT 80`, [tenantId, order.id]);
        delete order.id;
        return { ...numbers('subtotal', 'iva_total', 'total')(order), lines: lines.map(numbers('quantity', 'unit_price')) };
    }
    async findCustomers(tenantId, input) {
        const search = textArg(input.search);
        if (!search)
            return { error: 'Falta qué buscar' };
        const like = `%${search}%`;
        const rows = await this.dataSource.query(`SELECT id, CONCAT_WS(' ', name, lastname) AS name, fiscal_razon_social, fiscal_rfc, email, phone
         FROM customers
        WHERE tenant_id = ?
          AND (CONCAT_WS(' ', name, lastname) LIKE ? OR fiscal_razon_social LIKE ? OR company_name LIKE ?
               OR fiscal_rfc LIKE ? OR email LIKE ? OR phone LIKE ?)
        ORDER BY name
        LIMIT 15`, [tenantId, like, like, like, like, like, like]);
        if (!rows.length)
            return { count: 0, customers: [], ...(await this.similarCustomersHint(tenantId, search)) };
        return { count: rows.length, customers: rows };
    }
    async similarCustomersHint(tenantId, search) {
        const rows = await this.dataSource.query(`SELECT name, lastname, company_name, fiscal_razon_social FROM customers WHERE tenant_id = ?`, [tenantId]);
        const similar = (0, customer_match_util_1.similarCustomers)(search, rows);
        if (!similar.length)
            return {};
        return {
            similar_customers: similar.map((row) => ({
                name: [row.name, row.lastname].filter(Boolean).join(' '),
                business_name: row.fiscal_razon_social || row.company_name || null,
            })),
            note: 'No hubo resultados con ese texto. Pregunta si se refiere a alguno de estos clientes y, cuando confirme, repite con su nombre exacto.',
        };
    }
    async findProducts(tenantId, input) {
        const search = textArg(input.search);
        if (!search)
            return { error: 'Falta qué buscar' };
        const rows = await this.productRows(tenantId, search);
        if (rows.length)
            return { count: rows.length, products: rows };
        const fixed = await this.correctSearch(tenantId, search);
        const similar = fixed ? await this.productRows(tenantId, fixed) : [];
        return similar.length
            ? { count: similar.length, products: similar, note: `No hay «${search}»; estos salieron buscando «${fixed}». Acláralo al responder.` }
            : { count: 0, products: [] };
    }
    correctSearch(tenantId, search) {
        return (0, product_search_correction_util_1.findCorrectedProductSearch)((sql, params) => this.dataSource.query(sql, params), tenantId, search);
    }
    async productRows(tenantId, search) {
        const like = `%${search}%`;
        const rows = await this.dataSource.query(`SELECT p.sku, p.name, p.is_active, p.item_kind, u.name AS base_uom
         FROM products p
         LEFT JOIN product_uoms pu ON pu.product_id = p.id AND pu.is_base = 1
         LEFT JOIN uom_catalog u ON u.id = pu.uom_catalog_id
        WHERE p.tenant_id = ? AND (p.name LIKE ? OR p.sku LIKE ? OR p.external_sku LIKE ?)
        ORDER BY p.is_active DESC, p.name
        LIMIT 15`, [tenantId, like, like, like]);
        return rows.map((row) => ({ ...row, is_active: !!Number(row.is_active) }));
    }
    async prepareWhatsapp(tenantId, input) {
        const searches = (Array.isArray(input.searches) ? input.searches : input.searches ? [input.searches] : [])
            .map((value) => textArg(value))
            .filter(Boolean)
            .slice(0, 5);
        const directPhone = textArg(input.phone).replace(/[^\d+]/g, '');
        const message = textArg(input.message).slice(0, 4000);
        const attachmentNumber = Math.max(0, Math.min(4, Math.round(Number(input.attachment_number ?? 1) || 0)));
        const recipients = [];
        const seen = new Set();
        for (const search of searches) {
            const like = `%${search}%`;
            const digits = search.replace(/\D/g, '');
            const rows = await this.dataSource.query(`SELECT id, CONCAT_WS(' ', name, lastname) AS name, fiscal_razon_social, company_name, fiscal_rfc,
                phone, phone_code, additional_phone, additional_phone_code
           FROM customers
          WHERE tenant_id = ?
            AND (CONCAT_WS(' ', name, lastname) LIKE ? OR fiscal_razon_social LIKE ? OR company_name LIKE ?
                 OR fiscal_rfc LIKE ? ${digits.length >= 6 ? 'OR phone LIKE ? OR additional_phone LIKE ?' : ''})
          ORDER BY (fiscal_razon_social = ? OR CONCAT_WS(' ', name, lastname) = ?) DESC, name
          LIMIT 6`, [tenantId, like, like, like, like, ...(digits.length >= 6 ? [`%${digits}%`, `%${digits}%`] : []), search, search]);
            for (const row of rows) {
                if (seen.has(String(row.id)))
                    continue;
                seen.add(String(row.id));
                const phones = [];
                for (const [label, phone, code] of [
                    ['Teléfono', row.phone, row.phone_code],
                    ['Otro teléfono', row.additional_phone, row.additional_phone_code],
                ]) {
                    const number = String(phone ?? '').replace(/\D/g, '');
                    if (number.length < 7)
                        continue;
                    const lada = String(code ?? '').replace(/\D/g, '');
                    phones.push({ label, number: number.length === 10 && lada && lada !== '52' ? `${lada}${number}` : number });
                }
                const name = String(row.fiscal_razon_social || row.name || row.company_name || 'Cliente').trim();
                const alias = String(row.name || '').trim();
                recipients.push({
                    customer_id: String(row.id),
                    name,
                    detail: [alias && alias !== name ? alias : '', row.fiscal_rfc || ''].filter(Boolean).join(' · '),
                    phones,
                    search,
                });
            }
        }
        if (directPhone && directPhone.replace(/\D/g, '').length >= 10) {
            recipients.unshift({ customer_id: null, name: 'Número capturado', detail: '', phones: [{ label: 'Número', number: directPhone.replace(/\D/g, '') }], search: directPhone });
        }
        const missing = searches.filter((search) => !recipients.some((item) => item.search === search));
        const similar = await Promise.all(missing.map(async (search) => ({ search, ...(await this.similarCustomersHint(tenantId, search)) })));
        const summary = recipients.map((item) => ({ name: item.name, has_phone: item.phones.length > 0 }));
        return {
            content: {
                found: summary,
                ...(similar.some((item) => 'similar_customers' in item) ? { not_found: similar } : {}),
                note: recipients.length
                    ? 'La pantalla muestra la tarjeta para elegir destinatario y número, escribir el mensaje y enviar. Aún no se envía nada.'
                    : 'No se encontró ningún cliente. La tarjeta permite capturar un número.',
            },
            action: { type: 'send_whatsapp', message, attachment_number: attachmentNumber, recipients },
        };
    }
    async prepareProductPhoto(tenantId, input) {
        const searches = (Array.isArray(input.searches) ? input.searches : [input.searches])
            .map((value) => textArg(value))
            .filter(Boolean)
            .slice(0, 8);
        if (!searches.length)
            return { content: { error: 'Falta qué productos buscar' } };
        const imageNumber = Math.max(1, Math.min(4, Math.round(Number(input.image_number) || 1)));
        const seen = new Set();
        const products = [];
        const summary = [];
        for (const search of searches) {
            const findRows = (text) => this.dataSource.query(`SELECT p.id, p.sku, p.name, p.photo
           FROM products p
          WHERE p.tenant_id = ? AND p.is_active = 1 AND (p.name LIKE ? OR p.sku LIKE ? OR p.external_sku LIKE ?)
          ORDER BY (p.sku = ?) DESC, (p.name = ?) DESC, p.name
          LIMIT 8`, [tenantId, `%${text}%`, `%${text}%`, `%${text}%`, text, text]);
            let rows = await findRows(search);
            if (!rows.length) {
                const fixed = await this.correctSearch(tenantId, search);
                if (fixed)
                    rows = await findRows(fixed);
            }
            const exact = rows.find((row) => row.sku?.toLowerCase() === search.toLowerCase() || row.name?.toLowerCase() === search.toLowerCase());
            summary.push({ search, matches: rows.map((row) => ({ sku: row.sku, name: row.name })) });
            for (const row of rows) {
                if (seen.has(row.id))
                    continue;
                seen.add(row.id);
                products.push({
                    id: row.id,
                    name: row.name,
                    sku: row.sku,
                    search,
                    photo_url: row.photo ? await this.s3.getSignedUrl(row.photo, 1800).catch(() => null) : null,
                    suggested: exact ? exact.id === row.id : rows.length === 1,
                });
            }
        }
        if (!products.length) {
            return { content: { image_number: imageNumber, found: summary, note: 'No se encontró ningún producto activo con esas búsquedas.' } };
        }
        return {
            content: {
                image_number: imageNumber,
                found: summary,
                note: 'La pantalla muestra la lista para que el usuario marque los productos y suba la foto. Aún no se sube nada.',
            },
            action: { type: 'assign_product_photo', image_number: imageNumber, products },
        };
    }
    async listDrivers(tenantId, input) {
        const search = textArg(input.search);
        const params = [tenantId];
        let filter = '';
        if (search) {
            filter = `AND CONCAT_WS(' ', u.first_name, u.last_name) LIKE ?`;
            params.push(`%${search}%`);
        }
        const rows = await this.dataSource.query(`SELECT CONCAT_WS(' ', u.first_name, u.last_name) AS name, u.email, u.phone, u.driver_license_number, u.driver_rfc
         FROM users u
         LEFT JOIN user_status s ON s.id = u.status_id
        WHERE u.tenant_id = ? AND u.is_driver = 1
          AND (s.code IS NULL OR LOWER(s.code) NOT IN ('inactive', 'deleted'))
          ${filter}
        ORDER BY u.first_name
        LIMIT 50`, params);
        return { count: rows.length, drivers: rows };
    }
    async prepareDriver(tenantId, input) {
        const data = {
            first_name: textArg(input.first_name),
            last_name: textArg(input.last_name),
            email: textArg(input.email).toLowerCase(),
            phone: textArg(input.phone).replace(/[^\d+]/g, ''),
            driver_license_number: textArg(input.driver_license_number).toUpperCase(),
            driver_rfc: textArg(input.driver_rfc).toUpperCase().replace(/\s/g, ''),
        };
        const missing = [];
        const invalid = [];
        if (!data.first_name)
            missing.push('nombre');
        if (!data.email)
            missing.push('correo (con él entra al portal del chofer)');
        else if (!EMAIL.test(data.email))
            invalid.push('correo');
        if (!data.driver_license_number)
            missing.push('número de licencia federal');
        if (!data.driver_rfc)
            missing.push('RFC (13 caracteres)');
        else if (!RFC_PERSONA_FISICA.test(data.driver_rfc))
            invalid.push('RFC (debe ser de persona física, 13 caracteres)');
        if (data.email && EMAIL.test(data.email)) {
            const taken = await this.dataSource.query(`SELECT 1 FROM users WHERE email = ? LIMIT 1`, [data.email]);
            if (taken.length)
                invalid.push('correo (ya lo usa otro usuario)');
        }
        if (missing.length || invalid.length) {
            return { content: { ready: false, missing, invalid, received: data } };
        }
        return {
            content: {
                ready: true,
                note: 'La pantalla muestra una tarjeta: el usuario pone la contraseña y confirma. Aún no está creado.',
                received: data,
            },
            action: { type: 'create_driver', data },
        };
    }
    startSalesOrder(input) {
        const request = textArg(input.request).slice(0, 2000);
        return {
            content: { ok: true, note: 'La pantalla muestra un botón para abrir «Crear orden con IA» con el pedido.' },
            action: { type: 'navigate', label: 'Abrir Crear orden con IA', url: '/sales-orders/ai', query: request ? { prompt: request } : undefined },
        };
    }
};
exports.AssistantToolsService = AssistantToolsService;
exports.AssistantToolsService = AssistantToolsService = AssistantToolsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        permission_service_1.PermissionService,
        s3_service_1.S3Service,
        assistant_metrics_service_1.AssistantMetricsService])
], AssistantToolsService);
function textArg(value) {
    return typeof value === 'string' ? value.trim().slice(0, 200) : value == null ? '' : String(value).trim().slice(0, 200);
}
function dateArg(value) {
    const text = textArg(value);
    return DATE.test(text) ? text : null;
}
function round2(value) {
    return Math.round(value * 100) / 100;
}
function numbers(...keys) {
    return (row) => {
        const copy = { ...row };
        for (const key of keys)
            if (copy[key] != null)
                copy[key] = Number(copy[key]);
        return copy;
    };
}
//# sourceMappingURL=assistant-tools.service.js.map