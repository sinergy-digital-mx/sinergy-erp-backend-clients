import { BadRequestException } from '@nestjs/common';
import { ProductItemKind } from '../../../entities/products/product-item-kind.enum';
import { SalesOrderSaleScope } from '../../../entities/sales-orders/sales-order-sale-scope.enum';

/** ¿Alguna línea lleva flete? (submódulo Flete de Productos) */
export function hasFreightLines(lines: Array<{ freight_list_id?: string | null }> | undefined): boolean {
  return !!lines?.some((line) => !!line.freight_list_id);
}

export function resolveSaleScope(
  saleScope: SalesOrderSaleScope | string | undefined,
  isPosSale: boolean,
  withFreight = false,
): SalesOrderSaleScope {
  if (isPosSale) {
    // Con flete la venta lleva productos y el servicio FLETE.
    return withFreight ? SalesOrderSaleScope.Combined : SalesOrderSaleScope.Inventory;
  }
  if (saleScope === SalesOrderSaleScope.Services) {
    return SalesOrderSaleScope.Services;
  }
  if (saleScope === SalesOrderSaleScope.Combined) {
    return SalesOrderSaleScope.Combined;
  }
  return SalesOrderSaleScope.Inventory;
}

export function assertItemKindMatchesSaleScope(
  saleScope: SalesOrderSaleScope,
  itemKind: ProductItemKind,
): void {
  if (saleScope === SalesOrderSaleScope.Inventory && itemKind !== ProductItemKind.Goods) {
    throw new BadRequestException(
      'El modo Inventario solo admite productos. Quita los servicios o cambia el tipo de orden.',
    );
  }
  if (saleScope === SalesOrderSaleScope.Services && itemKind !== ProductItemKind.Service) {
    throw new BadRequestException(
      'El modo Servicios solo admite servicios. Quita los productos o cambia el tipo de orden.',
    );
  }
}
