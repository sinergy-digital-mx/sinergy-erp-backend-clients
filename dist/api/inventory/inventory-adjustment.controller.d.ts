import { CreateInventoryAdjustmentDto, InventoryAdjustmentActionDto, InventoryAdjustmentBatchLookupDto, InventoryAdjustmentLineDto, InventoryAdjustmentProductLookupDto, InventoryAdjustmentSummaryQueryDto, QueryInventoryAdjustmentDto, RejectInventoryAdjustmentDto, UpdateInventoryAdjustmentDto } from './dto/inventory-adjustment.dto';
import { InventoryAdjustmentService } from './services/inventory-adjustment.service';
export declare class InventoryAdjustmentController {
    private readonly adjustments;
    constructor(adjustments: InventoryAdjustmentService);
    findAll(filters: QueryInventoryAdjustmentDto, req: any): Promise<{
        data: {
            id: string;
            folio: string;
            status: import("../../entities/inventory/inventory-adjustment.enums").InventoryAdjustmentStatus;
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
                line_type: import("../../entities/inventory/inventory-adjustment.enums").InventoryAdjustmentLineType;
                line_type_label: string;
                reason: import("../../entities/inventory/inventory-adjustment.enums").InventoryAdjustmentReason;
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
    summary(filters: InventoryAdjustmentSummaryQueryDto, req: any): Promise<{
        data: Record<string, unknown>[];
    }>;
    lookupProducts(filters: InventoryAdjustmentProductLookupDto, req: any): Promise<{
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
    lookupSourceBatches(filters: InventoryAdjustmentBatchLookupDto, req: any): Promise<{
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
    findOne(id: string, req: any): Promise<{
        id: string;
        folio: string;
        status: import("../../entities/inventory/inventory-adjustment.enums").InventoryAdjustmentStatus;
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
            line_type: import("../../entities/inventory/inventory-adjustment.enums").InventoryAdjustmentLineType;
            line_type_label: string;
            reason: import("../../entities/inventory/inventory-adjustment.enums").InventoryAdjustmentReason;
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
    create(dto: CreateInventoryAdjustmentDto, req: any): Promise<{
        id: string;
        folio: string;
        status: import("../../entities/inventory/inventory-adjustment.enums").InventoryAdjustmentStatus;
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
            line_type: import("../../entities/inventory/inventory-adjustment.enums").InventoryAdjustmentLineType;
            line_type_label: string;
            reason: import("../../entities/inventory/inventory-adjustment.enums").InventoryAdjustmentReason;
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
    update(id: string, dto: UpdateInventoryAdjustmentDto, req: any): Promise<{
        id: string;
        folio: string;
        status: import("../../entities/inventory/inventory-adjustment.enums").InventoryAdjustmentStatus;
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
            line_type: import("../../entities/inventory/inventory-adjustment.enums").InventoryAdjustmentLineType;
            line_type_label: string;
            reason: import("../../entities/inventory/inventory-adjustment.enums").InventoryAdjustmentReason;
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
    addLine(id: string, dto: InventoryAdjustmentLineDto, req: any): Promise<{
        id: string;
        folio: string;
        status: import("../../entities/inventory/inventory-adjustment.enums").InventoryAdjustmentStatus;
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
            line_type: import("../../entities/inventory/inventory-adjustment.enums").InventoryAdjustmentLineType;
            line_type_label: string;
            reason: import("../../entities/inventory/inventory-adjustment.enums").InventoryAdjustmentReason;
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
    updateLine(id: string, lineId: string, dto: InventoryAdjustmentLineDto, req: any): Promise<{
        id: string;
        folio: string;
        status: import("../../entities/inventory/inventory-adjustment.enums").InventoryAdjustmentStatus;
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
            line_type: import("../../entities/inventory/inventory-adjustment.enums").InventoryAdjustmentLineType;
            line_type_label: string;
            reason: import("../../entities/inventory/inventory-adjustment.enums").InventoryAdjustmentReason;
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
    removeLine(id: string, lineId: string, req: any): Promise<{
        id: string;
        folio: string;
        status: import("../../entities/inventory/inventory-adjustment.enums").InventoryAdjustmentStatus;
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
            line_type: import("../../entities/inventory/inventory-adjustment.enums").InventoryAdjustmentLineType;
            line_type_label: string;
            reason: import("../../entities/inventory/inventory-adjustment.enums").InventoryAdjustmentReason;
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
    uploadEvidence(id: string, lineId: string, file: Express.Multer.File, req: any): Promise<{
        id: string;
        folio: string;
        status: import("../../entities/inventory/inventory-adjustment.enums").InventoryAdjustmentStatus;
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
            line_type: import("../../entities/inventory/inventory-adjustment.enums").InventoryAdjustmentLineType;
            line_type_label: string;
            reason: import("../../entities/inventory/inventory-adjustment.enums").InventoryAdjustmentReason;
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
    removeEvidence(id: string, lineId: string, req: any): Promise<{
        id: string;
        folio: string;
        status: import("../../entities/inventory/inventory-adjustment.enums").InventoryAdjustmentStatus;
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
            line_type: import("../../entities/inventory/inventory-adjustment.enums").InventoryAdjustmentLineType;
            line_type_label: string;
            reason: import("../../entities/inventory/inventory-adjustment.enums").InventoryAdjustmentReason;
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
    evidenceUrl(id: string, lineId: string, req: any): Promise<{
        url: string;
    }>;
    submit(id: string, req: any): Promise<{
        id: string;
        folio: string;
        status: import("../../entities/inventory/inventory-adjustment.enums").InventoryAdjustmentStatus;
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
            line_type: import("../../entities/inventory/inventory-adjustment.enums").InventoryAdjustmentLineType;
            line_type_label: string;
            reason: import("../../entities/inventory/inventory-adjustment.enums").InventoryAdjustmentReason;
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
    authorize(id: string, dto: InventoryAdjustmentActionDto, req: any): Promise<{
        id: string;
        folio: string;
        status: import("../../entities/inventory/inventory-adjustment.enums").InventoryAdjustmentStatus;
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
            line_type: import("../../entities/inventory/inventory-adjustment.enums").InventoryAdjustmentLineType;
            line_type_label: string;
            reason: import("../../entities/inventory/inventory-adjustment.enums").InventoryAdjustmentReason;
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
    reject(id: string, dto: RejectInventoryAdjustmentDto, req: any): Promise<{
        id: string;
        folio: string;
        status: import("../../entities/inventory/inventory-adjustment.enums").InventoryAdjustmentStatus;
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
            line_type: import("../../entities/inventory/inventory-adjustment.enums").InventoryAdjustmentLineType;
            line_type_label: string;
            reason: import("../../entities/inventory/inventory-adjustment.enums").InventoryAdjustmentReason;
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
    cancel(id: string, dto: InventoryAdjustmentActionDto, req: any): Promise<{
        id: string;
        folio: string;
        status: import("../../entities/inventory/inventory-adjustment.enums").InventoryAdjustmentStatus;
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
            line_type: import("../../entities/inventory/inventory-adjustment.enums").InventoryAdjustmentLineType;
            line_type_label: string;
            reason: import("../../entities/inventory/inventory-adjustment.enums").InventoryAdjustmentReason;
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
}
