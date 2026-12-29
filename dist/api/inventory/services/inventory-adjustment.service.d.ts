import { DataSource, Repository } from 'typeorm';
import { InventoryAdjustment } from '../../../entities/inventory/inventory-adjustment.entity';
import { InventoryAdjustmentLine } from '../../../entities/inventory/inventory-adjustment-line.entity';
import { InventoryAdjustmentLineType, InventoryAdjustmentReason, InventoryAdjustmentStatus } from '../../../entities/inventory/inventory-adjustment.enums';
import { InventoryBatch } from '../../../entities/purchase-orders/inventory-batch.entity';
import { Product } from '../../../entities/products/product.entity';
import { ProductUoM } from '../../../entities/products/product-uom.entity';
import { Warehouse } from '../../../entities/warehouse/warehouse.entity';
import { S3Service } from '../../../common/services/s3.service';
import { BatchNumberGeneratorService } from '../../purchase-orders/services/batch-number-generator.service';
import { CreateInventoryAdjustmentDto, InventoryAdjustmentActionDto, InventoryAdjustmentBatchLookupDto, InventoryAdjustmentLineDto, InventoryAdjustmentProductLookupDto, InventoryAdjustmentSummaryQueryDto, QueryInventoryAdjustmentDto, RejectInventoryAdjustmentDto, UpdateInventoryAdjustmentDto } from '../dto/inventory-adjustment.dto';
import { InventoryStockLedgerService } from './inventory-stock-ledger.service';
import { InventoryStockLedgerValuationService } from './inventory-stock-ledger-valuation.service';
type EvidenceFile = {
    buffer: Buffer;
    originalname: string;
    mimetype: string;
    size: number;
};
export declare class InventoryAdjustmentService {
    private readonly adjustmentRepo;
    private readonly lineRepo;
    private readonly batchRepo;
    private readonly productRepo;
    private readonly productUomRepo;
    private readonly warehouseRepo;
    private readonly stockLedger;
    private readonly valuation;
    private readonly batchNumberGenerator;
    private readonly s3;
    private readonly dataSource;
    private readonly logger;
    constructor(adjustmentRepo: Repository<InventoryAdjustment>, lineRepo: Repository<InventoryAdjustmentLine>, batchRepo: Repository<InventoryBatch>, productRepo: Repository<Product>, productUomRepo: Repository<ProductUoM>, warehouseRepo: Repository<Warehouse>, stockLedger: InventoryStockLedgerService, valuation: InventoryStockLedgerValuationService, batchNumberGenerator: BatchNumberGeneratorService, s3: S3Service, dataSource: DataSource);
    findAll(tenantId: string, filters: QueryInventoryAdjustmentDto): Promise<{
        data: {
            id: string;
            folio: string;
            status: InventoryAdjustmentStatus;
            status_label: string;
            warehouse: {
                id: string;
                name: string;
                code: string | null;
                billing_branch_id: string | null;
                billing_branch_code: string | null;
                billing_branch_city: string | null;
                fiscal_configuration_id: string | null;
                fiscal_razon_social: string | null;
                fiscal_rfc: string | null;
            };
            notes: string | null;
            created_by_user: {
                id: string;
                name: string;
                email: string;
            } | null;
            created_at: Date;
            submitted_by_user: {
                id: string;
                name: string;
                email: string;
            } | null;
            submitted_at: Date | null;
            authorized_by_user: {
                id: string;
                name: string;
                email: string;
            } | null;
            authorized_at: Date | null;
            authorization_notes: string | null;
            rejected_by_user: {
                id: string;
                name: string;
                email: string;
            } | null;
            rejected_at: Date | null;
            rejection_reason: string | null;
            cancelled_by_user: {
                id: string;
                name: string;
                email: string;
            } | null;
            cancelled_at: Date | null;
            cancellation_reason: string | null;
            totals: {
                lines: number;
                reclassification_lines: number;
                manual_entry_lines: number;
                value_in_mxn: string | null;
                value_out_mxn: string | null;
                products: string[];
            };
            lines: {
                id: string;
                line_type: InventoryAdjustmentLineType;
                line_type_label: string;
                reason: InventoryAdjustmentReason;
                reason_label: string;
                notes: string | null;
                source_batch: {
                    id: string;
                    batch_number: string;
                    product_id: string;
                    product_name: string;
                    product_sku: string;
                    uom_id: string;
                    uom_name: string;
                    available_quantity: string | null;
                    unit_cost_mxn: string | null;
                } | null;
                source_quantity: string | null;
                product_id: string;
                product_name: string;
                product_sku: string;
                uom_id: string;
                uom_name: string;
                quantity: string;
                unit_cost_mxn: string | null;
                unit_cost_estimated: boolean;
                value_in_mxn: string | null;
                has_evidence: boolean;
                created_batch: {
                    id: string;
                    batch_number: string;
                } | null;
                source_quantity_before_post: string | null;
                source_quantity_after_post: string | null;
                created_at: Date;
            }[];
        }[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    }>;
    findById(id: string, tenantId: string): Promise<{
        id: string;
        folio: string;
        status: InventoryAdjustmentStatus;
        status_label: string;
        warehouse: {
            id: string;
            name: string;
            code: string | null;
            billing_branch_id: string | null;
            billing_branch_code: string | null;
            billing_branch_city: string | null;
            fiscal_configuration_id: string | null;
            fiscal_razon_social: string | null;
            fiscal_rfc: string | null;
        };
        notes: string | null;
        created_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        created_at: Date;
        submitted_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        submitted_at: Date | null;
        authorized_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        authorized_at: Date | null;
        authorization_notes: string | null;
        rejected_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        rejected_at: Date | null;
        rejection_reason: string | null;
        cancelled_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        cancelled_at: Date | null;
        cancellation_reason: string | null;
        totals: {
            lines: number;
            reclassification_lines: number;
            manual_entry_lines: number;
            value_in_mxn: string | null;
            value_out_mxn: string | null;
            products: string[];
        };
        lines: {
            id: string;
            line_type: InventoryAdjustmentLineType;
            line_type_label: string;
            reason: InventoryAdjustmentReason;
            reason_label: string;
            notes: string | null;
            source_batch: {
                id: string;
                batch_number: string;
                product_id: string;
                product_name: string;
                product_sku: string;
                uom_id: string;
                uom_name: string;
                available_quantity: string | null;
                unit_cost_mxn: string | null;
            } | null;
            source_quantity: string | null;
            product_id: string;
            product_name: string;
            product_sku: string;
            uom_id: string;
            uom_name: string;
            quantity: string;
            unit_cost_mxn: string | null;
            unit_cost_estimated: boolean;
            value_in_mxn: string | null;
            has_evidence: boolean;
            created_batch: {
                id: string;
                batch_number: string;
            } | null;
            source_quantity_before_post: string | null;
            source_quantity_after_post: string | null;
            created_at: Date;
        }[];
    }>;
    lookupProducts(tenantId: string, filters: InventoryAdjustmentProductLookupDto): Promise<{
        data: {
            id: string;
            name: string;
            sku: string;
            uoms: {
                uom_id: string;
                name: string;
                is_base: boolean;
            }[];
        }[];
    }>;
    lookupSourceBatches(tenantId: string, filters: InventoryAdjustmentBatchLookupDto): Promise<{
        data: {
            id: string;
            batch_number: string;
            product_id: string;
            product_name: string;
            product_sku: string;
            uom_id: string;
            uom_name: string;
            available_quantity: string;
            unit_cost_mxn: string | null;
        }[];
    }>;
    monthlySummary(tenantId: string, filters: InventoryAdjustmentSummaryQueryDto): Promise<{
        data: Record<string, unknown>[];
    }>;
    create(dto: CreateInventoryAdjustmentDto, tenantId: string, userId: string): Promise<{
        id: string;
        folio: string;
        status: InventoryAdjustmentStatus;
        status_label: string;
        warehouse: {
            id: string;
            name: string;
            code: string | null;
            billing_branch_id: string | null;
            billing_branch_code: string | null;
            billing_branch_city: string | null;
            fiscal_configuration_id: string | null;
            fiscal_razon_social: string | null;
            fiscal_rfc: string | null;
        };
        notes: string | null;
        created_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        created_at: Date;
        submitted_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        submitted_at: Date | null;
        authorized_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        authorized_at: Date | null;
        authorization_notes: string | null;
        rejected_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        rejected_at: Date | null;
        rejection_reason: string | null;
        cancelled_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        cancelled_at: Date | null;
        cancellation_reason: string | null;
        totals: {
            lines: number;
            reclassification_lines: number;
            manual_entry_lines: number;
            value_in_mxn: string | null;
            value_out_mxn: string | null;
            products: string[];
        };
        lines: {
            id: string;
            line_type: InventoryAdjustmentLineType;
            line_type_label: string;
            reason: InventoryAdjustmentReason;
            reason_label: string;
            notes: string | null;
            source_batch: {
                id: string;
                batch_number: string;
                product_id: string;
                product_name: string;
                product_sku: string;
                uom_id: string;
                uom_name: string;
                available_quantity: string | null;
                unit_cost_mxn: string | null;
            } | null;
            source_quantity: string | null;
            product_id: string;
            product_name: string;
            product_sku: string;
            uom_id: string;
            uom_name: string;
            quantity: string;
            unit_cost_mxn: string | null;
            unit_cost_estimated: boolean;
            value_in_mxn: string | null;
            has_evidence: boolean;
            created_batch: {
                id: string;
                batch_number: string;
            } | null;
            source_quantity_before_post: string | null;
            source_quantity_after_post: string | null;
            created_at: Date;
        }[];
    }>;
    update(id: string, dto: UpdateInventoryAdjustmentDto, tenantId: string): Promise<{
        id: string;
        folio: string;
        status: InventoryAdjustmentStatus;
        status_label: string;
        warehouse: {
            id: string;
            name: string;
            code: string | null;
            billing_branch_id: string | null;
            billing_branch_code: string | null;
            billing_branch_city: string | null;
            fiscal_configuration_id: string | null;
            fiscal_razon_social: string | null;
            fiscal_rfc: string | null;
        };
        notes: string | null;
        created_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        created_at: Date;
        submitted_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        submitted_at: Date | null;
        authorized_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        authorized_at: Date | null;
        authorization_notes: string | null;
        rejected_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        rejected_at: Date | null;
        rejection_reason: string | null;
        cancelled_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        cancelled_at: Date | null;
        cancellation_reason: string | null;
        totals: {
            lines: number;
            reclassification_lines: number;
            manual_entry_lines: number;
            value_in_mxn: string | null;
            value_out_mxn: string | null;
            products: string[];
        };
        lines: {
            id: string;
            line_type: InventoryAdjustmentLineType;
            line_type_label: string;
            reason: InventoryAdjustmentReason;
            reason_label: string;
            notes: string | null;
            source_batch: {
                id: string;
                batch_number: string;
                product_id: string;
                product_name: string;
                product_sku: string;
                uom_id: string;
                uom_name: string;
                available_quantity: string | null;
                unit_cost_mxn: string | null;
            } | null;
            source_quantity: string | null;
            product_id: string;
            product_name: string;
            product_sku: string;
            uom_id: string;
            uom_name: string;
            quantity: string;
            unit_cost_mxn: string | null;
            unit_cost_estimated: boolean;
            value_in_mxn: string | null;
            has_evidence: boolean;
            created_batch: {
                id: string;
                batch_number: string;
            } | null;
            source_quantity_before_post: string | null;
            source_quantity_after_post: string | null;
            created_at: Date;
        }[];
    }>;
    addLine(id: string, dto: InventoryAdjustmentLineDto, tenantId: string): Promise<{
        id: string;
        folio: string;
        status: InventoryAdjustmentStatus;
        status_label: string;
        warehouse: {
            id: string;
            name: string;
            code: string | null;
            billing_branch_id: string | null;
            billing_branch_code: string | null;
            billing_branch_city: string | null;
            fiscal_configuration_id: string | null;
            fiscal_razon_social: string | null;
            fiscal_rfc: string | null;
        };
        notes: string | null;
        created_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        created_at: Date;
        submitted_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        submitted_at: Date | null;
        authorized_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        authorized_at: Date | null;
        authorization_notes: string | null;
        rejected_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        rejected_at: Date | null;
        rejection_reason: string | null;
        cancelled_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        cancelled_at: Date | null;
        cancellation_reason: string | null;
        totals: {
            lines: number;
            reclassification_lines: number;
            manual_entry_lines: number;
            value_in_mxn: string | null;
            value_out_mxn: string | null;
            products: string[];
        };
        lines: {
            id: string;
            line_type: InventoryAdjustmentLineType;
            line_type_label: string;
            reason: InventoryAdjustmentReason;
            reason_label: string;
            notes: string | null;
            source_batch: {
                id: string;
                batch_number: string;
                product_id: string;
                product_name: string;
                product_sku: string;
                uom_id: string;
                uom_name: string;
                available_quantity: string | null;
                unit_cost_mxn: string | null;
            } | null;
            source_quantity: string | null;
            product_id: string;
            product_name: string;
            product_sku: string;
            uom_id: string;
            uom_name: string;
            quantity: string;
            unit_cost_mxn: string | null;
            unit_cost_estimated: boolean;
            value_in_mxn: string | null;
            has_evidence: boolean;
            created_batch: {
                id: string;
                batch_number: string;
            } | null;
            source_quantity_before_post: string | null;
            source_quantity_after_post: string | null;
            created_at: Date;
        }[];
    }>;
    updateLine(id: string, lineId: string, dto: InventoryAdjustmentLineDto, tenantId: string): Promise<{
        id: string;
        folio: string;
        status: InventoryAdjustmentStatus;
        status_label: string;
        warehouse: {
            id: string;
            name: string;
            code: string | null;
            billing_branch_id: string | null;
            billing_branch_code: string | null;
            billing_branch_city: string | null;
            fiscal_configuration_id: string | null;
            fiscal_razon_social: string | null;
            fiscal_rfc: string | null;
        };
        notes: string | null;
        created_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        created_at: Date;
        submitted_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        submitted_at: Date | null;
        authorized_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        authorized_at: Date | null;
        authorization_notes: string | null;
        rejected_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        rejected_at: Date | null;
        rejection_reason: string | null;
        cancelled_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        cancelled_at: Date | null;
        cancellation_reason: string | null;
        totals: {
            lines: number;
            reclassification_lines: number;
            manual_entry_lines: number;
            value_in_mxn: string | null;
            value_out_mxn: string | null;
            products: string[];
        };
        lines: {
            id: string;
            line_type: InventoryAdjustmentLineType;
            line_type_label: string;
            reason: InventoryAdjustmentReason;
            reason_label: string;
            notes: string | null;
            source_batch: {
                id: string;
                batch_number: string;
                product_id: string;
                product_name: string;
                product_sku: string;
                uom_id: string;
                uom_name: string;
                available_quantity: string | null;
                unit_cost_mxn: string | null;
            } | null;
            source_quantity: string | null;
            product_id: string;
            product_name: string;
            product_sku: string;
            uom_id: string;
            uom_name: string;
            quantity: string;
            unit_cost_mxn: string | null;
            unit_cost_estimated: boolean;
            value_in_mxn: string | null;
            has_evidence: boolean;
            created_batch: {
                id: string;
                batch_number: string;
            } | null;
            source_quantity_before_post: string | null;
            source_quantity_after_post: string | null;
            created_at: Date;
        }[];
    }>;
    removeLine(id: string, lineId: string, tenantId: string): Promise<{
        id: string;
        folio: string;
        status: InventoryAdjustmentStatus;
        status_label: string;
        warehouse: {
            id: string;
            name: string;
            code: string | null;
            billing_branch_id: string | null;
            billing_branch_code: string | null;
            billing_branch_city: string | null;
            fiscal_configuration_id: string | null;
            fiscal_razon_social: string | null;
            fiscal_rfc: string | null;
        };
        notes: string | null;
        created_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        created_at: Date;
        submitted_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        submitted_at: Date | null;
        authorized_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        authorized_at: Date | null;
        authorization_notes: string | null;
        rejected_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        rejected_at: Date | null;
        rejection_reason: string | null;
        cancelled_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        cancelled_at: Date | null;
        cancellation_reason: string | null;
        totals: {
            lines: number;
            reclassification_lines: number;
            manual_entry_lines: number;
            value_in_mxn: string | null;
            value_out_mxn: string | null;
            products: string[];
        };
        lines: {
            id: string;
            line_type: InventoryAdjustmentLineType;
            line_type_label: string;
            reason: InventoryAdjustmentReason;
            reason_label: string;
            notes: string | null;
            source_batch: {
                id: string;
                batch_number: string;
                product_id: string;
                product_name: string;
                product_sku: string;
                uom_id: string;
                uom_name: string;
                available_quantity: string | null;
                unit_cost_mxn: string | null;
            } | null;
            source_quantity: string | null;
            product_id: string;
            product_name: string;
            product_sku: string;
            uom_id: string;
            uom_name: string;
            quantity: string;
            unit_cost_mxn: string | null;
            unit_cost_estimated: boolean;
            value_in_mxn: string | null;
            has_evidence: boolean;
            created_batch: {
                id: string;
                batch_number: string;
            } | null;
            source_quantity_before_post: string | null;
            source_quantity_after_post: string | null;
            created_at: Date;
        }[];
    }>;
    uploadEvidence(id: string, lineId: string, file: EvidenceFile | undefined, tenantId: string): Promise<{
        id: string;
        folio: string;
        status: InventoryAdjustmentStatus;
        status_label: string;
        warehouse: {
            id: string;
            name: string;
            code: string | null;
            billing_branch_id: string | null;
            billing_branch_code: string | null;
            billing_branch_city: string | null;
            fiscal_configuration_id: string | null;
            fiscal_razon_social: string | null;
            fiscal_rfc: string | null;
        };
        notes: string | null;
        created_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        created_at: Date;
        submitted_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        submitted_at: Date | null;
        authorized_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        authorized_at: Date | null;
        authorization_notes: string | null;
        rejected_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        rejected_at: Date | null;
        rejection_reason: string | null;
        cancelled_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        cancelled_at: Date | null;
        cancellation_reason: string | null;
        totals: {
            lines: number;
            reclassification_lines: number;
            manual_entry_lines: number;
            value_in_mxn: string | null;
            value_out_mxn: string | null;
            products: string[];
        };
        lines: {
            id: string;
            line_type: InventoryAdjustmentLineType;
            line_type_label: string;
            reason: InventoryAdjustmentReason;
            reason_label: string;
            notes: string | null;
            source_batch: {
                id: string;
                batch_number: string;
                product_id: string;
                product_name: string;
                product_sku: string;
                uom_id: string;
                uom_name: string;
                available_quantity: string | null;
                unit_cost_mxn: string | null;
            } | null;
            source_quantity: string | null;
            product_id: string;
            product_name: string;
            product_sku: string;
            uom_id: string;
            uom_name: string;
            quantity: string;
            unit_cost_mxn: string | null;
            unit_cost_estimated: boolean;
            value_in_mxn: string | null;
            has_evidence: boolean;
            created_batch: {
                id: string;
                batch_number: string;
            } | null;
            source_quantity_before_post: string | null;
            source_quantity_after_post: string | null;
            created_at: Date;
        }[];
    }>;
    removeEvidence(id: string, lineId: string, tenantId: string): Promise<{
        id: string;
        folio: string;
        status: InventoryAdjustmentStatus;
        status_label: string;
        warehouse: {
            id: string;
            name: string;
            code: string | null;
            billing_branch_id: string | null;
            billing_branch_code: string | null;
            billing_branch_city: string | null;
            fiscal_configuration_id: string | null;
            fiscal_razon_social: string | null;
            fiscal_rfc: string | null;
        };
        notes: string | null;
        created_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        created_at: Date;
        submitted_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        submitted_at: Date | null;
        authorized_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        authorized_at: Date | null;
        authorization_notes: string | null;
        rejected_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        rejected_at: Date | null;
        rejection_reason: string | null;
        cancelled_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        cancelled_at: Date | null;
        cancellation_reason: string | null;
        totals: {
            lines: number;
            reclassification_lines: number;
            manual_entry_lines: number;
            value_in_mxn: string | null;
            value_out_mxn: string | null;
            products: string[];
        };
        lines: {
            id: string;
            line_type: InventoryAdjustmentLineType;
            line_type_label: string;
            reason: InventoryAdjustmentReason;
            reason_label: string;
            notes: string | null;
            source_batch: {
                id: string;
                batch_number: string;
                product_id: string;
                product_name: string;
                product_sku: string;
                uom_id: string;
                uom_name: string;
                available_quantity: string | null;
                unit_cost_mxn: string | null;
            } | null;
            source_quantity: string | null;
            product_id: string;
            product_name: string;
            product_sku: string;
            uom_id: string;
            uom_name: string;
            quantity: string;
            unit_cost_mxn: string | null;
            unit_cost_estimated: boolean;
            value_in_mxn: string | null;
            has_evidence: boolean;
            created_batch: {
                id: string;
                batch_number: string;
            } | null;
            source_quantity_before_post: string | null;
            source_quantity_after_post: string | null;
            created_at: Date;
        }[];
    }>;
    evidenceUrl(id: string, lineId: string, tenantId: string): Promise<{
        url: string;
    }>;
    submit(id: string, tenantId: string, userId: string): Promise<{
        id: string;
        folio: string;
        status: InventoryAdjustmentStatus;
        status_label: string;
        warehouse: {
            id: string;
            name: string;
            code: string | null;
            billing_branch_id: string | null;
            billing_branch_code: string | null;
            billing_branch_city: string | null;
            fiscal_configuration_id: string | null;
            fiscal_razon_social: string | null;
            fiscal_rfc: string | null;
        };
        notes: string | null;
        created_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        created_at: Date;
        submitted_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        submitted_at: Date | null;
        authorized_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        authorized_at: Date | null;
        authorization_notes: string | null;
        rejected_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        rejected_at: Date | null;
        rejection_reason: string | null;
        cancelled_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        cancelled_at: Date | null;
        cancellation_reason: string | null;
        totals: {
            lines: number;
            reclassification_lines: number;
            manual_entry_lines: number;
            value_in_mxn: string | null;
            value_out_mxn: string | null;
            products: string[];
        };
        lines: {
            id: string;
            line_type: InventoryAdjustmentLineType;
            line_type_label: string;
            reason: InventoryAdjustmentReason;
            reason_label: string;
            notes: string | null;
            source_batch: {
                id: string;
                batch_number: string;
                product_id: string;
                product_name: string;
                product_sku: string;
                uom_id: string;
                uom_name: string;
                available_quantity: string | null;
                unit_cost_mxn: string | null;
            } | null;
            source_quantity: string | null;
            product_id: string;
            product_name: string;
            product_sku: string;
            uom_id: string;
            uom_name: string;
            quantity: string;
            unit_cost_mxn: string | null;
            unit_cost_estimated: boolean;
            value_in_mxn: string | null;
            has_evidence: boolean;
            created_batch: {
                id: string;
                batch_number: string;
            } | null;
            source_quantity_before_post: string | null;
            source_quantity_after_post: string | null;
            created_at: Date;
        }[];
    }>;
    authorize(id: string, dto: InventoryAdjustmentActionDto, tenantId: string, userId: string): Promise<{
        id: string;
        folio: string;
        status: InventoryAdjustmentStatus;
        status_label: string;
        warehouse: {
            id: string;
            name: string;
            code: string | null;
            billing_branch_id: string | null;
            billing_branch_code: string | null;
            billing_branch_city: string | null;
            fiscal_configuration_id: string | null;
            fiscal_razon_social: string | null;
            fiscal_rfc: string | null;
        };
        notes: string | null;
        created_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        created_at: Date;
        submitted_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        submitted_at: Date | null;
        authorized_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        authorized_at: Date | null;
        authorization_notes: string | null;
        rejected_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        rejected_at: Date | null;
        rejection_reason: string | null;
        cancelled_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        cancelled_at: Date | null;
        cancellation_reason: string | null;
        totals: {
            lines: number;
            reclassification_lines: number;
            manual_entry_lines: number;
            value_in_mxn: string | null;
            value_out_mxn: string | null;
            products: string[];
        };
        lines: {
            id: string;
            line_type: InventoryAdjustmentLineType;
            line_type_label: string;
            reason: InventoryAdjustmentReason;
            reason_label: string;
            notes: string | null;
            source_batch: {
                id: string;
                batch_number: string;
                product_id: string;
                product_name: string;
                product_sku: string;
                uom_id: string;
                uom_name: string;
                available_quantity: string | null;
                unit_cost_mxn: string | null;
            } | null;
            source_quantity: string | null;
            product_id: string;
            product_name: string;
            product_sku: string;
            uom_id: string;
            uom_name: string;
            quantity: string;
            unit_cost_mxn: string | null;
            unit_cost_estimated: boolean;
            value_in_mxn: string | null;
            has_evidence: boolean;
            created_batch: {
                id: string;
                batch_number: string;
            } | null;
            source_quantity_before_post: string | null;
            source_quantity_after_post: string | null;
            created_at: Date;
        }[];
    }>;
    reject(id: string, dto: RejectInventoryAdjustmentDto, tenantId: string, userId: string): Promise<{
        id: string;
        folio: string;
        status: InventoryAdjustmentStatus;
        status_label: string;
        warehouse: {
            id: string;
            name: string;
            code: string | null;
            billing_branch_id: string | null;
            billing_branch_code: string | null;
            billing_branch_city: string | null;
            fiscal_configuration_id: string | null;
            fiscal_razon_social: string | null;
            fiscal_rfc: string | null;
        };
        notes: string | null;
        created_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        created_at: Date;
        submitted_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        submitted_at: Date | null;
        authorized_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        authorized_at: Date | null;
        authorization_notes: string | null;
        rejected_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        rejected_at: Date | null;
        rejection_reason: string | null;
        cancelled_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        cancelled_at: Date | null;
        cancellation_reason: string | null;
        totals: {
            lines: number;
            reclassification_lines: number;
            manual_entry_lines: number;
            value_in_mxn: string | null;
            value_out_mxn: string | null;
            products: string[];
        };
        lines: {
            id: string;
            line_type: InventoryAdjustmentLineType;
            line_type_label: string;
            reason: InventoryAdjustmentReason;
            reason_label: string;
            notes: string | null;
            source_batch: {
                id: string;
                batch_number: string;
                product_id: string;
                product_name: string;
                product_sku: string;
                uom_id: string;
                uom_name: string;
                available_quantity: string | null;
                unit_cost_mxn: string | null;
            } | null;
            source_quantity: string | null;
            product_id: string;
            product_name: string;
            product_sku: string;
            uom_id: string;
            uom_name: string;
            quantity: string;
            unit_cost_mxn: string | null;
            unit_cost_estimated: boolean;
            value_in_mxn: string | null;
            has_evidence: boolean;
            created_batch: {
                id: string;
                batch_number: string;
            } | null;
            source_quantity_before_post: string | null;
            source_quantity_after_post: string | null;
            created_at: Date;
        }[];
    }>;
    cancel(id: string, dto: InventoryAdjustmentActionDto, tenantId: string, userId: string): Promise<{
        id: string;
        folio: string;
        status: InventoryAdjustmentStatus;
        status_label: string;
        warehouse: {
            id: string;
            name: string;
            code: string | null;
            billing_branch_id: string | null;
            billing_branch_code: string | null;
            billing_branch_city: string | null;
            fiscal_configuration_id: string | null;
            fiscal_razon_social: string | null;
            fiscal_rfc: string | null;
        };
        notes: string | null;
        created_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        created_at: Date;
        submitted_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        submitted_at: Date | null;
        authorized_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        authorized_at: Date | null;
        authorization_notes: string | null;
        rejected_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        rejected_at: Date | null;
        rejection_reason: string | null;
        cancelled_by_user: {
            id: string;
            name: string;
            email: string;
        } | null;
        cancelled_at: Date | null;
        cancellation_reason: string | null;
        totals: {
            lines: number;
            reclassification_lines: number;
            manual_entry_lines: number;
            value_in_mxn: string | null;
            value_out_mxn: string | null;
            products: string[];
        };
        lines: {
            id: string;
            line_type: InventoryAdjustmentLineType;
            line_type_label: string;
            reason: InventoryAdjustmentReason;
            reason_label: string;
            notes: string | null;
            source_batch: {
                id: string;
                batch_number: string;
                product_id: string;
                product_name: string;
                product_sku: string;
                uom_id: string;
                uom_name: string;
                available_quantity: string | null;
                unit_cost_mxn: string | null;
            } | null;
            source_quantity: string | null;
            product_id: string;
            product_name: string;
            product_sku: string;
            uom_id: string;
            uom_name: string;
            quantity: string;
            unit_cost_mxn: string | null;
            unit_cost_estimated: boolean;
            value_in_mxn: string | null;
            has_evidence: boolean;
            created_batch: {
                id: string;
                batch_number: string;
            } | null;
            source_quantity_before_post: string | null;
            source_quantity_after_post: string | null;
            created_at: Date;
        }[];
    }>;
    private applyLine;
    private validateLine;
    private resolveUom;
    private assertSourceAvailability;
    private loadSourceUnitCosts;
    private loadListLines;
    private mapAdjustment;
    private mapLine;
    private mapWarehouse;
    private mapUser;
    private generateFolio;
    private requireWarehouse;
    private requireAdjustment;
    private requireLine;
    private assertStatus;
    private safeDeleteFile;
    private cleanText;
    private parseNumber;
    private formatQty;
    private formatMoney;
}
export {};
