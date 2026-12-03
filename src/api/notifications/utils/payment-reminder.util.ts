import { resolveStoredContractCurrency } from '../../contracts/contract-currency.util';
import {
  isOpenPaymentStatus,
  roundPaymentMoney,
} from '../../contracts/utils/contract-payment-settlement.util';
import {
  countDaysPastDue,
  resolveLateInterest,
  resolveLateInterestConfig,
} from '../../contracts/utils/late-interest.util';
import {
  customerFirstName,
  customerWhatsappPhone,
} from '../../contracts/contract-payments/payment-receipt-whatsapp.util';
import {
  DEFAULT_PAYMENT_REMINDER_CONFIG,
  PAYMENT_REMINDER_KINDS,
  PaymentReminderConfig,
  PaymentReminderKind,
} from '../notifications.constants';

/** Cuota tal como sale de contract_payments / contract_downpayment_payments. */
export interface ReminderInstallmentInput {
  id: string;
  kind: PaymentReminderKind;
  payment_number: string | number;
  amount: number | string;
  amount_pending: number | string;
  status: string;
  due_date: Date | string | null;
  late_interest_amount?: number | string | null;
  late_interest_waived?: boolean | number | null;
}

export interface ReminderCustomerInput {
  id: number;
  name?: string | null;
  lastname?: string | null;
  email?: string | null;
  additional_email?: string | null;
  phone?: string | null;
  phone_code?: string | null;
  additional_phone?: string | null;
  additional_phone_code?: string | null;
}

export interface ReminderContractInput {
  id: string;
  contract_number: string;
  status: string;
  currency?: string | null;
  interest_rate?: number | string | null;
  payment_due_day?: number | string | null;
  fiscal_configuration_id?: string | null;
  lot?: string | null;
  customer: ReminderCustomerInput | null;
  installments: ReminderInstallmentInput[];
}

export interface PaymentReminderItem {
  id: string;
  kind: PaymentReminderKind;
  payment_number: string;
  due_date: string;
  days_overdue: number;
  pending: number;
  interest: number;
  total: number;
}

export interface PaymentReminderGroup {
  contract_id: string;
  contract_number: string;
  fiscal_configuration_id: string | null;
  currency: string;
  lot: string;
  customer_id: number;
  customer_name: string;
  first_name: string;
  phone: string;
  email: string;
  items: PaymentReminderItem[];
  pending_total: number;
  interest_total: number;
  total_due: number;
  max_days_overdue: number;
}

/** Contratos que ya no se cobran. */
const CLOSED_CONTRACT_STATUSES = ['cancelado', 'completado'];

export function isContractRemindable(status?: string | null): boolean {
  return !CLOSED_CONTRACT_STATUSES.includes(String(status ?? '').toLowerCase().trim());
}

/** Configuración del recordatorio con valores seguros. */
export function normalizeReminderConfig(raw?: Partial<PaymentReminderConfig> | null): PaymentReminderConfig {
  const kinds = Array.isArray(raw?.kinds)
    ? (raw!.kinds.filter((kind) => PAYMENT_REMINDER_KINDS.includes(kind)) as PaymentReminderKind[])
    : [];
  const minDays = Math.floor(Number(raw?.min_days_overdue));
  const repeat = Math.floor(Number(raw?.repeat_every_days));
  return {
    kinds: kinds.length ? [...new Set(kinds)] : [...DEFAULT_PAYMENT_REMINDER_CONFIG.kinds],
    min_days_overdue: Number.isFinite(minDays) && minDays >= 1 ? Math.min(minDays, 365) : 1,
    repeat_every_days: Number.isFinite(repeat) && repeat >= 1 ? Math.min(repeat, 90) : 1,
  };
}

function dateKey(value: Date | string | null): string {
  if (!value) return '';
  if (typeof value === 'string') return value.slice(0, 10);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
}

function customerEmail(customer: ReminderCustomerInput | null): string {
  const candidates = [customer?.email, customer?.additional_email];
  for (const value of candidates) {
    const email = String(value ?? '').trim();
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return email;
  }
  return '';
}

/**
 * Agrupa las cuotas vencidas por cliente y contrato. Solo pendientes/parciales con
 * al menos `min_days_overdue` días de atraso; el interés moratorio usa la misma
 * lógica que el detalle del contrato (tasa, días de gracia, ajuste manual o condonado).
 * El enganche en pagos no genera interés.
 */
export function buildPaymentReminderGroups(
  contracts: ReminderContractInput[],
  config: PaymentReminderConfig,
  today: Date = new Date(),
): PaymentReminderGroup[] {
  const kinds = new Set(config.kinds);
  const minDays = Math.max(1, config.min_days_overdue || 1);
  const groups: PaymentReminderGroup[] = [];

  for (const contract of contracts) {
    if (!contract.customer || !isContractRemindable(contract.status)) continue;
    const interestConfig = resolveLateInterestConfig(contract);
    const items: PaymentReminderItem[] = [];

    for (const row of contract.installments) {
      if (!kinds.has(row.kind) || !isOpenPaymentStatus(row.status)) continue;
      const days = countDaysPastDue(row.due_date, today);
      if (days < minDays) continue;
      const amount = Number(row.amount) || 0;
      const rawPending = Number(row.amount_pending);
      const pending = roundPaymentMoney(
        Number.isFinite(rawPending) && (rawPending > 0 || row.status === 'parcial') ? rawPending : amount,
      );
      if (pending <= 0) continue;
      const interest =
        row.kind === 'payment'
          ? resolveLateInterest(
              {
                amount,
                status: row.status,
                due_date: row.due_date,
                late_interest_amount: row.late_interest_amount ?? null,
                late_interest_waived: !!row.late_interest_waived,
              },
              interestConfig,
              today,
            ).late_interest_amount
          : 0;
      items.push({
        id: row.id,
        kind: row.kind,
        payment_number: String(row.payment_number ?? ''),
        due_date: dateKey(row.due_date),
        days_overdue: days,
        pending,
        interest: roundPaymentMoney(interest),
        total: roundPaymentMoney(pending + interest),
      });
    }
    if (!items.length) continue;

    // Primero el enganche y luego las mensualidades, cada uno del más viejo al más nuevo.
    items.sort((a, b) =>
      a.kind !== b.kind ? (a.kind === 'downpayment' ? -1 : 1) : a.due_date.localeCompare(b.due_date),
    );
    const customer = contract.customer;
    const fullName = [customer.name, customer.lastname].filter(Boolean).join(' ').trim();
    const pendingTotal = roundPaymentMoney(items.reduce((sum, item) => sum + item.pending, 0));
    const interestTotal = roundPaymentMoney(items.reduce((sum, item) => sum + item.interest, 0));
    groups.push({
      contract_id: contract.id,
      contract_number: contract.contract_number || '',
      fiscal_configuration_id: contract.fiscal_configuration_id ?? null,
      currency: resolveStoredContractCurrency(contract.currency),
      lot: String(contract.lot ?? '').trim(),
      customer_id: customer.id,
      customer_name: fullName || 'Cliente',
      first_name: customerFirstName(customer.name),
      phone: customerWhatsappPhone(customer),
      email: customerEmail(customer),
      items,
      pending_total: pendingTotal,
      interest_total: interestTotal,
      total_due: roundPaymentMoney(pendingTotal + interestTotal),
      max_days_overdue: Math.max(...items.map((item) => item.days_overdue)),
    });
  }
  return groups.sort((a, b) => a.customer_name.localeCompare(b.customer_name, 'es'));
}

export function formatReminderMoney(amount: number, currency: string): string {
  const formatted = Number(amount || 0).toLocaleString('es-MX', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `$${formatted} ${currency}`;
}

const MONTHS = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

/** '2026-11-05' → '5 de noviembre de 2026'. */
export function formatReminderDate(key: string): string {
  const [y, m, d] = String(key ?? '').slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return '—';
  return `${d} de ${MONTHS[m - 1]} de ${y}`;
}

/** "Pago #3" / "Enganche #2". */
export function reminderItemLabel(item: Pick<PaymentReminderItem, 'kind' | 'payment_number'>): string {
  const label = item.kind === 'downpayment' ? 'Enganche' : 'Pago';
  return item.payment_number ? `${label} #${item.payment_number}` : label;
}

/** "1 pago vencido" / "3 pagos vencidos". */
export function overdueCountLabel(count: number): string {
  return count === 1 ? '1 pago vencido' : `${count} pagos vencidos`;
}

/**
 * Mensaje sugerido. Variables: {nombre}, {pagos}, {contrato}, {lote}, {total}, {interes}.
 * Un paréntesis cuya variable queda vacía se quita completo (sin lote o sin interés).
 */
export const DEFAULT_PAYMENT_REMINDER_TEMPLATE = [
  'Hola {nombre}, 👋',
  'Te recordamos que tienes {pagos} del contrato {contrato} ({lote}).',
  '',
  'Total a pagar hoy: *{total}* (incluye {interes} de interés).',
  '',
  'Si ya pagaste, ignora este mensaje. ¡Gracias!',
].join('\n');

export const PAYMENT_REMINDER_TEMPLATE_VARIABLES = [
  { key: '{nombre}', label: 'Nombre del cliente' },
  { key: '{pagos}', label: '"2 pagos vencidos"' },
  { key: '{contrato}', label: 'Número de contrato' },
  { key: '{lote}', label: 'Lote y manzana' },
  { key: '{total}', label: 'Total a pagar hoy' },
  { key: '{interes}', label: 'Interés moratorio' },
] as const;

export function reminderTemplateValues(group: PaymentReminderGroup): Record<string, string> {
  return {
    nombre: group.first_name,
    pagos: overdueCountLabel(group.items.length),
    contrato: group.contract_number,
    lote: group.lot,
    total: formatReminderMoney(group.total_due, group.currency),
    interes: group.interest_total > 0 ? formatReminderMoney(group.interest_total, group.currency) : '',
  };
}

export function renderReminderTemplate(template: string, values: Record<string, string>): string {
  const valueOf = (key: string) => String(values[key.toLowerCase()] ?? '').trim();
  // 1) Paréntesis con alguna variable vacía → se quitan (con el espacio previo).
  let text = template.replace(/[ \t]?\(([^()]*)\)/g, (match, inner: string) => {
    const keys = [...inner.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
    return keys.length && keys.some((key) => !valueOf(key)) ? '' : match;
  });
  // 2) Variables.
  text = text.replace(/\{(\w+)\}/g, (match, key: string) =>
    key.toLowerCase() in values ? valueOf(key) : match,
  );
  // 3) "Hola , 👋" cuando no hay nombre.
  return text.replace(/Hola\s+,/g, 'Hola,').replace(/[ \t]+\n/g, '\n').trim();
}

/** Texto del recordatorio: plantilla de la regla o la sugerida. */
export function buildPaymentReminderCaption(group: PaymentReminderGroup, template?: string | null): string {
  const source = template?.trim() ? template : DEFAULT_PAYMENT_REMINDER_TEMPLATE;
  return renderReminderTemplate(source, reminderTemplateValues(group));
}

/** Asunto del correo. */
export function paymentReminderSubject(group: PaymentReminderGroup, organizationName?: string | null): string {
  const base = `Recordatorio de pago · ${group.contract_number || 'contrato'}`;
  return organizationName?.trim() ? `${base} · ${organizationName.trim()}` : base;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** HTML del correo: el mismo texto (con *negritas* de WhatsApp) y la imagen en línea. */
export function paymentReminderEmailHtml(caption: string, imageCid: string | null): string {
  const body = escapeHtml(caption)
    .replace(/\*([^*\n]+)\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br>');
  const image = imageCid
    ? `<p style="margin:20px 0 0"><img src="cid:${imageCid}" alt="Recordatorio de pago" style="max-width:100%;width:520px;border-radius:12px"></p>`
    : '';
  return `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#0f172a">${body}${image}</div>`;
}

/** Resumen que se guarda en notification_deliveries.payload. */
export function reminderPayloadSummary(group: PaymentReminderGroup) {
  return {
    customer_name: group.customer_name,
    contract_number: group.contract_number,
    currency: group.currency,
    total_due: group.total_due,
    pending_total: group.pending_total,
    interest_total: group.interest_total,
    max_days_overdue: group.max_days_overdue,
    items: group.items.map((item) => ({
      kind: item.kind,
      payment_number: item.payment_number,
      due_date: item.due_date,
      days_overdue: item.days_overdue,
      total: item.total,
      interest: item.interest,
    })),
  };
}
