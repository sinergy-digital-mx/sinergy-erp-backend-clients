import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  OneToMany,
} from 'typeorm';
import { IsNotEmpty, IsString, IsOptional } from 'class-validator';
import { BillingBranch } from './billing-branch.entity';

@Entity('fiscal_configurations')
@Index('tenant_index', ['tenant_id'])
export class FiscalConfiguration {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  @IsNotEmpty()
  tenant_id: string;

  @Column()
  @IsNotEmpty()
  @IsString()
  razon_social: string;

  @Column()
  @IsNotEmpty()
  @IsString()
  rfc: string;

  /** Prefijo para lotes de recepción OC: `{razon}-{sucursal}-{almacen}-{numero}` */
  @Column({ type: 'varchar', length: 10, nullable: true })
  @IsOptional()
  @IsString()
  prefix: string | null;

  @Column({
    type: 'enum',
    enum: ['Persona Física', 'Persona Moral'],
  })
  @IsNotEmpty()
  @IsString()
  persona_type: string;

  @Column({ type: 'varchar', length: 8, nullable: true })
  @IsOptional()
  @IsString()
  fiscal_regime: string;

  /** CP del domicilio fiscal (constancia de situación fiscal). Carta porte: DomicilioFiscalReceptor. */
  @Column({ type: 'varchar', length: 5, nullable: true })
  fiscal_postal_code: string | null;

  @Column({ type: 'text', nullable: true })
  @IsOptional()
  @IsString()
  digital_seal: string;

  @Column({ nullable: true })
  @IsOptional()
  @IsString()
  digital_seal_password: string;

  @Column({ type: 'text', nullable: true })
  @IsOptional()
  @IsString()
  private_key: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  @IsOptional()
  @IsString()
  logo: string;

  @Column({ type: 'tinyint', width: 1, default: 0 })
  use_as_system_logo: boolean;

  /** Color plano del logo en el menú (#rrggbb). Vacío = se ve el archivo tal cual. */
  @Column({ type: 'varchar', length: 7, nullable: true })
  @IsOptional()
  @IsString()
  logo_mask_color: string | null;

  /** Arriba del degradado del menú (#rrggbb). Vacío = índigo de Pólux. En celular pinta el fondo. */
  @Column({ type: 'varchar', length: 7, nullable: true })
  @IsOptional()
  @IsString()
  brand_color_start: string | null;

  /** Centro del degradado del menú (#rrggbb). */
  @Column({ type: 'varchar', length: 7, nullable: true })
  @IsOptional()
  @IsString()
  brand_color_mid: string | null;

  /** Abajo del degradado del menú (#rrggbb). */
  @Column({ type: 'varchar', length: 7, nullable: true })
  @IsOptional()
  @IsString()
  brand_color_end: string | null;

  /** Barra de POS Ventas (#rrggbb). Vacío = la barra queda en el tono oscuro de siempre. */
  @Column({ type: 'varchar', length: 7, nullable: true })
  @IsOptional()
  @IsString()
  pos_sales_bar_color: string | null;

  /** Barra de POS Caja (#rrggbb). Vacío = la barra queda en el tono oscuro de siempre. */
  @Column({ type: 'varchar', length: 7, nullable: true })
  @IsOptional()
  @IsString()
  pos_cash_bar_color: string | null;

  @Column({
    type: 'enum',
    enum: ['active', 'inactive'],
    default: 'active',
  })
  status: string;

  /** Usuario interno que registró la razón emisora */
  @Column({ type: 'varchar', length: 36, nullable: true })
  created_by: string | null;

  /** Número de certificado CSD (NoCertificado) usado en Finkok */
  @Column({ type: 'varchar', length: 30, nullable: true })
  certificate_serial_number: string | null;

  @Column({
    type: 'enum',
    enum: ['pending', 'registered', 'failed', 'not_required'],
    default: 'pending',
  })
  finkok_registration_status: string;

  @Column({ type: 'timestamp', nullable: true })
  finkok_registered_at: Date | null;

  @Column({ type: 'text', nullable: true })
  finkok_registration_error: string | null;

  /** Status remoto en Finkok (ej. A=activo) devuelto por Registration get */
  @Column({ type: 'varchar', length: 10, nullable: true })
  finkok_remote_status: string | null;

  @Column({ type: 'int', nullable: true })
  finkok_stamps_counter: number | null;

  @Column({ type: 'int', nullable: true })
  finkok_stamps_credit: number | null;

  @Column({ type: 'timestamp', nullable: true })
  last_finkok_sync_at: Date | null;

  @Column({ type: 'int', nullable: true })
  quotation_expiration_days: number | null;

  @Column({ type: 'tinyint', width: 1, default: 0 })
  advance_invoicing_enabled: boolean;

  /** Anticipos solo desde Punto de venta: cotizaciones y órdenes no piden, timbran, aplican ni cancelan anticipos. */
  @Column({ type: 'tinyint', width: 1, default: 0 })
  advances_pos_only: boolean;

  @Column({ type: 'tinyint', width: 1, default: 1 })
  iva_enabled: boolean;

  @Column({ type: 'tinyint', width: 1, default: 1 })
  ieps_enabled: boolean;

  @Column({ type: 'tinyint', width: 1, default: 1 })
  multi_fiscal_transfers_enabled: boolean;

  /** Predeterminada de la organización (solo una): preselección en Inventario. */
  @Column({ type: 'tinyint', width: 1, default: 0 })
  is_default: boolean;

  @Column({ type: 'tinyint', width: 1, default: 0 })
  global_invoice_auto_enabled: boolean;

  /** Órdenes manuales pasan por caja (pestaña punto de venta de Contabilidad, «Enviar a caja»). */
  @Column({ type: 'tinyint', width: 1, default: 1 })
  manual_orders_to_caja: boolean;

  /** Alta de orden de venta: «Mesa de control» encendida por defecto. NULL = valor general. */
  @Column({ type: 'tinyint', width: 1, nullable: true, default: null })
  so_default_selection_assembly: boolean | null;

  /** Alta de orden de venta: «Requiere envío» encendido por defecto. NULL = valor general. */
  @Column({ type: 'tinyint', width: 1, nullable: true, default: null })
  so_default_for_shipping: boolean | null;

  @Column({ type: 'tinyint', width: 1, default: 0 })
  global_invoice_block_after_month: boolean;

  @Column({ type: 'tinyint', nullable: true })
  global_invoice_hour: number | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  global_invoice_timezone: string | null;

  @OneToMany(() => BillingBranch, (branch) => branch.fiscal_configuration)
  branches: BillingBranch[];

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
