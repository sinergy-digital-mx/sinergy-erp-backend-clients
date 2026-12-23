import { ProductItemKind } from '../../../entities/products/product-item-kind.enum';
import { SalesOrderSaleScope } from '../../../entities/sales-orders/sales-order-sale-scope.enum';
import { assertItemKindMatchesSaleScope, hasFreightLines, resolveSaleScope } from './sale-scope.util';

describe('sale scope en punto de venta', () => {
  it('sin flete sigue siendo solo inventario', () => {
    const scope = resolveSaleScope(undefined, true, hasFreightLines([{}, { freight_list_id: null }]));
    expect(scope).toBe(SalesOrderSaleScope.Inventory);
    expect(() => assertItemKindMatchesSaleScope(scope, ProductItemKind.Service)).toThrow();
  });

  it('con flete acepta el producto y el servicio FLETE', () => {
    const scope = resolveSaleScope(undefined, true, hasFreightLines([{ freight_list_id: 'l' }]));
    expect(() => assertItemKindMatchesSaleScope(scope, ProductItemKind.Service)).not.toThrow();
    expect(() => assertItemKindMatchesSaleScope(scope, ProductItemKind.Goods)).not.toThrow();
  });
});
