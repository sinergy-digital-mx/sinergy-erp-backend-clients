import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Warehouse } from '../../entities/warehouse/warehouse.entity';
import { CreateWarehouseDto } from './dto/create-warehouse.dto';
import { UpdateWarehouseDto } from './dto/update-warehouse.dto';
import { QueryWarehouseDto } from './dto/query-warehouse.dto';
import { PaginatedWarehouseDto } from './dto/paginated-warehouse.dto';
import { normalizeDocumentPrefix } from '../../common/utils/document-prefix.util';
import { randomUUID } from 'crypto';
import {
  assertWarehouseLocation,
  mapWarehousePersistError,
} from './utils/warehouse-address.util';
import { assertWarehousesRemovable } from './utils/warehouse-usage.util';

@Injectable()
export class WarehouseService {
  constructor(
    @InjectRepository(Warehouse)
    private repo: Repository<Warehouse>,
  ) {}

  async create(dto: CreateWarehouseDto, tenantId: string): Promise<Warehouse> {
    const prefix = normalizeDocumentPrefix(dto.prefix);
    const location = assertWarehouseLocation(dto);
    const warehouse = this.repo.create({
      ...dto,
      ...location,
      prefix,
      tenant_id: tenantId,
      status: dto.status || 'active',
    });
    warehouse.code = dto.code?.trim() || warehouse.id || randomUUID();
    try {
      return await this.repo.save(warehouse);
    } catch (error) {
      mapWarehousePersistError(error, dto.name);
    }
  }

  async findAll(
    tenantId: string,
    query?: QueryWarehouseDto,
  ): Promise<PaginatedWarehouseDto> {
    let page = Number(query?.page) || 1;
    let limit = Number(query?.limit) || 20;

    if (page < 1) page = 1;
    if (limit < 1) limit = 1;
    if (limit > 100) limit = 100;

    const skip = (page - 1) * limit;

    const queryBuilder = this.repo
      .createQueryBuilder('warehouse')
      .leftJoinAndSelect('warehouse.billing_branch', 'billing_branch')
      .leftJoinAndSelect('billing_branch.fiscal_configuration', 'fiscal_configuration')
      .where('warehouse.tenant_id = :tenantId', { tenantId });

    if (query?.search) {
      queryBuilder.andWhere(
        '(LOWER(warehouse.name) LIKE LOWER(:search) OR LOWER(warehouse.code) LIKE LOWER(:search))',
        { search: `%${query.search}%` }
      );
    }

    if (query?.status) {
      queryBuilder.andWhere('warehouse.status = :status', {
        status: query.status,
      });
    }

    if (query?.state) {
      queryBuilder.andWhere('warehouse.state = :state', { state: query.state });
    }

    if (query?.country) {
      queryBuilder.andWhere('warehouse.country = :country', {
        country: query.country,
      });
    }

    if (query?.billing_branch_id) {
      queryBuilder.andWhere('warehouse.billing_branch_id = :billing_branch_id', {
        billing_branch_id: query.billing_branch_id,
      });
    }

    if (query?.code) {
      queryBuilder.andWhere('warehouse.code = :code', { code: query.code });
    }

    queryBuilder.orderBy('warehouse.created_at', 'DESC');

    const total = await queryBuilder.getCount();
    const data = await queryBuilder.skip(skip).take(limit).getMany();

    const totalPages = Math.ceil(total / limit);

    return {
      data,
      total,
      page,
      limit,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    };
  }

  async findOne(id: string, tenantId: string): Promise<Warehouse> {
    const warehouse = await this.repo.findOne({
      where: { id, tenant_id: tenantId },
      relations: ['billing_branch', 'billing_branch.fiscal_configuration'],
    });

    if (!warehouse) {
      throw new NotFoundException(`Almacén con ID ${id} no encontrado`);
    }

    return warehouse;
  }

  async update(
    id: string,
    dto: UpdateWarehouseDto,
    tenantId: string,
  ): Promise<Warehouse> {
    const warehouse = await this.findOne(id, tenantId);
    const prefix =
      dto.prefix !== undefined
        ? normalizeDocumentPrefix(dto.prefix)
        : warehouse.prefix;
    Object.assign(warehouse, dto, { prefix });
    const location = assertWarehouseLocation(warehouse);
    Object.assign(warehouse, location);
    try {
      return await this.repo.save(warehouse);
    } catch (error) {
      mapWarehousePersistError(error, warehouse.name);
    }
  }

  async remove(id: string, tenantId: string): Promise<void> {
    const warehouse = await this.findOne(id, tenantId);
    await assertWarehousesRemovable(
      (sql, params) => this.repo.query(sql, params as any[]),
      [warehouse],
    );
    await this.repo.remove(warehouse);
  }
}
