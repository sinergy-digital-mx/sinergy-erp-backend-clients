import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, IsNull, Not, Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { FreightList } from '../../entities/products/freight-list.entity';
import { Product } from '../../entities/products/product.entity';
import { ProductItemKind } from '../../entities/products/product-item-kind.enum';
import { PRODUCT_FREIGHT_SUBMODULE, isSubmoduleEnabled } from '../rbac/utils/tenant-submodule.util';
import { AssignFreightListDto, SaveFreightListDto } from './dto/freight-list.dto';
import { normalizeFreightTiers } from './utils/freight-tiers.util';

/** Servicio con el que se cobra el flete (renglón aparte en la venta y en la factura). */
export const FREIGHT_SERVICE_SKU = 'FLETE';
/** Servicios de transporte de carga por carretera (en camión) en área local. */
export const FREIGHT_SAT_KEY = '78101801';

@Injectable()
export class FreightListService {
  constructor(
    @InjectRepository(FreightList)
    private readonly listRepo: Repository<FreightList>,
    @InjectRepository(Product)
    private readonly productRepo: Repository<Product>,
  ) {}

  private enabled(tenantId: string): Promise<boolean> {
    return isSubmoduleEnabled(
      (sql, params) => this.listRepo.manager.query(sql, params),
      tenantId,
      PRODUCT_FREIGHT_SUBMODULE,
    );
  }

  private async assertEnabled(tenantId: string): Promise<void> {
    if (!(await this.enabled(tenantId))) {
      throw new BadRequestException('El flete no está activo para tu organización.');
    }
  }

  async findAll(tenantId: string) {
    await this.assertEnabled(tenantId);
    const [lists, products] = await Promise.all([
      this.listRepo.find({ where: { tenant_id: tenantId }, order: { name: 'ASC' } }),
      this.productRepo.find({
        where: { tenant_id: tenantId, freight_list_id: Not(IsNull()) },
        select: ['id', 'sku', 'name', 'freight_list_id'],
        order: { name: 'ASC' },
      }),
    ]);
    return lists.map((list) => ({
      ...list,
      products: products
        .filter((product) => product.freight_list_id === list.id)
        .map(({ id, sku, name }) => ({ id, sku, name })),
    }));
  }

  /** Lo que necesita el punto de venta: servicio FLETE, listas activas y a qué producto aplica cada una. */
  async posConfig(tenantId: string) {
    if (!(await this.enabled(tenantId))) return { service: null, lists: [] };
    const lists = (await this.findAll(tenantId)).filter((list) => list.is_active);
    if (!lists.length) return { service: null, lists: [] };
    return {
      service: await this.ensureFreightService(tenantId),
      lists: lists.map((list) => ({
        id: list.id,
        name: list.name,
        tiers: list.tiers,
        product_ids: list.products.map((product) => product.id),
      })),
    };
  }

  async create(dto: SaveFreightListDto, tenantId: string): Promise<FreightList> {
    await this.assertEnabled(tenantId);
    const data = await this.validate(dto, tenantId);
    await this.ensureFreightService(tenantId);
    return this.listRepo.save(this.listRepo.create({ ...data, tenant_id: tenantId }));
  }

  async update(id: string, dto: SaveFreightListDto, tenantId: string): Promise<FreightList> {
    await this.assertEnabled(tenantId);
    const list = await this.findOne(id, tenantId);
    Object.assign(list, await this.validate(dto, tenantId, id));
    return this.listRepo.save(list);
  }

  /** Al borrarla, sus productos quedan sin flete. Las ventas hechas conservan su renglón. */
  async remove(id: string, tenantId: string): Promise<{ id: string }> {
    await this.assertEnabled(tenantId);
    await this.findOne(id, tenantId);
    await this.listRepo.manager.transaction(async (manager) => {
      await manager.update(Product, { tenant_id: tenantId, freight_list_id: id }, { freight_list_id: null });
      await manager.delete(FreightList, { id, tenant_id: tenantId });
    });
    return { id };
  }

  async assign(dto: AssignFreightListDto, tenantId: string): Promise<{ updated: number }> {
    await this.assertEnabled(tenantId);
    if (dto.freight_list_id) await this.findOne(dto.freight_list_id, tenantId);
    const ids = [...new Set(dto.product_ids)];
    const found = await this.productRepo.count({
      where: { id: In(ids), tenant_id: tenantId, item_kind: ProductItemKind.Goods },
    });
    if (found !== ids.length) {
      throw new BadRequestException('El flete solo se activa en productos de tu catálogo (no en servicios).');
    }
    await this.productRepo.update({ id: In(ids), tenant_id: tenantId }, { freight_list_id: dto.freight_list_id });
    return { updated: ids.length };
  }

  private async findOne(id: string, tenantId: string): Promise<FreightList> {
    const list = await this.listRepo.findOne({ where: { id, tenant_id: tenantId } });
    if (!list) throw new NotFoundException('Lista de flete no encontrada');
    return list;
  }

  private async validate(dto: SaveFreightListDto, tenantId: string, currentId?: string) {
    const name = dto.name.trim();
    if (!name) throw new BadRequestException('Escribe el nombre de la lista');
    const { tiers, duplicated } = normalizeFreightTiers(dto.tiers);
    if (duplicated != null) {
      throw new BadRequestException(`El precio para ${duplicated} pieza(s) está repetido`);
    }
    if (tiers[0].pieces !== 1) {
      throw new BadRequestException('La lista debe empezar con el precio de 1 pieza');
    }
    const same = await this.listRepo.findOne({
      where: { tenant_id: tenantId, name, ...(currentId ? { id: Not(currentId) } : {}) },
    });
    if (same) throw new ConflictException(`Ya existe una lista de flete "${name}"`);
    return { name, tiers, ...(dto.is_active !== undefined ? { is_active: dto.is_active } : {}) };
  }

  /** Servicio FLETE de la organización; si no existe se crea con la unidad Servicio y su clave SAT. */
  private async ensureFreightService(tenantId: string) {
    return this.listRepo.manager.transaction(async (manager) => {
      const current = await this.readFreightService(manager, tenantId);
      if (current) return current;
      const taken = await manager.findOne(Product, { where: { tenant_id: tenantId, sku: FREIGHT_SERVICE_SKU } });
      if (taken) {
        throw new BadRequestException(
          `El SKU "${FREIGHT_SERVICE_SKU}" debe ser un servicio con unidad de medida para poder cobrar flete.`,
        );
      }
      const units: Array<{ id: string }> = await manager.query(
        `SELECT id FROM uom_catalog WHERE tenant_id = ? AND name = 'Servicio' LIMIT 1`,
        [tenantId],
      );
      let unitId = units[0]?.id;
      if (!unitId) {
        unitId = uuidv4();
        await manager.query(`INSERT INTO uom_catalog (id, tenant_id, name) VALUES (?, ?, 'Servicio')`, [
          unitId,
          tenantId,
        ]);
      }
      const product = await manager.save(
        Product,
        manager.create(Product, {
          tenant_id: tenantId,
          sku: FREIGHT_SERVICE_SKU,
          name: 'Flete',
          item_kind: ProductItemKind.Service,
          sat_clave: FREIGHT_SAT_KEY,
          is_active: true,
        }),
      );
      await manager.query(
        `INSERT INTO product_uoms (id, product_id, uom_catalog_id, factor, is_base) VALUES (?, ?, ?, 1, 1)`,
        [uuidv4(), product.id, unitId],
      );
      return this.readFreightService(manager, tenantId);
    });
  }

  private async readFreightService(manager: EntityManager, tenantId: string) {
    const rows: Array<Record<'product_id' | 'name' | 'sku' | 'product_uom_id' | 'uom_id' | 'uom_name', string>> =
      await manager.query(
        `SELECT p.id AS product_id, p.name, p.sku, pu.id AS product_uom_id, u.id AS uom_id, u.name AS uom_name
           FROM products p
           JOIN product_uoms pu ON pu.product_id = p.id AND pu.is_base = 1
           JOIN uom_catalog u ON u.id = pu.uom_catalog_id
          WHERE p.tenant_id = ? AND p.sku = ? AND p.item_kind = 'service' LIMIT 1`,
        [tenantId, FREIGHT_SERVICE_SKU],
      );
    return rows[0] ?? null;
  }
}
