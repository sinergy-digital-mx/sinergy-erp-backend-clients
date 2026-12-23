import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

/** Escalón de la lista: desde `pieces` piezas, cada pieza paga `price` (IVA incluido). */
export interface FreightTier {
  pieces: number;
  price: number;
}

/** Lista de flete: precio por pieza según cuántas piezas viajan. Se activa por producto. */
@Entity('product_freight_lists')
@Index('UQ_freight_list_tenant_name', ['tenant_id', 'name'], { unique: true })
export class FreightList {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'json' })
  tiers: FreightTier[];

  @Column({ type: 'boolean', default: true })
  is_active: boolean;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
