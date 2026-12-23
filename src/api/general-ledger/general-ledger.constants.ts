import type {
  LedgerAccountType,
  LedgerNature,
  StatementSection,
} from '../../entities/general-ledger/ledger-account.entity';
import type { LedgerEntryType } from '../../entities/general-ledger/ledger-entry.entity';

export type LedgerRuleKey =
  | 'sales'
  | 'credit_notes'
  | 'cost_of_sales'
  | 'purchases'
  | 'collections'
  | 'vendor_payments'
  | 'cash_outflows';

export type LedgerSourceType =
  | 'sales_order'
  | 'credit_note'
  | 'order_cost'
  | 'purchase_order'
  | 'order_payment'
  | 'advance'
  | 'vendor_payment'
  | 'cash_outflow';

/** payment: un pago al mismo proveedor, el mismo día y con la misma referencia, aunque cubra varias facturas. */
export type LedgerGrouping = 'document' | 'day' | 'week' | 'month' | 'due_date' | 'payment';

export interface LedgerRule {
  key: LedgerRuleKey;
  enabled: boolean;
  entry_type: LedgerEntryType;
  grouping: LedgerGrouping;
  /** document: un asiento por documento. summary: un solo renglón por cuenta. */
  detail: 'document' | 'summary';
  /** Admite {fecha}, {vencimiento}, {nombre} y {folio}. */
  concept: string;
}

export const LEDGER_CONCEPTS = [
  'cash',
  'bank_transfer',
  'bank_card',
  'bank_check',
  'customers',
  'customer_advances',
  'sales_16',
  'sales_8',
  'sales_0',
  'sales_returns',
  'output_vat_pending',
  'output_vat_collected',
  'output_ieps_pending',
  'output_ieps_collected',
  'vendors',
  'purchases_16',
  'purchases_8',
  'purchases_0',
  'import_costs',
  'import_payables',
  'input_vat_pending',
  'input_vat_paid',
  'input_ieps_pending',
  'input_ieps_paid',
  'inventory',
  'cost_of_sales',
  'cash_expense',
  'cash_voucher',
  'exchange_gain',
  'exchange_loss',
  'rounding',
] as const;
export type LedgerConcept = (typeof LEDGER_CONCEPTS)[number];

/** Agrupaciones que tienen sentido en cada regla. */
export const RULE_GROUPINGS: Record<LedgerRuleKey, LedgerGrouping[]> = {
  sales: ['day', 'week', 'month', 'document'],
  credit_notes: ['day', 'week', 'month', 'document'],
  cost_of_sales: ['day', 'week', 'month', 'document'],
  purchases: ['due_date', 'day', 'week', 'month', 'document'],
  collections: ['day', 'week', 'month', 'document'],
  vendor_payments: ['payment', 'day', 'week', 'month', 'document'],
  cash_outflows: ['day', 'week', 'month', 'document'],
};

export const DEFAULT_RULES: LedgerRule[] = [
  { key: 'sales', enabled: true, entry_type: 'journal', grouping: 'day', detail: 'document', concept: 'VENTAS DEL {fecha}' },
  { key: 'credit_notes', enabled: true, entry_type: 'journal', grouping: 'day', detail: 'document', concept: 'NOTAS DE CRÉDITO DEL {fecha}' },
  { key: 'cost_of_sales', enabled: true, entry_type: 'journal', grouping: 'day', detail: 'summary', concept: 'COSTO DE VENTAS DEL {fecha}' },
  { key: 'purchases', enabled: true, entry_type: 'journal', grouping: 'due_date', detail: 'document', concept: 'PASIVO PAGO AL {vencimiento}' },
  { key: 'collections', enabled: true, entry_type: 'income', grouping: 'day', detail: 'document', concept: 'COBRANZA DEL {fecha}' },
  { key: 'vendor_payments', enabled: true, entry_type: 'expense', grouping: 'payment', detail: 'document', concept: '{nombre}' },
  { key: 'cash_outflows', enabled: true, entry_type: 'expense', grouping: 'day', detail: 'document', concept: 'SALIDAS DE CAJA DEL {fecha}' },
];

export interface BaseAccount {
  code: string;
  name: string;
  type: LedgerAccountType;
  nature: LedgerNature;
  sat: string;
  section?: StatementSection;
  /** Conceptos de las reglas que usan esta cuenta al iniciar. */
  concepts?: LedgerConcept[];
}

/**
 * Catálogo inicial con la numeración del código agrupador del SAT. Las cuentas de 3 dígitos agrupan;
 * las de 6 reciben movimientos. Cada empresa lo ajusta a sus códigos.
 */
export const BASE_CHART: BaseAccount[] = [
  { code: '101', name: 'Caja', type: 'asset', nature: 'debit', sat: '101' },
  { code: '101-001', name: 'Caja y efectivo', type: 'asset', nature: 'debit', sat: '101.01', concepts: ['cash'] },
  { code: '102', name: 'Bancos', type: 'asset', nature: 'debit', sat: '102' },
  { code: '102-001', name: 'Bancos nacionales', type: 'asset', nature: 'debit', sat: '102.01', concepts: ['bank_transfer', 'bank_card', 'bank_check'] },
  { code: '105', name: 'Clientes', type: 'asset', nature: 'debit', sat: '105' },
  { code: '105-001', name: 'Clientes nacionales', type: 'asset', nature: 'debit', sat: '105.01', concepts: ['customers'] },
  { code: '107', name: 'Deudores diversos', type: 'asset', nature: 'debit', sat: '107' },
  { code: '107-001', name: 'Vales y gastos por comprobar', type: 'asset', nature: 'debit', sat: '107.05', concepts: ['cash_voucher'] },
  { code: '113', name: 'Impuestos a favor', type: 'asset', nature: 'debit', sat: '113' },
  { code: '113-001', name: 'IVA a favor', type: 'asset', nature: 'debit', sat: '113.01' },
  { code: '114', name: 'Pagos provisionales', type: 'asset', nature: 'debit', sat: '114' },
  { code: '114-001', name: 'Pagos provisionales de ISR', type: 'asset', nature: 'debit', sat: '114.01' },
  { code: '115', name: 'Inventario', type: 'asset', nature: 'debit', sat: '115' },
  { code: '115-001', name: 'Inventario de mercancías', type: 'asset', nature: 'debit', sat: '115.01', concepts: ['inventory'] },
  { code: '118', name: 'Impuestos acreditables pagados', type: 'asset', nature: 'debit', sat: '118' },
  { code: '118-001', name: 'IVA acreditable pagado', type: 'asset', nature: 'debit', sat: '118.01', concepts: ['input_vat_paid'] },
  { code: '118-003', name: 'IEPS acreditable pagado', type: 'asset', nature: 'debit', sat: '118.03', concepts: ['input_ieps_paid'] },
  { code: '119', name: 'Impuestos acreditables por pagar', type: 'asset', nature: 'debit', sat: '119' },
  { code: '119-001', name: 'IVA pendiente de pago', type: 'asset', nature: 'debit', sat: '119.01', concepts: ['input_vat_pending'] },
  { code: '119-003', name: 'IEPS pendiente de pago', type: 'asset', nature: 'debit', sat: '119.03', concepts: ['input_ieps_pending'] },
  { code: '120', name: 'Anticipo a proveedores', type: 'asset', nature: 'debit', sat: '120' },
  { code: '120-001', name: 'Anticipo a proveedores', type: 'asset', nature: 'debit', sat: '120.01' },
  { code: '153', name: 'Maquinaria y equipo', type: 'asset', nature: 'debit', sat: '153' },
  { code: '153-001', name: 'Maquinaria y equipo', type: 'asset', nature: 'debit', sat: '153' },
  { code: '154', name: 'Equipo de transporte', type: 'asset', nature: 'debit', sat: '154' },
  { code: '154-001', name: 'Vehículos de reparto', type: 'asset', nature: 'debit', sat: '154' },
  { code: '155', name: 'Mobiliario y equipo de oficina', type: 'asset', nature: 'debit', sat: '155' },
  { code: '155-001', name: 'Mobiliario y equipo de oficina', type: 'asset', nature: 'debit', sat: '155' },
  { code: '156', name: 'Equipo de cómputo', type: 'asset', nature: 'debit', sat: '156' },
  { code: '156-001', name: 'Equipo de cómputo', type: 'asset', nature: 'debit', sat: '156' },
  { code: '171', name: 'Depreciación acumulada', type: 'asset', nature: 'credit', sat: '171' },
  { code: '171-001', name: 'Depreciación acumulada de activo fijo', type: 'asset', nature: 'credit', sat: '171' },
  { code: '201', name: 'Proveedores', type: 'liability', nature: 'credit', sat: '201' },
  { code: '201-001', name: 'Proveedores nacionales', type: 'liability', nature: 'credit', sat: '201.01', concepts: ['vendors'] },
  { code: '205', name: 'Acreedores diversos', type: 'liability', nature: 'credit', sat: '205' },
  { code: '205-001', name: 'Acreedores por gastos de importación', type: 'liability', nature: 'credit', sat: '205.06', concepts: ['import_payables'] },
  { code: '206', name: 'Anticipos de clientes', type: 'liability', nature: 'credit', sat: '206' },
  { code: '206-001', name: 'Anticipos de clientes', type: 'liability', nature: 'credit', sat: '206.01', concepts: ['customer_advances'] },
  { code: '208', name: 'Impuestos trasladados cobrados', type: 'liability', nature: 'credit', sat: '208' },
  { code: '208-001', name: 'IVA trasladado cobrado', type: 'liability', nature: 'credit', sat: '208.01', concepts: ['output_vat_collected'] },
  { code: '208-002', name: 'IEPS trasladado cobrado', type: 'liability', nature: 'credit', sat: '208.02', concepts: ['output_ieps_collected'] },
  { code: '209', name: 'Impuestos trasladados no cobrados', type: 'liability', nature: 'credit', sat: '209' },
  { code: '209-001', name: 'IVA trasladado no cobrado', type: 'liability', nature: 'credit', sat: '209.01', concepts: ['output_vat_pending'] },
  { code: '209-002', name: 'IEPS trasladado no cobrado', type: 'liability', nature: 'credit', sat: '209.02', concepts: ['output_ieps_pending'] },
  { code: '210', name: 'Sueldos por pagar', type: 'liability', nature: 'credit', sat: '210' },
  { code: '210-001', name: 'Sueldos y salarios por pagar', type: 'liability', nature: 'credit', sat: '210' },
  { code: '211', name: 'Seguridad social por pagar', type: 'liability', nature: 'credit', sat: '211' },
  { code: '211-001', name: 'IMSS e Infonavit por pagar', type: 'liability', nature: 'credit', sat: '211' },
  { code: '213', name: 'Impuestos por pagar', type: 'liability', nature: 'credit', sat: '213' },
  { code: '213-001', name: 'IVA por pagar', type: 'liability', nature: 'credit', sat: '213.01' },
  { code: '213-003', name: 'ISR por pagar', type: 'liability', nature: 'credit', sat: '213.03' },
  { code: '216', name: 'Impuestos retenidos', type: 'liability', nature: 'credit', sat: '216' },
  { code: '216-001', name: 'ISR retenido por sueldos', type: 'liability', nature: 'credit', sat: '216.01' },
  { code: '252', name: 'Cuentas por pagar a largo plazo', type: 'liability', nature: 'credit', sat: '252' },
  { code: '252-001', name: 'Créditos bancarios a largo plazo', type: 'liability', nature: 'credit', sat: '252' },
  { code: '301', name: 'Capital social', type: 'equity', nature: 'credit', sat: '301' },
  { code: '301-001', name: 'Capital fijo', type: 'equity', nature: 'credit', sat: '301.01' },
  { code: '304', name: 'Resultado de ejercicios anteriores', type: 'equity', nature: 'credit', sat: '304' },
  { code: '304-001', name: 'Utilidad de ejercicios anteriores', type: 'equity', nature: 'credit', sat: '304.01' },
  { code: '401', name: 'Ventas', type: 'income', nature: 'credit', sat: '401', section: 'revenue' },
  { code: '401-016', name: 'Ventas tasa 16%', type: 'income', nature: 'credit', sat: '401', section: 'revenue', concepts: ['sales_16'] },
  { code: '401-008', name: 'Ventas tasa 8%', type: 'income', nature: 'credit', sat: '401', section: 'revenue', concepts: ['sales_8'] },
  { code: '401-000', name: 'Ventas tasa 0%', type: 'income', nature: 'credit', sat: '401', section: 'revenue', concepts: ['sales_0'] },
  { code: '402', name: 'Devoluciones y descuentos sobre ventas', type: 'income', nature: 'debit', sat: '402', section: 'returns' },
  { code: '402-001', name: 'Notas de crédito', type: 'income', nature: 'debit', sat: '402.01', section: 'returns', concepts: ['sales_returns'] },
  { code: '501', name: 'Costo de ventas', type: 'cost', nature: 'debit', sat: '501', section: 'cost' },
  { code: '501-001', name: 'Costo de ventas', type: 'cost', nature: 'debit', sat: '501.01', section: 'cost', concepts: ['cost_of_sales'] },
  { code: '502', name: 'Compras', type: 'cost', nature: 'debit', sat: '502', section: 'cost' },
  { code: '502-016', name: 'Compras tasa 16%', type: 'cost', nature: 'debit', sat: '502.01', section: 'cost', concepts: ['purchases_16'] },
  { code: '502-008', name: 'Compras tasa 8%', type: 'cost', nature: 'debit', sat: '502.01', section: 'cost', concepts: ['purchases_8'] },
  { code: '502-000', name: 'Compras tasa 0%', type: 'cost', nature: 'debit', sat: '502.01', section: 'cost', concepts: ['purchases_0'] },
  { code: '502-900', name: 'Gastos de importación', type: 'cost', nature: 'debit', sat: '502', section: 'cost', concepts: ['import_costs'] },
  { code: '601', name: 'Gastos generales', type: 'expense', nature: 'debit', sat: '601', section: 'operating_expenses' },
  { code: '601-001', name: 'Sueldos y salarios', type: 'expense', nature: 'debit', sat: '601.01', section: 'operating_expenses' },
  { code: '601-045', name: 'Renta', type: 'expense', nature: 'debit', sat: '601', section: 'operating_expenses' },
  { code: '601-048', name: 'Combustibles', type: 'expense', nature: 'debit', sat: '601', section: 'operating_expenses' },
  { code: '601-050', name: 'Luz, agua y teléfono', type: 'expense', nature: 'debit', sat: '601', section: 'operating_expenses' },
  { code: '601-084', name: 'Otros gastos generales', type: 'expense', nature: 'debit', sat: '601', section: 'operating_expenses', concepts: ['cash_expense'] },
  { code: '601-026', name: 'Cuotas al IMSS e Infonavit', type: 'expense', nature: 'debit', sat: '601', section: 'operating_expenses' },
  { code: '601-055', name: 'Mantenimiento de vehículos', type: 'expense', nature: 'debit', sat: '601', section: 'operating_expenses' },
  { code: '613', name: 'Depreciación contable', type: 'expense', nature: 'debit', sat: '613', section: 'operating_expenses' },
  { code: '613-001', name: 'Depreciación del ejercicio', type: 'expense', nature: 'debit', sat: '613', section: 'operating_expenses' },
  { code: '611', name: 'Impuesto sobre la renta', type: 'expense', nature: 'debit', sat: '611', section: 'income_tax' },
  { code: '611-001', name: 'Impuesto sobre la renta', type: 'expense', nature: 'debit', sat: '611.01', section: 'income_tax' },
  { code: '701', name: 'Gastos financieros', type: 'expense', nature: 'debit', sat: '701', section: 'financial_expenses' },
  { code: '701-001', name: 'Pérdida cambiaria', type: 'expense', nature: 'debit', sat: '701.01', section: 'financial_expenses', concepts: ['exchange_loss'] },
  { code: '701-010', name: 'Comisiones bancarias', type: 'expense', nature: 'debit', sat: '701.10', section: 'financial_expenses' },
  { code: '702', name: 'Productos financieros', type: 'income', nature: 'credit', sat: '702', section: 'financial_income' },
  { code: '702-001', name: 'Utilidad cambiaria', type: 'income', nature: 'credit', sat: '702.01', section: 'financial_income', concepts: ['exchange_gain'] },
  { code: '703', name: 'Otros gastos', type: 'expense', nature: 'debit', sat: '703', section: 'other_expenses' },
  { code: '703-001', name: 'Diferencias por redondeo', type: 'expense', nature: 'debit', sat: '703', section: 'other_expenses', concepts: ['rounding'] },
  { code: '704', name: 'Otros productos', type: 'income', nature: 'credit', sat: '704', section: 'other_income' },
  { code: '704-001', name: 'Otros ingresos', type: 'income', nature: 'credit', sat: '704', section: 'other_income' },
];

export const ENTRY_TYPE_LABELS: Record<LedgerEntryType, string> = {
  journal: 'Diario',
  income: 'Ingresos',
  expense: 'Egresos',
};
