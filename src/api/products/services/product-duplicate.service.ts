import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager, EntityTarget, ObjectLiteral } from 'typeorm';
import { Product } from '../../../entities/products/product.entity';
import { ProductUoM } from '../../../entities/products/product-uom.entity';
import { ProductPrice } from '../../../entities/products/product-price.entity';
import { ProductVendorCost } from '../../../entities/products/product-vendor-cost.entity';
import { ProductDiscount } from '../../../entities/products/product-discount.entity';
import { ProductAttributeAssignment } from '../../../entities/products/product-attribute-assignment.entity';
import { OPEN_TRANSFER_STATUSES } from '../../../entities/inventory/inventory-transfer-status.enum';

export interface ProductDuplicateResult {
  product_id: string;
  source_product_id: string;
  source_deactivated: boolean;
  /** Por qué el original sigue activo (tiene inventario o transferencias abiertas). */
  source_kept_active_reason: string | null;
}

/**
 * PRD-03 · "Duplicar con otro SKU": cuando el SKU ya no se puede cambiar (el producto tiene
 * registros), se crea una copia con otro SKU (datos, unidades, precios, costos, descuentos y
 * atributos) y se desactiva el original si no tiene existencia ni transferencias abiertas.
 * La foto y el SKU externo no se copian (son únicos por producto).
 */
@Injectable()
export class ProductDuplicateService {
  constructor(private readonly dataSource: DataSource) {}

  async duplicate(sourceId: string, rawSku: string, tenantId: string): Promise<ProductDuplicateResult> {
    const sku = rawSku?.trim();
    if (!sku) {
      throw new BadRequestException('Escribe el SKU del producto nuevo.');
    }

    return this.dataSource.transaction(async (manager) => {
      const source = await manager.findOne(Product, { where: { id: sourceId, tenant_id: tenantId } });
      if (!source) {
        throw new NotFoundException(`Producto con ID ${sourceId} no encontrado`);
      }
      if (sku === source.sku) {
        throw new BadRequestException('El producto nuevo necesita un SKU distinto al original.');
      }
      const taken = await manager.findOne(Product, { where: { tenant_id: tenantId, sku } });
      if (taken) {
        throw new ConflictException(`Ya existe un producto con SKU "${sku}"`);
      }

      const copy = await manager.save(
        Product,
        manager.create(Product, {
          tenant_id: tenantId,
          sku,
          external_sku: null,
          name: source.name,
          description: source.description,
          photo: null,
          is_active: true,
          is_special_order: source.is_special_order,
          item_kind: source.item_kind,
          category_id: source.category_id,
          subcategory_id: source.subcategory_id,
          sat_clave: source.sat_clave,
          invoice_description: source.invoice_description,
          sells_by_measure: source.sells_by_measure,
          sells_by_weight: source.sells_by_weight,
          measure_options: source.measure_options,
          freight_list_id: source.freight_list_id,
          target_margin_percent: source.target_margin_percent,
        }),
      );

      // Unidades: se conserva el id de catálogo (padre incluido); se mapea el id de fila.
      const uomIdMap = new Map<string, string>();
      const uoms = await manager.find(ProductUoM, { where: { product_id: source.id } });
      for (const uom of uoms) {
        const saved = await manager.save(
          ProductUoM,
          manager.create(ProductUoM, {
            product_id: copy.id,
            uom_catalog_id: uom.uom_catalog_id,
            factor: uom.factor,
            is_base: uom.is_base,
            parent_uom_id: uom.parent_uom_id,
          }),
        );
        uomIdMap.set(uom.id, saved.id);
      }

      await this.copyRows(manager, ProductPrice, source.id, copy.id, uomIdMap);
      await this.copyRows(manager, ProductVendorCost, source.id, copy.id, uomIdMap);
      await this.copyRows(manager, ProductDiscount, source.id, copy.id, uomIdMap);
      await this.copyRows(manager, ProductAttributeAssignment, source.id, copy.id, uomIdMap);

      const keptReason = await this.keepActiveReason(manager, tenantId, source.id);
      if (!keptReason && source.is_active) {
        await manager.update(Product, { id: source.id, tenant_id: tenantId }, { is_active: false });
      }

      return {
        product_id: copy.id,
        source_product_id: source.id,
        source_deactivated: !keptReason,
        source_kept_active_reason: keptReason,
      };
    });
  }

  /** Copia filas hijas cambiando `product_id` y, si aplica, `product_uom_id` a la unidad nueva. */
  private async copyRows<T extends ObjectLiteral>(
    manager: EntityManager,
    entity: EntityTarget<T>,
    sourceId: string,
    targetId: string,
    uomIdMap: Map<string, string>,
  ): Promise<void> {
    const rows = await manager.find(entity, { where: { product_id: sourceId } as never });
    for (const row of rows) {
      const { id: _id, created_at: _created, updated_at: _updated, ...rest } = row as ObjectLiteral;
      const data: ObjectLiteral = { ...rest, product_id: targetId };
      if ('product_uom_id' in data && data.product_uom_id) {
        const mapped = uomIdMap.get(String(data.product_uom_id));
        if (!mapped) continue;
        data.product_uom_id = mapped;
      }
      await manager.save(entity, manager.create(entity, data as never));
    }
  }

  /** Igual que el flujo de deshabilitar: con existencia o transferencias abiertas no se apaga solo. */
  private async keepActiveReason(manager: EntityManager, tenantId: string, productId: string): Promise<string | null> {
    const [stock] = (await manager.query(
      `SELECT COUNT(*) AS n FROM inv_s_batches WHERE tenant_id = ? AND product_id = ? AND available_quantity > 0`,
      [tenantId, productId],
    )) as Array<{ n: number | string }>;
    if (Number(stock?.n ?? 0) > 0) {
      return 'El producto original tiene inventario. Dalo de baja o transfiérelo y luego desactívalo.';
    }
    const [transfers] = (await manager.query(
      `SELECT COUNT(DISTINCT t.id) AS n
       FROM inv_s_inventory_transfers t
       INNER JOIN inv_s_inventory_transfer_lines l ON l.inventory_transfer_id = t.id
       INNER JOIN inv_s_batches b ON b.id = l.source_inventory_batch_id
       WHERE t.tenant_id = ? AND b.product_id = ? AND t.status IN (?)`,
      [tenantId, productId, [...OPEN_TRANSFER_STATUSES]],
    )) as Array<{ n: number | string }>;
    if (Number(transfers?.n ?? 0) > 0) {
      return 'El producto original tiene transferencias abiertas. Recíbelas o cancélalas y luego desactívalo.';
    }
    return null;
  }
}
