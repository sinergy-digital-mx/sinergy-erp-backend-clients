import { hasUsdSalePrice, normalizeSalePriceCurrency, toMxnSalePrice } from './sale-price-currency.util';

describe('sale-price-currency.util', () => {
  it('deja igual un precio en pesos', () => {
    expect(toMxnSalePrice({ price: '212.89', total: '246.95', currency: 'MXN' }, 18.4)).toEqual({
      price: 212.89,
      total: 246.95,
      currency: 'MXN',
      original_price: null,
      exchange_rate: null,
    });
  });

  it('convierte USD a pesos con el T.C. y recalcula el total con impuestos', () => {
    const result = toMxnSalePrice(
      { price: '11.5741', iva_percentage: '16.00', ieps_percentage: '0.00', currency: 'USD' },
      18.4,
    );
    expect(result).toEqual({
      price: 212.96,
      total: 247.03,
      currency: 'USD',
      original_price: 11.5741,
      exchange_rate: 18.4,
    });
  });

  it('no vende un precio en USD si no hay tipo de cambio', () => {
    expect(toMxnSalePrice({ price: 10, currency: 'USD' }, null)).toBeNull();
    expect(toMxnSalePrice({ price: 10, currency: 'USD' }, 0)).toBeNull();
  });

  it('trata cualquier otra moneda o vacío como pesos', () => {
    expect(normalizeSalePriceCurrency(null)).toBe('MXN');
    expect(normalizeSalePriceCurrency('usd')).toBe('USD');
    expect(hasUsdSalePrice([{ currency: 'MXN' }, {}])).toBe(false);
    expect(hasUsdSalePrice([{ currency: 'MXN' }, { currency: 'USD' }])).toBe(true);
  });
});
