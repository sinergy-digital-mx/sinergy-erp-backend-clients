import { Injectable, NotFoundException } from '@nestjs/common';
import { InventoryService } from '../../inventory/inventory.service';
import { CustomerProductService } from '../../customers/services/customer-product.service';
import { ProductService } from '../../products/product.service';
import { rowSaleUoms } from '../../products/utils/sale-uoms.util';
import { ProductItemKind } from '../../../entities/products/product-item-kind.enum';
import { SalesOrderSaleScope } from '../../../entities/sales-orders/sales-order-sale-scope.enum';
import { QuerySalesOrderProductsSummaryDto } from '../dto/query-sales-order-products-summary.dto';
import { PosSessionInventorySummaryResponseDto } from '../../inventory/dto/pos-session-inventory-summary-response.dto';

@Injectable()
export class SalesOrderProductsPickerService {
  constructor(
    private readonly inventoryService: InventoryService,
    private readonly productService: ProductService,
    private readonly customerProducts: CustomerProductService,
  ) {}

  /**
   * `includeOutOfStock`: cotizaciones ofrecen también mercancía sin stock (o que nunca ha
   * entrado a la sucursal). Primero lo que tiene existencia y después el resto del catálogo.
   */
  async getSummary(
    tenantId: string,
    query: QuerySalesOrderProductsSummaryDto,
    options?: { includeOutOfStock?: boolean },
  ): Promise<PosSessionInventorySummaryResponseDto> {
    if (query.only_customer_id) {
      const productIds = await this.customerProducts.productIds(tenantId, query.only_customer_id);
      if (!productIds.length) return this.emptySummary(query, query.limit ?? 40);
      query = { ...query, product_ids: productIds };
    }
    const summary = await this.findSummary(tenantId, query, options);
    if (summary.data?.length || !query.search?.trim() || (query.page ?? 1) > 1) {
      return this.withSaleUoms(tenantId, query, summary);
    }
    // Sin resultados: se intenta con las palabras corregidas («ruset» → «russet»).
    const fixed = await this.productService.correctSearch(tenantId, query.search);
    if (!fixed) return summary;
    return this.withSaleUoms(tenantId, query, await this.findSummary(tenantId, { ...query, search: fixed }, options));
  }

  /** Cada producto lleva todas sus unidades de venta (Pieza, Caja, Kilo…), no solo la del lote o la base. */
  private async withSaleUoms(
    tenantId: string,
    query: QuerySalesOrderProductsSummaryDto,
    summary: PosSessionInventorySummaryResponseDto,
  ): Promise<PosSessionInventorySummaryResponseDto> {
    const rows = summary.data ?? [];
    if (!rows.length) return summary;
    const uoms = await this.productService.loadSaleUoms(
      tenantId,
      Array.from(new Set(rows.map((row) => row.product_id))),
      query.fiscal_configuration_id ?? null,
      query.billing_branch_id ?? null,
    );
    return {
      ...summary,
      data: rows.map((row) => ({ ...row, uoms: rowSaleUoms(row, uoms.get(row.product_id) ?? []) })),
    };
  }

  private async findSummary(
    tenantId: string,
    query: QuerySalesOrderProductsSummaryDto,
    options?: { includeOutOfStock?: boolean },
  ): Promise<PosSessionInventorySummaryResponseDto> {
    const summary = await this.getStockSummary(tenantId, query, options);
    if (!options?.includeOutOfStock) return summary;
    const saleScope = query.sale_scope ?? SalesOrderSaleScope.Inventory;
    if (saleScope === SalesOrderSaleScope.Services) return summary;
    return this.appendCatalogGoods(tenantId, query, summary);
  }

  private async appendCatalogGoods(
    tenantId: string,
    query: QuerySalesOrderProductsSummaryDto,
    summary: PosSessionInventorySummaryResponseDto,
  ): Promise<PosSessionInventorySummaryResponseDto> {
    const limit = Math.min(query.limit && query.limit > 0 ? query.limit : 40, 100);
    const remaining = limit - (summary.data?.length ?? 0);
    if (remaining <= 0) return summary;
    const seenIds = Array.from(new Set((summary.data ?? []).map((row) => row.product_id)));
    const catalog = await this.productService.findCatalogSummary(
      tenantId,
      {
        search: query.search,
        page: 1,
        limit: remaining,
        billing_branch_id: query.billing_branch_id,
        fiscal_configuration_id: query.fiscal_configuration_id,
        exclude_product_ids: seenIds,
        product_ids: query.product_ids,
      },
      ProductItemKind.Goods,
    );
    const data = [...(summary.data ?? []), ...(catalog.data as any[])];
    return {
      ...summary,
      data,
      total: Math.max(summary.total ?? 0, data.length),
      totalPages: Math.max(summary.totalPages ?? 0, data.length ? 1 : 0),
    };
  }

  private async getStockSummary(
    tenantId: string,
    query: QuerySalesOrderProductsSummaryDto,
    options?: { includeOutOfStock?: boolean },
  ): Promise<PosSessionInventorySummaryResponseDto> {
    const saleScope = query.sale_scope ?? SalesOrderSaleScope.Inventory;

    if (saleScope === SalesOrderSaleScope.Services) {
      return this.productService.findServiceCatalogSummary(tenantId, query) as Promise<
        PosSessionInventorySummaryResponseDto
      >;
    }

    if (saleScope === SalesOrderSaleScope.Inventory) {
      try {
        const goods = await this.inventoryService.getBranchInventorySummary(
          tenantId,
          query.billing_branch_id,
          {
            fiscal_configuration_id: query.fiscal_configuration_id,
            search: query.search,
            only_available: true,
            product_ids: query.product_ids,
            page: query.page ?? 1,
            limit: query.limit ?? 40,
          },
        );
        return this.tagGoods(goods);
      } catch (error) {
        // Sucursal sin almacenes: la cotización aún puede ofrecer el catálogo.
        if (options?.includeOutOfStock && error instanceof NotFoundException) {
          return this.emptySummary(query, query.limit ?? 40);
        }
        throw error;
      }
    }

    return this.getCombinedSummary(tenantId, query);
  }

  private async getCombinedSummary(
    tenantId: string,
    query: QuerySalesOrderProductsSummaryDto,
  ): Promise<PosSessionInventorySummaryResponseDto> {
    const page = query.page && query.page > 0 ? query.page : 1;
    const limit = Math.min(query.limit && query.limit > 0 ? query.limit : 40, 100);
    const fetchLimit = Math.min(page * limit, 100);

    const [services, goods] = await Promise.all([
      this.productService.findServiceCatalogSummary(tenantId, {
        ...query,
        page: 1,
        limit: fetchLimit,
      }),
      this.inventoryService
        .getBranchInventorySummary(
          tenantId,
          query.billing_branch_id,
          {
            fiscal_configuration_id: query.fiscal_configuration_id,
            search: query.search,
            only_available: true,
            product_ids: query.product_ids,
            page: 1,
            limit: fetchLimit,
          },
        )
        .then((summary) => this.tagGoods(summary))
        .catch((error) => {
          if (error instanceof NotFoundException) {
            return this.emptySummary(query, fetchLimit);
          }
          throw error;
        }),
    ]);

    const seen = new Set<string>();
    const merged = [...services.data, ...goods.data].filter((row) => {
      if (seen.has(row.product_id)) {
        return false;
      }
      seen.add(row.product_id);
      return true;
    });

    const start = (page - 1) * limit;
    const data = merged.slice(start, start + limit);
    const total = merged.length;

    return {
      billing_branch_id: query.billing_branch_id,
      fiscal_configuration_id: query.fiscal_configuration_id,
      warehouses: goods.warehouses ?? [],
      applied_warehouse_id: goods.applied_warehouse_id ?? null,
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 0,
    };
  }

  private emptySummary(
    query: QuerySalesOrderProductsSummaryDto,
    limit: number,
  ): PosSessionInventorySummaryResponseDto {
    return {
      billing_branch_id: query.billing_branch_id,
      fiscal_configuration_id: query.fiscal_configuration_id,
      warehouses: [],
      applied_warehouse_id: null,
      data: [],
      total: 0,
      page: 1,
      limit,
      totalPages: 0,
    } as PosSessionInventorySummaryResponseDto;
  }

  private tagGoods(
    summary: PosSessionInventorySummaryResponseDto,
  ): PosSessionInventorySummaryResponseDto {
    return {
      ...summary,
      data: (summary.data ?? []).map((row) => ({
        ...row,
        item_kind: row.item_kind ?? ProductItemKind.Goods,
      })),
    };
  }
}
