import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { CustomerProduct } from '../../../entities/customers/customer-product.entity';
import { Customer } from '../../../entities/customers/customer.entity';
import { Product } from '../../../entities/products/product.entity';

export interface CustomerProductView {
  product_id: string;
  name: string;
  sku: string | null;
  is_active: boolean;
}

/** Productos de interés del cliente. */
@Injectable()
export class CustomerProductService {
  constructor(
    @InjectRepository(CustomerProduct)
    private readonly links: Repository<CustomerProduct>,
    @InjectRepository(Customer)
    private readonly customers: Repository<Customer>,
    @InjectRepository(Product)
    private readonly products: Repository<Product>,
  ) {}

  async list(tenantId: string, customerId: number): Promise<{ products: CustomerProductView[] }> {
    await this.requireCustomer(tenantId, customerId);
    const ids = await this.productIds(tenantId, customerId);
    if (!ids.length) return { products: [] };
    const rows = await this.products.find({
      where: { tenant_id: tenantId, id: In(ids) },
      select: { id: true, name: true, sku: true, is_active: true },
      order: { name: 'ASC' },
    });
    return {
      products: rows.map((row) => ({
        product_id: row.id,
        name: row.name,
        sku: row.sku ?? null,
        is_active: Boolean(row.is_active),
      })),
    };
  }

  /** Reemplaza la lista completa. */
  async replace(tenantId: string, customerId: number, userId: string, productIds: string[]) {
    await this.requireCustomer(tenantId, customerId);
    if (productIds.length) {
      const known = await this.products.count({ where: { tenant_id: tenantId, id: In(productIds) } });
      if (known !== productIds.length) throw new BadRequestException('Uno de los productos ya no existe.');
    }
    const current = new Set(await this.productIds(tenantId, customerId));
    const wanted = new Set(productIds);
    const removed = [...current].filter((id) => !wanted.has(id));
    const added = productIds.filter((id) => !current.has(id));
    await this.links.manager.transaction(async (manager) => {
      const repo = manager.getRepository(CustomerProduct);
      if (removed.length) {
        await repo.delete({ tenant_id: tenantId, customer_id: customerId, product_id: In(removed) });
      }
      if (added.length) {
        await repo.insert(
          added.map((product_id) => ({ tenant_id: tenantId, customer_id: customerId, product_id, created_by: userId })),
        );
      }
    });
    return this.list(tenantId, customerId);
  }

  async productIds(tenantId: string, customerId: number): Promise<string[]> {
    const rows = await this.links.find({
      where: { tenant_id: tenantId, customer_id: customerId },
      select: { id: true, product_id: true },
    });
    return rows.map((row) => row.product_id);
  }

  private async requireCustomer(tenantId: string, id: number): Promise<void> {
    if (!(await this.customers.exist({ where: { id, tenant_id: tenantId } }))) {
      throw new NotFoundException('Cliente no encontrado');
    }
  }
}
