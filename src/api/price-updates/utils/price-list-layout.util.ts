import type { PriceListExportData, PriceListExportRow } from '../services/price-list-export.service';

/**
 * Formato de una lista: describe columnas, títulos, orden y estilo. Lo propone la IA y se revisa aquí;
 * los productos y precios siempre salen de la base, nunca del formato.
 */
export const COLUMN_FIELDS = [
  'number',
  'category',
  'code',
  'name',
  'uom',
  'price',
  'price_with_taxes',
  'text',
] as const;
export type LayoutField = (typeof COLUMN_FIELDS)[number];

export interface LayoutColumn {
  field: LayoutField;
  title: string;
  /** Ancho relativo. */
  width: number;
  align: 'left' | 'center' | 'right';
  bold: boolean;
  /** Solo en precios: unidad de esa columna ("Caja"). Vacío = la unidad del renglón. */
  unit: string;
  decimals: number;
  /** Solo en `text`: lo que dice en todos los renglones; vacío = columna para llenar a mano. */
  text: string;
}

export interface LayoutItem {
  code: string;
  /** Nombre que usa el cliente; vacío = el del catálogo. */
  name: string;
  /** Sección donde lo quiere; vacío = su categoría. */
  group: string;
}

export interface PriceListLayout {
  /** Archivo que se le manda a este cliente. */
  file: 'pdf' | 'xlsx' | 'both';
  orientation: 'portrait' | 'landscape';
  title: string;
  header_lines: string[];
  show_logo: boolean;
  columns: LayoutColumn[];
  /** 2 = dos tablas lado a lado, para que quepa en menos hojas. */
  tables_per_row: 1 | 2;
  group_by_category: boolean;
  sort: 'category' | 'name' | 'code' | 'custom';
  /** Un renglón por producto (las unidades van en columnas) o uno por unidad. */
  one_row_per_product: boolean;
  currency_symbol: boolean;
  /** `listed` = solo salen los productos de `items`; `all` = los que falten van al final. */
  products: 'all' | 'listed';
  items: LayoutItem[];
  style: {
    header_fill: string;
    header_text: string;
    group_fill: string;
    group_text: string;
    borders: 'none' | 'horizontal' | 'all';
    zebra: boolean;
    font_size: number;
  };
  notes: string[];
}

export interface DocumentCell {
  text: string;
  /** Número para Excel; null = texto. */
  value: number | null;
}

export interface PriceListDocument {
  orientation: PriceListLayout['orientation'];
  title: string;
  header_lines: string[];
  show_logo: boolean;
  columns: Array<Pick<LayoutColumn, 'title' | 'width' | 'align' | 'bold'> & { number_format: string | null }>;
  tables_per_row: 1 | 2;
  groups: Array<{ title: string | null; rows: DocumentCell[][] }>;
  notes: string[];
  style: PriceListLayout['style'];
  /** Productos que salen y productos con precio en la lista que este formato deja fuera. */
  product_count: number;
  omitted_count: number;
}

const MAX_COLUMNS = 12;
const MAX_ITEMS = 1500;
const DEFAULT_TITLES: Record<LayoutField, string> = {
  number: 'No.',
  category: 'Categoría',
  code: 'Código',
  name: 'Producto',
  uom: 'Unidad',
  price: 'Precio',
  price_with_taxes: 'Precio con impuestos',
  text: '',
};
const DEFAULT_WIDTHS: Record<LayoutField, number> = {
  number: 5,
  category: 16,
  code: 10,
  name: 36,
  uom: 10,
  price: 12,
  price_with_taxes: 14,
  text: 12,
};

export const DEFAULT_LAYOUT: PriceListLayout = {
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

/** Revisa un formato que llega de la IA o de la pantalla: lo que no se entiende toma el valor normal. */
export function normalizeLayout(raw: unknown): PriceListLayout {
  const input = record(raw);
  const style = record(input.style);
  const base = DEFAULT_LAYOUT;
  const columns = list(input.columns)
    .map(normalizeColumn)
    .filter((item): item is LayoutColumn => !!item)
    .slice(0, MAX_COLUMNS);
  const seen = new Set<string>();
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
    // Sin productos indicados, «solo los indicados» dejaría la lista vacía.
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

/** Junta el formato con los precios de la lista. De aquí salen igual el PDF, el Excel y la vista previa. */
export function buildDocument(
  layout: PriceListLayout,
  data: PriceListExportData,
  context: { validity: string; today: string; customer: string },
): PriceListDocument {
  const values: Record<string, string> = {
    lista: data.list.name,
    empresa: data.company.name,
    vigencia: context.validity,
    version: data.version?.name ?? '',
    fecha: context.today,
    cliente: context.customer,
  };
  const fill = (value: string) =>
    value.replace(/\{(\w+)\}/g, (match, key: string) => values[key.toLowerCase()] ?? match).trim();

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
  type Product = (typeof shown)[number];
  const byName = (a: Product, b: Product) => a.name.localeCompare(b.name, 'es');
  const compare: Record<PriceListLayout['sort'], (a: Product, b: Product) => number> = {
    // Las filas ya vienen por categoría y nombre.
    category: () => 0,
    name: byName,
    code: (a, b) => a.rows[0].code.localeCompare(b.rows[0].code, 'es', { numeric: true }),
    custom: (a, b) => a.index - b.index,
  };
  shown.sort(compare[layout.sort]);

  const groups = new Map<string, Product[]>();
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

function cellOf(
  item: LayoutColumn,
  product: { name: string; group: string; rows: PriceListExportRow[] },
  rows: PriceListExportRow[],
  number: number,
  symbol: boolean,
  fill: (value: string) => string,
): DocumentCell {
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
      if (!row) return plain('');
      const value = Number(row[item.field].toFixed(item.decimals));
      return { text: formatMoney(value, item.decimals, symbol), value };
    }
  }
}

/** Renglones de un mismo producto, uno por unidad, en el orden en que llegan. */
function groupProducts(rows: PriceListExportRow[]): PriceListExportRow[][] {
  const products = new Map<string, PriceListExportRow[]>();
  for (const row of rows) products.set(row.product_id, [...(products.get(row.product_id) ?? []), row]);
  return [...products.values()];
}

/** Reparte los renglones de un grupo en dos mitades, para la tabla de dos bloques. */
export function pairRows<T>(rows: T[]): Array<[T, T | null]> {
  const half = Math.ceil(rows.length / 2);
  return rows.slice(0, half).map((row, index) => [row, rows[half + index] ?? null]);
}

function normalizeColumn(raw: unknown): LayoutColumn | null {
  const input = record(raw);
  const field = COLUMN_FIELDS.find((item) => item === input.field);
  if (!field) return null;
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

function column(field: LayoutField): LayoutColumn {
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

function isMoney(field: LayoutField): field is 'price' | 'price_with_taxes' {
  return field === 'price' || field === 'price_with_taxes';
}

function numberFormat(decimals: number, symbol: boolean): string {
  return `${symbol ? '"$"' : ''}#,##0${decimals ? `.${'0'.repeat(decimals)}` : ''}`;
}

function formatMoney(value: number, decimals: number, symbol: boolean): string {
  const amount = value.toLocaleString('es-MX', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  return `${symbol ? '$' : ''}${amount}`;
}

const plain = (value: string): DocumentCell => ({ text: value, value: null });
const codeKey = (code: string): string => code.trim().toLowerCase();
const simple = (value: string): string =>
  value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]/g, '');

/** «Kg», «kilo» y «Kilogramo» son la misma unidad. */
function sameUnit(a: string, b: string): boolean {
  const unit = (value: string) => {
    const key = simple(value);
    return /^(kg|kgs|kilo|kilos|kilogramo|kilogramos)$/.test(key) ? 'kilo' : key.replace(/s$/, '');
  };
  return unit(a) === unit(b);
}

const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const text = (value: unknown, max: number): string =>
  typeof value === 'string' || typeof value === 'number' ? String(value).trim().slice(0, max) : '';
const lines = (value: unknown[], max: number): string[] => value.map((item) => text(item, 300)).filter(Boolean).slice(0, max);
const flag = (value: unknown, fallback: boolean): boolean => (typeof value === 'boolean' ? value : fallback);
const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));
const oneOf = <T extends string>(value: unknown, options: readonly T[], fallback: T): T =>
  options.find((option) => option === value) ?? fallback;
const color = (value: unknown, fallback: string): string =>
  typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value.trim()) ? value.trim().toUpperCase() : fallback;
