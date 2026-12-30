import { InventoryService } from '../../inventory/inventory.service';
import { CustomerProductService } from '../../customers/services/customer-product.service';
import { ProductService } from '../../products/product.service';
import { QuerySalesOrderProductsSummaryDto } from '../dto/query-sales-order-products-summary.dto';
import { PosSessionInventorySummaryResponseDto } from '../../inventory/dto/pos-session-inventory-summary-response.dto';
export declare class SalesOrderProductsPickerService {
    private readonly inventoryService;
    private readonly productService;
    private readonly customerProducts;
    constructor(inventoryService: InventoryService, productService: ProductService, customerProducts: CustomerProductService);
    getSummary(tenantId: string, query: QuerySalesOrderProductsSummaryDto, options?: {
        includeOutOfStock?: boolean;
    }): Promise<PosSessionInventorySummaryResponseDto>;
    private withSaleUoms;
    private findSummary;
    private appendCatalogGoods;
    private getStockSummary;
    private getCombinedSummary;
    private emptySummary;
    private tagGoods;
}
