import {
  buildPaymentReminderCaption,
  buildPaymentReminderGroups,
  normalizeReminderConfig,
  paymentReminderEmailHtml,
  renderReminderTemplate,
  ReminderContractInput,
} from './payment-reminder.util';

const TODAY = new Date(2026, 11, 2); // 2 de diciembre de 2026

function contract(overrides: Partial<ReminderContractInput> = {}): ReminderContractInput {
  return {
    id: 'c1',
    contract_number: 'CONT-2-16',
    status: 'activo',
    currency: 'USD',
    interest_rate: 0.1, // 10 %
    payment_due_day: 6, // días de gracia
    fiscal_configuration_id: null,
    lot: 'lote 1, manzana 6',
    customer: { id: 7, name: 'Ana', lastname: 'López', phone: '6641234567', phone_code: '52', email: 'ana@example.com' },
    installments: [
      // 27 días de atraso → con interés (10 % de 250).
      { id: 'p3', kind: 'payment', payment_number: 3, amount: 250, amount_pending: 250, status: 'pendiente', due_date: '2026-11-05' },
      // Parcial, 3 días: dentro de la gracia → sin interés.
      { id: 'p4', kind: 'payment', payment_number: 4, amount: 250, amount_pending: 100, status: 'parcial', due_date: '2026-11-29' },
      // Vence hoy: aún no está vencido.
      { id: 'p5', kind: 'payment', payment_number: 5, amount: 250, amount_pending: 250, status: 'pendiente', due_date: '2026-12-02' },
      // Pagado: no cuenta.
      { id: 'p2', kind: 'payment', payment_number: 2, amount: 250, amount_pending: 0, status: 'pagado', due_date: '2026-10-05' },
      // Enganche vencido: sin interés.
      { id: 'd1', kind: 'downpayment', payment_number: 1, amount: 500, amount_pending: 500, status: 'pendiente', due_date: '2026-11-20' },
    ],
    ...overrides,
  };
}

describe('payment-reminder.util', () => {
  const config = normalizeReminderConfig(null);

  it('agrupa por contrato, calcula días, interés y total', () => {
    const [group] = buildPaymentReminderGroups([contract()], config, TODAY);
    expect(group.items.map((item) => item.id)).toEqual(['d1', 'p3', 'p4']);
    const p3 = group.items.find((item) => item.id === 'p3')!;
    expect(p3.days_overdue).toBe(27);
    expect(p3.interest).toBe(25);
    expect(group.items.find((item) => item.id === 'p4')!.interest).toBe(0);
    expect(group.items.find((item) => item.id === 'd1')!.interest).toBe(0);
    expect(group.pending_total).toBe(850);
    expect(group.interest_total).toBe(25);
    expect(group.total_due).toBe(875);
    expect(group.max_days_overdue).toBe(27);
    expect(group.phone).toBe('526641234567');
    expect(group.email).toBe('ana@example.com');
  });

  it('respeta interés manual o condonado', () => {
    const base = contract();
    base.installments[0] = { ...base.installments[0], late_interest_amount: 10 };
    expect(buildPaymentReminderGroups([base], config, TODAY)[0].interest_total).toBe(10);
    base.installments[0] = { ...base.installments[0], late_interest_waived: true };
    expect(buildPaymentReminderGroups([base], config, TODAY)[0].interest_total).toBe(0);
  });

  it('filtra por tipo de cuota y días mínimos', () => {
    const onlyPayments = normalizeReminderConfig({ kinds: ['payment'], min_days_overdue: 5 });
    const [group] = buildPaymentReminderGroups([contract()], onlyPayments, TODAY);
    expect(group.items.map((item) => item.id)).toEqual(['p3']);
  });

  it('excluye contratos cancelados o completados y sin cliente', () => {
    expect(buildPaymentReminderGroups([contract({ status: 'cancelado' })], config, TODAY)).toHaveLength(0);
    expect(buildPaymentReminderGroups([contract({ status: 'completado' })], config, TODAY)).toHaveLength(0);
    expect(buildPaymentReminderGroups([contract({ customer: null })], config, TODAY)).toHaveLength(0);
  });

  it('mensaje sugerido con total e interés', () => {
    const [group] = buildPaymentReminderGroups([contract()], config, TODAY);
    const caption = buildPaymentReminderCaption(group);
    expect(caption).toContain('Hola Ana, 👋');
    expect(caption).toContain('tienes 3 pagos vencidos del contrato CONT-2-16 (lote 1, manzana 6).');
    expect(caption).toContain('Total a pagar hoy: *$875.00 USD* (incluye $25.00 USD de interés).');
    expect(caption).toContain('Si ya pagaste, ignora este mensaje.');
    expect(caption).not.toMatch(/tenant/i);
  });

  it('sin interés, sin lote y sin nombre: quita los paréntesis vacíos', () => {
    const [group] = buildPaymentReminderGroups(
      [contract({ lot: '', customer: { id: 7, name: '' }, interest_rate: 0 })],
      normalizeReminderConfig({ kinds: ['payment'], min_days_overdue: 20 }),
      TODAY,
    );
    const caption = buildPaymentReminderCaption(group);
    expect(caption.startsWith('Hola, 👋')).toBe(true);
    expect(caption).toContain('tienes 1 pago vencido del contrato CONT-2-16.');
    expect(caption).toContain('Total a pagar hoy: *$250.00 USD*.');
    expect(caption).not.toContain('()');
    expect(caption).not.toContain('incluye');
  });

  it('plantilla propia con variables', () => {
    expect(renderReminderTemplate('Hola {NOMBRE}: debes {total} {otra}', { nombre: 'Ana', total: '$1 USD' })).toBe(
      'Hola Ana: debes $1 USD {otra}',
    );
  });

  it('correo: escapa HTML, negritas y la imagen en línea', () => {
    const html = paymentReminderEmailHtml('Hola <b>\n*Total*', 'payment-reminder');
    expect(html).toContain('Hola &lt;b&gt;<br><strong>Total</strong>');
    expect(html).toContain('cid:payment-reminder');
  });
});
