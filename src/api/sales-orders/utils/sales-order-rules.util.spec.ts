import { defaultSalesOrderRules, normalizeSalesOrderRules, readSalesOrderRules } from './sales-order-rules.util';

describe('sales-order-rules', () => {
  it('sin nada guardado queda como siempre', () => {
    expect(readSalesOrderRules(undefined)).toEqual(defaultSalesOrderRules());
    expect(readSalesOrderRules({ notes: { visible: true } })).toEqual(defaultSalesOrderRules());
    expect(defaultSalesOrderRules()).toMatchObject({
      list_branch: true,
      list_scope: true,
      min_order_amount: null,
      allow_zero_quantity: false,
      full_edit: false,
    });
  });

  it('solo acepta interruptores de verdad y descarta lo desconocido', () => {
    const rules = normalizeSalesOrderRules({ allow_zero_quantity: 'true', full_edit: true, other: 1 });
    expect(rules.allow_zero_quantity).toBe(false);
    expect(rules.full_edit).toBe(true);
    expect(rules).not.toHaveProperty('other');
  });

  it('el mínimo solo cuenta si es mayor a cero', () => {
    expect(normalizeSalesOrderRules({ min_order_amount: 0 }).min_order_amount).toBeNull();
    expect(normalizeSalesOrderRules({ min_order_amount: -5 }).min_order_amount).toBeNull();
    expect(normalizeSalesOrderRules({ min_order_amount: '2000' }).min_order_amount).toBe(2000);
  });

  it('el grupo necesita id', () => {
    expect(normalizeSalesOrderRules({ notify_group: { name: 'Almacén' } }).notify_group).toBeNull();
    expect(normalizeSalesOrderRules({ notify_group: { id: '1@g.us', name: 'Almacén' } }).notify_group).toEqual({
      id: '1@g.us',
      name: 'Almacén',
    });
  });
});
