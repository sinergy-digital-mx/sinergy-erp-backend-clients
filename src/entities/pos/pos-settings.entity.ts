import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

/** Configuración del punto de venta por organización (Configuración › Punto de venta). */
@Entity('pos_settings')
@Index('uq_pos_settings_tenant', ['tenant_id'], { unique: true })
export class PosSettings {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  /** Pesar en el punto de venta los productos que "se pueden pesar" (en su unidad de kilo). */
  @Column({ type: 'boolean', default: false })
  weigh_enabled: boolean;

  /** Solo un gerente cancela ventas y anticipos; los demás lo solicitan y se autoriza en Caja. */
  @Column({ type: 'boolean', default: false })
  cancel_needs_approval: boolean;

  @Column({ type: 'varchar', length: 36, nullable: true })
  updated_by: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
