import { InventoryAdjustment } from './inventory-adjustment.entity';
import { InventoryBatch } from '../purchase-orders/inventory-batch.entity';
import { Product } from '../products/product.entity';
import { UoMCatalog } from '../uom-catalog/uom-catalog.entity';
import { InventoryAdjustmentLineType, InventoryAdjustmentReason } from './inventory-adjustment.enums';
export declare class InventoryAdjustmentLine {
    id: string;
    inventory_adjustment: InventoryAdjustment;
    inventory_adjustment_id: string;
    line_type: InventoryAdjustmentLineType;
    reason: InventoryAdjustmentReason;
    notes: string | null;
    source_batch: InventoryBatch | null;
    source_batch_id: string | null;
    source_quantity: number | null;
    product: Product;
    product_id: string;
    uom: UoMCatalog;
    uom_id: string;
    quantity: number;
    unit_cost_mxn: number | null;
    evidence_photo: string | null;
    created_batch: InventoryBatch | null;
    created_batch_id: string | null;
    source_quantity_before_post: number | null;
    source_quantity_after_post: number | null;
    created_at: Date;
    updated_at: Date;
}
