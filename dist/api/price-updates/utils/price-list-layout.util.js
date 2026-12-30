"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_LAYOUT = exports.COLUMN_FIELDS = void 0;
exports.normalizeLayout = normalizeLayout;
exports.buildDocument = buildDocument;
exports.pairRows = pairRows;
exports.COLUMN_FIELDS = [
    'number',
    'category',
    'code',
    'name',
    'uom',
    'price',
    'price_with_taxes',
    'text',
];
const MAX_COLUMNS = 12;
const MAX_ITEMS = 1500;
const DEFAULT_TITLES = {
    number: 'No.',
    category: 'Categoría',
    code: 'Código',
    name: 'Producto',
    uom: 'Unidad',
    price: 'Precio',
    price_with_taxes: 'Precio con impuestos',
    text: '',
};
const DEFAULT_WIDTHS = {
    number: 5,
    category: 16,
    code: 10,
    name: 36,
    uom: 10,
    price: 12,
    price_with_taxes: 14,
    text: 12,
};
exports.DEFAULT_LAYOUT = {
    file: 'both',
    orientation: 'portrait',
    title: 'Lista de precios · {lista}',
    header_lines: ['{empresa}', '{vigencia}'],
    show_logo: true,
    columns: [column('code'), column('name'), column('uom'), column('price')],
    tables_per_row: 1,
    group_by_category: true,
    sort: 'category',
    one_row_per_product: false,
    currency_symbol: true,
    products: 'all',
    items: [],
    style: {
        header_fill: '#0F766E',
        header_text: '#FFFFFF',
        group_fill: '#E6F4F1',
        group_text: '#0F766E',
        borders: 'horizontal',
        zebra: true,
        font_size: 9,
    },
    notes: ['Precios en pesos mexicanos, antes de impuestos.'],
};
function normalizeLayout(raw) {
    const input = record(raw);
    const style = record(input.style);
    const base = exports.DEFAULT_LAYOUT;
    const columns = list(input.columns)
        .map(normalizeColumn)
        .filter((item) => !!item)
        .slice(0, MAX_COLUMNS);
    const seen = new Set();
    const items = list(input.items)
        .map((item) => {
        const entry = record(item);
        return { code: text(entry.code, 60), name: text(entry.name, 200), group: text(entry.group, 80) };
    })
        .filter((item) => item.code && !seen.has(codeKey(item.code)) && !!seen.add(codeKey(item.code)))
        .slice(0, MAX_ITEMS);
    return {
        file: oneOf(input.file, ['pdf', 'xlsx', 'both'], base.file),
        orientation: oneOf(input.orientation, ['portrait', 'landscape'], base.orientation),
        title: typeof input.title === 'string' ? text(input.title, 160) : base.title,
        header_lines: Array.isArray(input.header_lines) ? lines(input.header_lines, 8) : base.header_lines,
        show_logo: flag(input.show_logo, base.show_logo),
        columns: columns.length ? columns : base.columns,
        tables_per_row: Number(input.tables_per_row) === 2 ? 2 : 1,
        group_by_category: flag(input.group_by_category, base.group_by_category),
        sort: oneOf(input.sort, ['category', 'name', 'code', 'custom'], base.sort),
        one_row_per_product: flag(input.one_row_per_product, base.one_row_per_product),
        currency_symbol: flag(input.currency_symbol, base.currency_symbol),
        products: items.length ? oneOf(input.products, ['all', 'listed'], 'all') : 'all',
        items,
        style: {
            header_fill: color(style.header_fill, base.style.header_fill),
            header_text: color(style.header_text, base.style.header_text),
            group_fill: color(style.group_fill, base.style.group_fill),
            group_text: color(style.group_text, base.style.group_text),
            borders: oneOf(style.borders, ['none', 'horizontal', 'all'], base.style.borders),
            zebra: flag(style.zebra, base.style.zebra),
            font_size: clamp(Number(style.font_size) || base.style.font_size, 6, 14),
        },
        notes: Array.isArray(input.notes) ? lines(input.notes, 10) : base.notes,
    };
}
function buildDocument(layout, data, context) {
    const values = {
        lista: data.list.name,
        empresa: data.company.name,
        vigencia: context.validity,
        version: data.version?.name ?? '',
        fecha: context.today,
        cliente: context.customer,
    };
    const fill = (value) => value.replace(/\{(\w+)\}/g, (match, key) => values[key.toLowerCase()] ?? match).trim();
    const order = new Map(layout.items.map((item, index) => [codeKey(item.code), { ...item, index }]));
    const products = groupProducts(data.rows).map((rows) => {
        const own = order.get(codeKey(rows[0].code));
        return {
            rows,
            name: own?.name || rows[0].name,
            group: own?.group || rows[0].category,
            index: own?.index ?? Number.MAX_SAFE_INTEGER,
            listed: !!own,
        };
    });
    const shown = products.filter((product) => layout.products === 'all' || product.listed);
    const byName = (a, b) => a.name.localeCompare(b.name, 'es');
    const compare = {
        category: () => 0,
        name: byName,
        code: (a, b) => a.rows[0].code.localeCompare(b.rows[0].code, 'es', { numeric: true }),
        custom: (a, b) => a.index - b.index,
    };
    shown.sort(compare[layout.sort]);
    const groups = new Map();
    for (const product of shown) {
        const key = layout.group_by_category ? product.group : '';
        groups.set(key, [...(groups.get(key) ?? []), product]);
    }
    let number = 0;
    return {
        orientation: layout.orientation,
        title: fill(layout.title),
        header_lines: layout.header_lines.map(fill).filter(Boolean),
        show_logo: layout.show_logo,
        columns: layout.columns.map((item) => ({
            title: fill(item.title),
            width: item.width,
            align: item.align,
            bold: item.bold,
            number_format: isMoney(item.field) ? numberFormat(item.decimals, layout.currency_symbol) : null,
        })),
        tables_per_row: layout.tables_per_row,
        groups: [...groups].map(([title, members]) => ({
            title: title || null,
            rows: members.flatMap((product) => {
                const lines = layout.one_row_per_product ? [product.rows] : product.rows.map((row) => [row]);
                return lines.map((rows) => {
                    number += 1;
                    return layout.columns.map((item) => cellOf(item, product, rows, number, layout.currency_symbol, fill));
                });
            }),
        })),
        notes: layout.notes.map(fill).filter(Boolean),
        style: layout.style,
        product_count: shown.length,
        omitted_count: products.length - shown.length,
    };
}
function cellOf(item, product, rows, number, symbol, fill) {
    switch (item.field) {
        case 'number':
            return { text: String(number), value: number };
        case 'category':
            return plain(product.group);
        case 'code':
            return plain(rows[0].code);
        case 'name':
            return plain(product.name);
        case 'uom':
            return plain(rows[0].uom);
        case 'text':
            return plain(fill(item.text));
        default: {
            const row = item.unit ? rows.find((entry) => sameUnit(entry.uom, item.unit)) : rows[0];
            if (!row)
                return plain('');
            const value = Number(row[item.field].toFixed(item.decimals));
            return { text: formatMoney(value, item.decimals, symbol), value };
        }
    }
}
function groupProducts(rows) {
    const products = new Map();
    for (const row of rows)
        products.set(row.product_id, [...(products.get(row.product_id) ?? []), row]);
    return [...products.values()];
}
function pairRows(rows) {
    const half = Math.ceil(rows.length / 2);
    return rows.slice(0, half).map((row, index) => [row, rows[half + index] ?? null]);
}
function normalizeColumn(raw) {
    const input = record(raw);
    const field = exports.COLUMN_FIELDS.find((item) => item === input.field);
    if (!field)
        return null;
    return {
        ...column(field),
        title: typeof input.title === 'string' ? text(input.title, 60) : DEFAULT_TITLES[field],
        width: clamp(Number(input.width) || DEFAULT_WIDTHS[field], 3, 80),
        align: oneOf(input.align, ['left', 'center', 'right'], isMoney(field) ? 'right' : 'left'),
        bold: flag(input.bold, false),
        unit: isMoney(field) ? text(input.unit, 40) : '',
        decimals: input.decimals == null ? 2 : clamp(Math.round(Number(input.decimals)) || 0, 0, 4),
        text: field === 'text' ? text(input.text, 120) : '',
    };
}
function column(field) {
    return {
        field,
        title: DEFAULT_TITLES[field],
        width: DEFAULT_WIDTHS[field],
        align: isMoney(field) ? 'right' : 'left',
        bold: field === 'price',
        unit: '',
        decimals: 2,
        text: '',
    };
}
function isMoney(field) {
    return field === 'price' || field === 'price_with_taxes';
}
function numberFormat(decimals, symbol) {
    return `${symbol ? '"$"' : ''}#,##0${decimals ? `.${'0'.repeat(decimals)}` : ''}`;
}
function formatMoney(value, decimals, symbol) {
    const amount = value.toLocaleString('es-MX', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    return `${symbol ? '$' : ''}${amount}`;
}
const plain = (value) => ({ text: value, value: null });
const codeKey = (code) => code.trim().toLowerCase();
const simple = (value) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]/g, '');
function sameUnit(a, b) {
    const unit = (value) => {
        const key = simple(value);
        return /^(kg|kgs|kilo|kilos|kilogramo|kilogramos)$/.test(key) ? 'kilo' : key.replace(/s$/, '');
    };
    return unit(a) === unit(b);
}
const record = (value) => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
const list = (value) => (Array.isArray(value) ? value : []);
const text = (value, max) => typeof value === 'string' || typeof value === 'number' ? String(value).trim().slice(0, max) : '';
const lines = (value, max) => value.map((item) => text(item, 300)).filter(Boolean).slice(0, max);
const flag = (value, fallback) => (typeof value === 'boolean' ? value : fallback);
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const oneOf = (value, options, fallback) => options.find((option) => option === value) ?? fallback;
const color = (value, fallback) => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value.trim()) ? value.trim().toUpperCase() : fallback;
//# sourceMappingURL=price-list-layout.util.js.map