import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { PriceList } from '../../entities/products/price-list.entity';
import { CreatePriceListDto } from './dto/create-price-list.dto';
import { UpdatePriceListDto } from './dto/update-price-list.dto';

@Injectable()
export class PriceListService {
  constructor(
    @InjectRepository(PriceList)
    private readonly priceListRepository: Repository<PriceList>,
  ) {}

  async create(dto: CreatePriceListDto, tenantId: string): Promise<PriceList> {
    const existing = await this.priceListRepository.findOne({
      where: { tenant_id: tenantId, name: dto.name },
    });

    if (existing) {
      throw new ConflictException(`Lista de precios "${dto.name}" ya existe`);
    }

    return this.priceListRepository.manager.transaction(async (manager) => {
      const repo = manager.getRepository(PriceList);
      if (dto.is_margin_default === true) {
        await repo.update({ tenant_id: tenantId }, { is_margin_default: false });
      }

      const priceList = await repo.save(
        repo.create({
          name: dto.name,
          description: dto.description,
          list_number: null,
          margin_percent: dto.margin_percent ?? null,
          tenant_id: tenantId,
          is_active: true,
          is_margin_default: dto.is_margin_default === true,
        }),
      );

      // Número automático: al final (L1, L2…). Si se pidió uno, entra ahí y las demás se recorren.
      await this.placeAt(manager, tenantId, priceList.id, dto.list_number ?? null);
      return this.normalize(await repo.findOneOrFail({ where: { id: priceList.id } }));
    });
  }

  async findAll(tenantId: string): Promise<PriceList[]> {
    const rows = await this.priceListRepository.find({
      where: { tenant_id: tenantId },
    });
    return rows.map((row) => this.normalize(row)).sort((a, b) => {
      const aNumber = a.list_number == null ? Number.MAX_SAFE_INTEGER : a.list_number;
      const bNumber = b.list_number == null ? Number.MAX_SAFE_INTEGER : b.list_number;
      if (aNumber !== bNumber) return aNumber - bNumber;
      return a.name.localeCompare(b.name, 'es');
    });
  }

  async findOne(id: string, tenantId: string): Promise<PriceList> {
    const priceList = await this.priceListRepository.findOne({
      where: { id, tenant_id: tenantId },
    });

    if (!priceList) {
      throw new NotFoundException(`Lista de precios con ID ${id} no encontrada`);
    }

    return this.normalize(priceList);
  }

  async update(id: string, dto: UpdatePriceListDto, tenantId: string): Promise<PriceList> {
    const priceList = await this.findOne(id, tenantId);

    if (dto.name && dto.name !== priceList.name) {
      const existing = await this.priceListRepository.findOne({
        where: { tenant_id: tenantId, name: dto.name },
      });

      if (existing) {
        throw new ConflictException(`Lista de precios "${dto.name}" ya existe`);
      }
    }

    if (dto.name !== undefined) priceList.name = dto.name;
    if (dto.description !== undefined) priceList.description = dto.description;
    if (dto.margin_percent !== undefined) priceList.margin_percent = dto.margin_percent;
    if (dto.is_margin_default !== undefined) {
      priceList.is_margin_default = dto.is_margin_default === true;
    }

    return this.priceListRepository.manager.transaction(async (manager) => {
      const repo = manager.getRepository(PriceList);
      if (dto.is_margin_default === true) {
        await repo.update({ tenant_id: tenantId }, { is_margin_default: false });
      }
      const { list_number: _ignored, ...fields } = priceList;
      await repo.save({ ...fields, id: priceList.id });

      // Cambiar el número mueve la lista a esa posición y recorre las demás.
      if (dto.list_number != null && dto.list_number !== priceList.list_number) {
        await this.placeAt(manager, tenantId, priceList.id, dto.list_number);
      }
      return this.normalize(await repo.findOneOrFail({ where: { id: priceList.id } }));
    });
  }

  /**
   * Deja los números de lista consecutivos (1..n) por organización.
   * `target` = posición deseada para `listId` (null = al final si no tiene número, o donde está).
   */
  private async placeAt(
    manager: EntityManager,
    tenantId: string,
    listId: string | null,
    target: number | null,
  ): Promise<void> {
    const repo = manager.getRepository(PriceList);
    const rows = (await repo.find({ where: { tenant_id: tenantId } })).map((row) => this.normalize(row));
    rows.sort((a, b) => {
      const aNumber = a.list_number ?? Number.MAX_SAFE_INTEGER;
      const bNumber = b.list_number ?? Number.MAX_SAFE_INTEGER;
      if (aNumber !== bNumber) return aNumber - bNumber;
      const aTime = new Date(a.created_at as unknown as string).getTime() || 0;
      const bTime = new Date(b.created_at as unknown as string).getTime() || 0;
      return aTime - bTime || a.name.localeCompare(b.name, 'es');
    });

    const ordered = rows.filter((row) => row.id !== listId);
    const moving = rows.find((row) => row.id === listId);
    if (moving) {
      const index =
        target == null
          ? moving.list_number == null
            ? ordered.length
            : Math.min(rows.indexOf(moving), ordered.length)
          : Math.min(Math.max(target, 1), ordered.length + 1) - 1;
      ordered.splice(index, 0, moving);
    }

    for (const [index, row] of ordered.entries()) {
      const number = index + 1;
      if (row.list_number !== number) {
        await repo.update({ id: row.id, tenant_id: tenantId }, { list_number: number });
      }
    }
  }

  private normalize(list: PriceList): PriceList {
    list.list_number = list.list_number == null ? null : Number(list.list_number);
    list.margin_percent = list.margin_percent == null ? null : Number(list.margin_percent);
    list.is_margin_default = list.is_margin_default === true || Number(list.is_margin_default) === 1;
    return list;
  }

  async remove(id: string, tenantId: string): Promise<void> {
    const priceList = await this.findOne(id, tenantId);
    await this.priceListRepository.manager.transaction(async (manager) => {
      await manager.getRepository(PriceList).remove(priceList);
      // Las que seguían bajan un número para no dejar huecos.
      await this.placeAt(manager, tenantId, null, null);
    });
  }
}
