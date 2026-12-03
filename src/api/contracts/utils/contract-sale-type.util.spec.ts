import { computeMonthlyPayment } from '../contract-financial.util';
import {
  contractSaleTypeHint,
  contractSaleTypeLabel,
  isCashContract,
  resolveContractSaleKind,
} from './contract-sale-type.util';

describe('contract sale type', () => {
  it('marca contado solo cuando sale_type es cash', () => {
    expect(isCashContract({ sale_type: 'cash', down_payment_financed: true })).toBe(true);
    expect(isCashContract({ sale_type: 'financed' })).toBe(false);
    expect(isCashContract({})).toBe(false);
  });

  it('clasifica en Pago de contado, Contado en parcialidades y Financiamiento', () => {
    expect(resolveContractSaleKind({ sale_type: 'cash', down_payment_financed: false })).toBe('cash');
    expect(resolveContractSaleKind({ sale_type: 'cash' })).toBe('cash');
    expect(resolveContractSaleKind({ sale_type: 'cash', down_payment_financed: true })).toBe(
      'cash_installments',
    );
    expect(resolveContractSaleKind({ sale_type: 'cash', down_payment_financed: 1 })).toBe(
      'cash_installments',
    );
    expect(
      resolveContractSaleKind({ sale_type: 'financed', down_payment_financed: true }),
    ).toBe('financing');
    expect(
      resolveContractSaleKind({ sale_type: 'financed', down_payment_financed: false }),
    ).toBe('financing');
    expect(resolveContractSaleKind({})).toBe('financing');
  });

  it('etiqueta con los tres nombres', () => {
    expect(contractSaleTypeLabel({ sale_type: 'cash' })).toBe('Pago de contado');
    expect(contractSaleTypeLabel({ sale_type: 'cash', down_payment_financed: true })).toBe(
      'Contado en parcialidades',
    );
    expect(
      contractSaleTypeLabel({ sale_type: 'financed', down_payment_financed: true }),
    ).toBe('Financiamiento');
    expect(contractSaleTypeLabel({ sale_type: 'financed' })).toBe('Financiamiento');
    expect(contractSaleTypeHint({ sale_type: 'cash', down_payment_financed: true })).toContain(
      'Enganche en pagos',
    );
  });

  it('un contado no calcula mensualidad aunque tenga meses guardados', () => {
    expect(
      computeMonthlyPayment(
        36000,
        {
          sale_type: 'cash',
          down_payment: 0,
          down_payment_target: null,
          down_payment_financed: false,
          total_price: 36000,
          payment_months: 1,
          status: 'activo',
        },
        1,
      ),
    ).toBe(0);
  });
});
