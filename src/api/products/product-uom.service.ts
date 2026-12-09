import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, In, Repository } from 'typeorm';
import { ProductUoM } from '../../entities/products/product-uom.entity';
import { Product } from '../../entities/products/product.entity';
import { ProductDiscount } from '../../entities/products/product-discount.entity';
import { UoMCatalog } from '../../entities/uom-catalog/uom-catalog.entity';
import { CreateProductUoMDto } from './dto/create-product-uom.dto';
import { UpdateProductUoMDto } from './dto/update-product-uom.dto';
import { SyncProductUoMsDto } from './dto/sync-product-uoms.dto';
import { UoMCatalogService } from '../uom-catalog/uom-catalog.service';
import { QueryUoMCatalogDto } from '../uom-catalog/dto/query-uom-catalog.dto';
import { PaginatedUoMCatalogDto } from '../uom-catalog/dto/paginated-uom-catalog.dto';
import { ProductUsageService } from './services/product-usage.service';

@Injectable()
export class ProductUoMService {
  constructor(
    @InjectRepository(ProductUoM)
    private readonly productUoMRepository: Repository<ProductUoM>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    private readonly uomCatalogService: UoMCatalogService,
    private readonly productUsage: ProductUsageService,
    private readonly dataSource: DataSource,
  ) {}

  async create(productId: string, dto: CreateProductUoMDto, tenantId: string): Promise<ProductUoM> {
    await this.requireProduct(productId, tenantId);
    // La unidad debe ser del catálogo de la organización (antes no se validaba).
    await this.uomCatalogService.findOne(dto.uom_catalog_id, tenantId);

    const existing = await this.productUoMRepository.findOne({
      where: { product_id: productId, uom_catalog_id: dto.uom_catalog_id },
    });
    if (existing) {
      throw new ConflictException('Esta unidad ya está asignada a este producto');
    }

    const existingBase = await this.productUoMRepository.findOne({
      where: { product_id: productId, is_base: true },
    });
    if (dto.is_base && existingBase) {
      throw new ConflictException('Ya existe una unidad base para este producto');
    }
    // Sin base todavía: la primera unidad queda como base para no dejar el producto sin conversión.
    const isBase = dto.is_base || !existingBase;

    const parentUomCatalogId = isBase
      ? null
      : await this.resolveParentUomCatalogId(productId, dto.parent_uom_id, dto.uom_catalog_id, tenantId);

    const productUoM = this.productUoMRepository.create({
      uom_catalog_id: dto.uom_catalog_id,
      factor: isBase ? 1 : dto.factor,
      is_base: isBase,
      parent_uom_id: parentUomCatalogId,
      product_id: productId,
    });

    return await this.productUoMRepository.save(productUoM);
  }

  /**
   * Catálogo UoM del tenant (misma forma que GET /api/uom-catalog) para pantallas de asignación.
   * Evita que GET .../uoms/catalog sea interpretado como GET .../uoms/:id con id=catalog.
   */
  async findCatalogForProduct(
    productId: string,
    query: QueryUoMCatalogDto,
    tenantId: string,
  ): Promise<PaginatedUoMCatalogDto> {
    await this.requireProduct(productId, tenantId);
    return this.uomCatalogService.findAll(query, tenantId);
  }

  async findAll(productId: string, tenantId: string): Promise<ProductUoM[]> {
    await this.requireProduct(productId, tenantId);
    return await this.productUoMRepository.find({
      where: { product_id: productId },
      relations: ['uom', 'parent_uom'],
      order: { is_base: 'DESC', created_at: 'ASC' },
    });
  }

  async findOne(id: string, productId: string, tenantId: string): Promise<ProductUoM> {
    await this.requireProduct(productId, tenantId);

    const productUoM = await this.productUoMRepository.findOne({
      where: { id, product_id: productId },
      relations: ['uom', 'parent_uom'],
    });

    if (!productUoM) {
      throw new NotFoundException(
        'Esa unidad ya no está asignada a este producto. Recarga la pestaña Unidades.',
      );
    }

    return productUoM;
  }

  /** Edición de una fila (se mantiene por compatibilidad; la UI usa `sync`). */
  async update(id: string, productId: string, dto: UpdateProductUoMDto, tenantId: string): Promise<ProductUoM> {
    const current = await this.findOne(id, productId, tenantId);
    const rows = await this.productUoMRepository.find({ where: { product_id: productId } });
    const items = rows.map((row) => {
      const base = { id: row.id, uom_catalog_id: row.uom_catalog_id, factor: row.factor, is_base: row.is_base, parent_uom_id: row.parent_uom_id };
      if (row.id !== current.id) {
        // Si esta fila pasa a ser base, la base anterior deja de serlo.
        return dto.is_base ? { ...base, is_base: false } : base;
      }
      return {
        ...base,
        ...(dto.uom_catalog_id !== undefined ? { uom_catalog_id: dto.uom_catalog_id } : {}),
        ...(dto.factor !== undefined ? { factor: dto.factor } : {}),
        ...(dto.is_base !== undefined ? { is_base: dto.is_base } : {}),
        ...(dto.parent_uom_id !== undefined ? { parent_uom_id: dto.parent_uom_id } : {}),
      };
    });
    await this.sync(productId, { uoms: items }, tenantId);
    return this.findOne(id, productId, tenantId);
  }

  /**
   * Guarda todas las unidades del producto en una transacción (PRD-05).
   * Antes la UI mandaba un POST/PATCH por fila en paralelo: al cambiar la base chocaban
   * ("Ya existe una UoM base") y quedaban filas creadas que la pantalla no conocía.
   * - Exactamente una base (factor 1, sin padre). Sin unidades repetidas.
   * - Una unidad ya usada (compras, ventas, inventario…) no cambia de unidad ni de factor.
   * - La base no se cambia si la base actual ya tiene registros.
   * - Las filas que no vienen en el cuerpo no se borran (borrar es DELETE explícito).
   */
  async sync(productId: string, dto: SyncProductUoMsDto, tenantId: string): Promise<ProductUoM[]> {
    await this.requireProduct(productId, tenantId);
    const items = dto.uoms.map((item) => ({
      ...item,
      id: item.id?.trim() || null,
      factor: item.is_base ? 1 : Number(item.factor),
    }));

    const bases = items.filter((item) => item.is_base);
    if (bases.length !== 1) {
      throw new BadRequestException('Marca exactamente una unidad como base.');
    }
    const catalogIds = items.map((item) => item.uom_catalog_id);
    if (new Set(catalogIds).size !== catalogIds.length) {
      throw new BadRequestException('Hay una unidad repetida. Cada unidad se asigna una sola vez al producto.');
    }
    const catalogs = await this.dataSource.getRepository(UoMCatalog).find({
      where: { id: In(catalogIds), tenant_id: tenantId },
    });
    const catalogNames = new Map(catalogs.map((catalog) => [catalog.id, catalog.name]));
    const missing = catalogIds.find((id) => !catalogNames.has(id));
    if (missing) {
      throw new BadRequestException('Una de las unidades elegidas ya no existe en el catálogo de unidades.');
    }

    await this.dataSource.transaction(async (manager) => {
      const existing = await manager.find(ProductUoM, {
        where: { product_id: productId },
        lock: { mode: 'pessimistic_write' },
      });
      const byId = new Map(existing.map((row) => [row.id, row]));
      const unknown = items.find((item) => item.id && !byId.has(item.id));
      if (unknown) {
        throw new BadRequestException(
          'Una de las unidades ya no está asignada a este producto. Recarga la pestaña Unidades.',
        );
      }
      // Una fila nueva no puede repetir una unidad que ya tiene otra fila que no viene en el cuerpo.
      const sentIds = new Set(items.filter((item) => item.id).map((item) => item.id as string));
      for (const row of existing) {
        if (sentIds.has(row.id)) continue;
        if (catalogIds.includes(row.uom_catalog_id)) {
          throw new ConflictException(
            `${catalogNames.get(row.uom_catalog_id) ?? 'Esa unidad'} ya está asignada a este producto.`,
          );
        }
        if (row.is_base) {
          throw new BadRequestException('Incluye la unidad base actual al guardar las unidades.');
        }
      }

      // Cambios sobre unidades ya usadas.
      const currentBase = existing.find((row) => row.is_base) ?? null;
      for (const item of items) {
        if (!item.id) continue;
        const row = byId.get(item.id)!;
        const changesMeaning =
          row.uom_catalog_id !== item.uom_catalog_id || Number(row.factor) !== Number(item.factor);
        if (!changesMeaning) continue;
        const usage = await this.productUsage.getProductUomUsage(row, manager);
        if (usage.total > 0) {
          const name = catalogNames.get(row.uom_catalog_id) ?? (await this.catalogName(manager, row.uom_catalog_id));
          throw new BadRequestException(
            `No se puede cambiar la unidad o el factor de "${name}": ya se usa en ${this.productUsage.describe(usage)}. ` +
              'Agrega una unidad nueva con el factor correcto.',
          );
        }
      }
      const nextBase = bases[0];
      if (currentBase && nextBase.id !== currentBase.id) {
        const usage = await this.productUsage.getProductUomUsage(currentBase, manager);
        if (usage.total > 0) {
          const name = await this.catalogName(manager, currentBase.uom_catalog_id);
          throw new BadRequestException(
            `No se puede cambiar la unidad base: "${name}" ya se usa en ${this.productUsage.describe(usage)}.`,
          );
        }
      }

      // Se guarda primero sin padre y luego se resuelven los padres (pueden apuntar a filas nuevas).
      const savedIdsByCatalog = new Map<string, string>();
      for (const item of items) {
        if (item.id) {
          await manager.update(
            ProductUoM,
            { id: item.id, product_id: productId },
            { uom_catalog_id: item.uom_catalog_id, factor: item.factor, is_base: item.is_base },
          );
          savedIdsByCatalog.set(item.uom_catalog_id, item.id);
        } else {
          const created = await manager.save(
            ProductUoM,
            manager.create(ProductUoM, {
              product_id: productId,
              uom_catalog_id: item.uom_catalog_id,
              factor: item.factor,
              is_base: item.is_base,
              parent_uom_id: null,
            }),
          );
          savedIdsByCatalog.set(item.uom_catalog_id, created.id);
        }
      }

      for (const item of items) {
        const parentCatalogId = item.is_base
          ? null
          : this.resolveParentInSync(item.parent_uom_id, item.uom_catalog_id, byId, catalogIds);
        await manager.update(
          ProductUoM,
          { id: savedIdsByCatalog.get(item.uom_catalog_id)!, product_id: productId },
          { parent_uom_id: parentCatalogId },
        );
      }
    });

    return this.findAll(productId, tenantId);
  }

  /**
   * Quita una unidad del producto. No se permite si es la base o si ya se usó (dice dónde).
   * Sus precios y costos se borran con ella (FK en cascada); los descuentos y los renglones
   * de borradores de actualización de precios de esa unidad también se borran.
   */
  async remove(id: string, productId: string, tenantId: string): Promise<void> {
    const productUoM = await this.findOne(id, productId, tenantId);
    const name = productUoM.uom?.name ?? 'Esta unidad';

    if (productUoM.is_base) {
      throw new BadRequestException(
        `No se puede eliminar "${name}" porque es la unidad base. Marca otra unidad como base primero.`,
      );
    }

    await this.dataSource.transaction(async (manager) => {
      const usage = await this.productUsage.getProductUomUsage(productUoM, manager);
      if (usage.total > 0) {
        throw new BadRequestException(
          `No se puede eliminar "${name}": ya se usa en ${this.productUsage.describe(usage)}.`,
        );
      }
      // FK SET NULL convertiría el descuento en "todas las unidades": se borra en su lugar.
      await manager.delete(ProductDiscount, { product_id: productId, product_uom_id: id });
      await manager.query(
        `DELETE i FROM price_list_version_items i
         INNER JOIN price_list_versions v ON v.id = i.version_id
         WHERE i.product_uom_id = ? AND v.status = 'draft'`,
        [id],
      );
      // Hijas que apuntaban a esta unidad como padre quedan colgadas de la base.
      await manager.update(
        ProductUoM,
        { product_id: productId, parent_uom_id: productUoM.uom_catalog_id },
        { parent_uom_id: null },
      );
      await manager.delete(ProductUoM, { id, product_id: productId });
    });
  }

  private async requireProduct(productId: string, tenantId: string): Promise<Product> {
    const product = await this.productRepository.findOne({
      where: { id: productId, tenant_id: tenantId },
    });
    if (!product) {
      throw new NotFoundException(`Producto con ID ${productId} no encontrado`);
    }
    return product;
  }

  private async catalogName(manager: EntityManager, catalogId: string): Promise<string> {
    const catalog = await manager.findOne(UoMCatalog, { where: { id: catalogId } });
    return catalog?.name ?? 'la unidad';
  }

  /** Padre dentro de `sync`: acepta uom_catalog.id de otra fila del cuerpo o product_uoms.id guardado. */
  private resolveParentInSync(
    parentUomId: string | null | undefined,
    childCatalogId: string,
    existingById: Map<string, ProductUoM>,
    catalogIds: string[],
  ): string | null {
    const raw = parentUomId?.trim();
    if (!raw) return null;
    const parentCatalogId = existingById.get(raw)?.uom_catalog_id ?? raw;
    if (parentCatalogId === childCatalogId) {
      throw new BadRequestException('Una unidad no puede ser padre de sí misma.');
    }
    if (!catalogIds.includes(parentCatalogId)) {
      throw new BadRequestException('La unidad padre debe ser otra unidad de este mismo producto.');
    }
    return parentCatalogId;
  }

  /**
   * `parent_uom_id` en BD referencia `uom_catalog.id`.
   * La UI suele enviar el id de la fila en `product_uoms` del padre; se resuelve a su `uom_catalog_id`.
   * También se acepta directamente un `uom_catalog.id`.
   */
  private async resolveParentUomCatalogId(
    productId: string,
    parentUomId: string | null | undefined,
    childUomCatalogId: string,
    tenantId: string,
  ): Promise<string | null> {
    if (parentUomId === undefined || parentUomId === null || parentUomId === '') {
      return null;
    }

    const parentAsProductUom = await this.productUoMRepository.findOne({
      where: { id: parentUomId, product_id: productId },
    });

    if (parentAsProductUom) {
      if (parentAsProductUom.uom_catalog_id === childUomCatalogId) {
        throw new BadRequestException('Una unidad no puede ser padre de sí misma');
      }
      return parentAsProductUom.uom_catalog_id;
    }

    try {
      await this.uomCatalogService.findOne(parentUomId, tenantId);
    } catch {
      throw new BadRequestException('La unidad padre debe ser otra unidad de este mismo producto.');
    }

    if (parentUomId === childUomCatalogId) {
      throw new BadRequestException('Una unidad no puede ser padre de sí misma');
    }

    return parentUomId;
  }
}
