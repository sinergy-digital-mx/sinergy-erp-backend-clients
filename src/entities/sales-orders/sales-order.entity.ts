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
import { BillingBranch } from '../billing/billing-branch.entity';
import { Warehouse } from '../warehouse/warehouse.entity';
import { Customer } from '../customers/customer.entity';
import { User } from '../users/user.entity';
import { PosDailyShift } from '../pos/pos-daily-shift.entity';
import { SalesOrderDetail } from './sales-order-detail.entity';
import { GlobalDiscount } from '../global-discounts/global-discount.entity';
import { SalesOrderSaleScope } from './sales-order-sale-scope.enum';
import { SalesOrderPosStage } from './sales-order-pos-stage.enum';

@Entity('inv_s_sales_orders')
@Index('idx_so_tenant', ['tenant_id'])
@Index('uq_so_tenant_folio', ['tenant_id', 'folio'], { unique: true })
@Index('uq_so_public_invoice_code', ['public_invoice_code'], { unique: true })
@Index('idx_so_customer', ['customer_id'])
@Index('idx_so_warehouse', ['warehouse_id'])
@Index('idx_so_billing_branch', ['billing_branch_id'])
@Index('idx_so_general_status', ['general_status'])
@Index('idx_so_payment_status', ['payment_status'])
export class SalesOrder {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => RBACTenant, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'tenant_id' })
  tenant: RBACTenant;

  @Column()
  tenant_id: string;

  @Column({ length: 20 })
  folio: string;

  /** Folio público único: `{RAZON}-{SUCURSAL}-INV-000012`. Para portal de autofactura. */
  @Column({ type: 'varchar', length: 48, nullable: true })
  public_invoice_code: string | null;

  @ManyToOne(() => FiscalConfiguration, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'fiscal_configuration_id' })
  fiscal_configuration: FiscalConfiguration;

  @Column()
  fiscal_configuration_id: string;

  @ManyToOne(() => BillingBranch, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'billing_branch_id' })
  billing_branch: BillingBranch | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  billing_branch_id: string | null;

  @ManyToOne(() => Warehouse, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'warehouse_id' })
  warehouse: Warehouse | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  warehouse_id: string | null;

  @ManyToOne(() => Customer, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'customer_id' })
  customer: Customer;

  @Column()
  customer_id: number;

  @Column({ type: 'date' })
  expected_delivery_date: Date;

  /** Hora de entrega (HH:mm:ss). Opcional; el planificador la muestra en la tarjeta. */
  @Column({ type: 'time', nullable: true })
  expected_delivery_time: string | null;

  @Column({
    type: 'enum',
    enum: ['POS', 'MANUAL'],
    default: 'MANUAL',
  })
  sales_order_type: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  fiscal_razon_social: string;

  @Column({
    type: 'enum',
    enum: ['Pendiente', 'Pagado'],
    default: 'Pendiente',
  })
  payment_status: string;

  /** True si el cobro POS se aplicó a crédito (sale de pendientes, el saldo sigue abierto). */
  @Column({ type: 'boolean', default: false })
  is_credit: boolean;

  /** El cajero pidió timbrar factura al cobrar. El XML lo arma el frontend. */
  @Column({ type: 'boolean', default: false })
  invoice_requested: boolean;

  @Column({
    type: 'enum',
    enum: [
      'Creada',
      'Reservada',
      'En Selección',
      'Lista para entrega',
      'Lista para envío',
      'Surtida',
      'Cancelada',
      'En cola',
      'En Camino',
      'En camión',
      // Resultado aprobado en Retorno de unidad (migración 1798830000001).
      'Entregada',
      'Entregada parcial',
      'No entregada',
    ],
    default: 'Creada',
  })
  general_status: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  walk_in_name: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  walk_in_phone: string | null;

  @Column({ type: 'varchar', length: 13, nullable: true })
  walk_in_rfc: string | null;

  /** Sobre pedido: OV con los productos marcados Sobre pedido (Compras debe conseguirlos). */
  @Column({ type: 'tinyint', default: 0 })
  is_special_order: boolean;

  /** OV normal que se creó junto con esta (null si todo era sobre pedido). */
  @Column({ type: 'varchar', length: 36, nullable: true })
  special_order_parent_id: string | null;

  /** Orden por faltante: OV original de la que salió esta (lo que no había al verificar). */
  @Column({ type: 'varchar', length: 36, nullable: true })
  backorder_of_id: string | null;

  /** Motivo de la relación con `backorder_of_id` (`shortage` = faltante). */
  @Column({ type: 'varchar', length: 30, nullable: true })
  backorder_reason: string | null;

  /** Fecha de entrega por definir: Ventas la pone (orden por faltante). */
  @Column({ type: 'boolean', default: false })
  delivery_date_pending: boolean;

  /** Compras marcó que ya compró la mercancía. */
  @Column({ type: 'timestamp', nullable: true })
  special_order_purchased_at: Date | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  special_order_purchased_by: string | null;

  /** Cotización origen si esta OV se creó con POST /quotations/:id/convert. */
  @Column({ type: 'varchar', length: 36, nullable: true })
  converted_from_quotation_id: string | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  advance_invoice_id: string | null;

  /** Inventario, servicios o ambos. POS siempre inventory. */
  @Column({ type: 'varchar', length: 16, default: SalesOrderSaleScope.Inventory })
  sale_scope: SalesOrderSaleScope;

  /** Si true, la OV entra en proceso de selección/armado (Control de almacén). */
  @Column({ type: 'boolean', default: false })
  requires_selection_assembly: boolean;

  @Column({ type: 'boolean', default: false })
  for_shipping: boolean;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'corroborated_by' })
  corroborator: User | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  corroborated_by: string | null;

  @Column({ type: 'timestamp', nullable: true })
  corroborated_at: Date | null;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  subtotal: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  iva_total: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  ieps_total: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  discount_total: number;

  @ManyToOne(() => GlobalDiscount, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'global_discount_id' })
  global_discount: GlobalDiscount | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  global_discount_id: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  global_discount_amount: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  total: number;

  @Column({ type: 'varchar', length: 3, default: 'MXN' })
  currency: string;

  @Column({ type: 'decimal', precision: 12, scale: 6, nullable: true })
  exchange_rate: number | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'created_by' })
  creator: User;

  @Column()
  created_by: string;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'terminal_user_id' })
  terminal_user: User;

  @Column({ type: 'varchar', length: 36, nullable: true })
  terminal_user_id: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'seller_user_id' })
  seller_user: User;

  @Column({ type: 'varchar', length: 36, nullable: true })
  seller_user_id: string | null;

  /** Quien comisiona. Snapshot del vendedor asignado del cliente al crear; si no hay, el vendedor. */
  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'assigned_seller_user_id' })
  assigned_seller_user: User | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  assigned_seller_user_id: string | null;

  @ManyToOne(() => PosDailyShift, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'pos_daily_shift_id' })
  pos_daily_shift: PosDailyShift;

  @Column({ type: 'varchar', length: 36, nullable: true })
  pos_daily_shift_id: string | null;

  /** Solo POS: `caja` pendiente de cobro; `ventas` reintegrado para editar. MANUAL = null. */
  @Column({
    type: 'enum',
    enum: SalesOrderPosStage,
    nullable: true,
    default: null,
  })
  pos_stage: SalesOrderPosStage | null;

  /** Heartbeat de POS Caja mientras el folio está abierto en el cobro. */
  @Column({ type: 'timestamp', nullable: true })
  pos_caja_opened_at: Date | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  pos_caja_opened_by: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'collected_by_user_id' })
  collected_by_user: User;

  @Column({ type: 'varchar', length: 36, nullable: true })
  collected_by_user_id: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @Column({ nullable: true })
  updated_by: string;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;

  /** Se capturó con el asistente de IA. */
  @Column({ type: 'boolean', default: false })
  created_with_ai: boolean;

  @OneToMany(() => SalesOrderDetail, (detail) => detail.sales_order)
  line_items: SalesOrderDetail[];
}
