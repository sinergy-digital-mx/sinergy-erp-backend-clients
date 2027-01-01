import { RESET_STEPS, resetSteps } from './organization-reset.plan';

describe('plan de borrado de datos de prueba', () => {
  it('toda condición queda limitada a la organización', () => {
    for (const step of RESET_STEPS) expect(step.where).toMatch(/tenant_id = \?/);
  });

  it('no toca catálogo, clientes, usuarios ni configuración', () => {
    const forbidden = /^(products?|product_.*|customers?|customer_addresses|customer_credits|vendors|users|rbac_.*|warehouses|billing_.*|fiscal_.*|trucks|pos_settings|pos_configurations|uom_.*)$/;
    expect(RESET_STEPS.filter((step) => forbidden.test(step.table))).toEqual([]);
  });

  it('las facturas solo se borran si son de prueba', () => {
    for (const step of RESET_STEPS.filter((item) => item.table.startsWith('electronic_invoice'))) {
      expect(step.where).toContain("LIKE '3000%'");
    }
  });

  it('sin la casilla, cotizaciones y cortes se quedan', () => {
    const tables = resetSteps(false).map((step) => step.table);
    expect(tables).not.toContain('inv_s_quotations');
    expect(tables).not.toContain('pos_daily_shifts');
    expect(tables).toContain('inv_s_sales_orders');
  });
});
