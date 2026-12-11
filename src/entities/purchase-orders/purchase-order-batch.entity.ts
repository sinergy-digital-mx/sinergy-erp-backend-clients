import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import { RBACTenant } from '../rbac/tenant.entity';
import { FiscalConfiguration } from '../billing/fiscal-configuration.entity';
import { Warehouse } from '../warehouse/warehouse.entity';
import { BillingBranch } from '../billing/billing-branch.entity';
import { Vendor } from '../vendor/vendor.entity';
import { User } from '../users/user.entity';
import { PurchaseOrderBatchDetail } from './purchase-order-batch-detail.entity';
import { InventoryBatch } from './inventory-batch.entity';
import { PurchaseOrderPayment } from './purchase-order-payment.entity';
import { PurchaseOrderLandedCostLine } from './purchase-order-landed-cost-line.entity';

@Entity('inv_s_purchase_order_batch')
@Index('idx_tenant', ['tenant_id'])
@Index('uq_po_batch_tenant_folio', ['tenant_id', 'folio'], { unique: true })
@Index('idx_general_status', ['general_status'])
@Index('idx_payment_status', ['payment_status'])
@Index('idx_vendor', ['vendor_id'])
@Index('idx_warehouse', ['warehouse_id'])
@Index('idx_expected_delivery', ['expected_delivery_date'])
export class PurchaseOrderBatch {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => RBACTenant, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'tenant_id' })
  tenant: RBACTenant;

  @Column()
  tenant_id: string;

  @ManyToOne(() => FiscalConfiguration, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'fiscal_configuration_id' })
  fiscal_configuration: FiscalConfiguration;

  @Column()
  fiscal_configuration_id: string;

  /** Sucursal de la OC. El almacén se elige por artículo en la recepción. */
  @ManyToOne(() => BillingBranch, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'billing_branch_id' })
  billing_branch: BillingBranch | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  billing_branch_id: string | null;

  /** Solo OC anteriores al cambio: el almacén ahora va por artículo en la recepción. */
  @ManyToOne(() => Warehouse, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'warehouse_id' })
  warehouse: Warehouse | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  warehouse_id: string | null;

  @ManyToOne(() => Vendor, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'vendor_id' })
  vendor: Vendor;

  @Column()
  vendor_id: string;

  @Column({ length: 20 })
  folio: string;

  @Column({ type: 'date' })
  expected_delivery_date: Date;

  @Column({
    type: 'enum',
    enum: ['Pendiente', 'Pagado'],
    default: 'Pendiente',
  })
  payment_status: string;

  @Column({
    type: 'enum',
    enum: ['MXN', 'USD'],
    default: 'MXN',
  })
  payment_currency: string;

  @Column({
    type: 'enum',
    enum: ['Creada', 'Recibida', 'Cancelada'],
    default: 'Creada',
  })
  general_status: string;

  @Column({ type: 'tinyint', width: 1, default: 0 })
  additional_receipt_open: boolean;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  /** Número de pedimento aduanal. Solo aplica si el proveedor es internacional. */
  @Column({ type: 'varchar', length: 30, nullable: true })
  pedimento_number: string | null;

  /** Número de factura del proveedor. Aplica a cualquier tipo de proveedor. */
  @Column({ type: 'varchar', length: 60, nullable: true })
  vendor_invoice_number: string | null;

  @Column({ type: 'json', nullable: true })
  vendor_invoice_numbers: string[] | null;

  /** Fecha del pedimento / aduana. Independiente del tipo de cambio diario. */
  @Column({ type: 'date', nullable: true })
  customs_date: Date | string | null;

  /** Tipo de cambio de aduana. No se reconvierte al tipo del día al facturar. */
  @Column({ type: 'decimal', precision: 10, scale: 4, nullable: true })
  customs_exchange_rate: number | null;

  /** GTOS% persistido (gastos / mercancía × 100). */
  @Column({ type: 'decimal', precision: 8, scale: 4, default: 0 })
  landed_increment_percentage: number;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0 })
  landed_merchandise_mxn: number;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0 })
  landed_extras_mxn: number;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0 })
  landed_invoice_extras_mxn: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  requested_subtotal: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  requested_iva_total: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  requested_ieps_total: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  requested_total: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  received_subtotal: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  received_iva_total: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  received_ieps_total: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  received_total: number;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'created_by' })
  creator: User;

  @Column()
  created_by: string;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'updated_by' })
  updater: User;

  @Column({ nullable: true })
  updated_by: string;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;

  @OneToMany(() => PurchaseOrderBatchDetail, (detail: PurchaseOrderBatchDetail) => detail.purchase_order_batch)
  line_items: PurchaseOrderBatchDetail[];

  @OneToMany(() => InventoryBatch, (batch: InventoryBatch) => batch.purchase_order_batch)
  batches: InventoryBatch[];

  @OneToMany(() => PurchaseOrderPayment, (payment: PurchaseOrderPayment) => payment.purchase_order_batch)
  payments: PurchaseOrderPayment[];

  @OneToMany(
    () => PurchaseOrderLandedCostLine,
    (line: PurchaseOrderLandedCostLine) => line.purchase_order_batch,
  )
  landed_cost_lines: PurchaseOrderLandedCostLine[];
}
