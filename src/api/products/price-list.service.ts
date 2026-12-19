import { BadRequestException, Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { PriceList } from '../../entities/products/price-list.entity';
import { CreatePriceListDto } from './dto/create-price-list.dto';
import { UpdatePriceListDto } from './dto/update-price-list.dto';
import { isSubmoduleEnabled } from '../rbac/utils/tenant-submodule.util';

/** Submódulo «Listas por razón social» (hijo de Productos). */
export const PRICE_LISTS_BY_FISCAL_SUBMODULE = 'price_lists_by_fiscal';
/** Submódulo «Listas por sucursal» (hijo de Productos). */
export const PRICE_LISTS_BY_BRANCH_SUBMODULE = 'price_lists_by_branch';

export type PriceListView = PriceList & { razon_social: string | null; sucursal: string | null };

@Injectable()
export class PriceListService {
  constructor(
    @InjectRepository(PriceList)
    private readonly priceListRepository: Repository<PriceList>,
  ) {}

  /** ¿La organización usa listas por razón social? */
  async byFiscalEnabled(tenantId: string): Promise<boolean> {
    return isSubmoduleEnabled((sql, params) => this.priceListRepository.manager.query(sql, params), tenantId, PRICE_LISTS_BY_FISCAL_SUBMODULE);
  }

  /** La razón social debe ser de la organización. Devuelve el id limpio o null (= todas). */
  private async resolveFiscal(tenantId: string, fiscalId: string | null | undefined): Promise<string | null> {
    const id = String(fiscalId ?? '').trim();
    if (!id) return null;
    const rows: unknown[] = await this.priceListRepository.manager.query(
      'SELECT id FROM fiscal_configurations WHERE id = ? AND tenant_id = ? LIMIT 1',
      [id, tenantId],
    );
    if (!rows.length) throw new BadRequestException('La razón social no pertenece a la organización');
    return id;
  }

  /**
   * La sucursal debe ser de la organización y, si la lista tiene razón social, de esa razón.
   * Devuelve el id limpio o null (= todas las sucursales).
   */
  private async resolveBranch(
    tenantId: string,
    branchId: string | null | undefined,
    fiscalId: string | null,
  ): Promise<string | null> {
    const id = String(branchId ?? '').trim();
    if (!id) return null;
    const rows: { id: string; fiscal_configuration_id: string }[] = await this.priceListRepository.manager.query(
      `SELECT b.id, b.fiscal_configuration_id
         FROM billing_branches b
         JOIN fiscal_configurations f ON f.id = b.fiscal_configuration_id
        WHERE b.id = ? AND f.tenant_id = ? LIMIT 1`,
      [id, tenantId],
    );
    if (!rows.length) throw new BadRequestException('La sucursal no pertenece a la organización');
    if (fiscalId && rows[0].fiscal_configuration_id !== fiscalId) {
      throw new BadRequestException('La sucursal es de otra razón social');
    }
    return id;
  }

  async create(dto: CreatePriceListDto, tenantId: string): Promise<PriceList> {
    const fiscalId = await this.resolveFiscal(tenantId, dto.fiscal_configuration_id);
    const branchId = await this.resolveBranch(tenantId, dto.billing_branch_id, fiscalId);
    if (!fiscalId && (await this.byFiscalEnabled(tenantId))) {
      throw new BadRequestException('Elige la razón social de la lista');
    }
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
          fiscal_configuration_id: fiscalId,
          billing_branch_id: branchId,
        }),
      );

      // Número automático: al final (L1, L2…). Si se pidió uno, entra ahí y las demás se recorren.
      await this.placeAt(manager, tenantId, priceList.id, dto.list_number ?? null);
      return this.normalize(await repo.findOneOrFail({ where: { id: priceList.id } }));
    });
  }

  /**
   * Listas con su razón social y sucursal. `fiscalId` / `branchId`: solo las de esa razón o sucursal
   * y las de todas.
   */
  async findAll(tenantId: string, fiscalId?: string | null, branchId?: string | null): Promise<PriceListView[]> {
    const rows = await this.priceListRepository.find({
      where: { tenant_id: tenantId },
    });
    const names = await this.fiscalNames(tenantId);
    const branches = await this.branchNames(tenantId);
    const filtered = rows
      .filter((row) => !fiscalId || !row.fiscal_configuration_id || row.fiscal_configuration_id === fiscalId)
      .filter((row) => !branchId || !row.billing_branch_id || row.billing_branch_id === branchId);
    return filtered
      .map((row) => ({
        ...this.normalize(row),
        razon_social: row.fiscal_configuration_id ? names.get(row.fiscal_configuration_id) ?? null : null,
        sucursal: row.billing_branch_id ? branches.get(row.billing_branch_id) ?? null : null,
      }))
      .sort((a, b) => {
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
    if (dto.fiscal_configuration_id !== undefined) {
      const fiscalId = await this.resolveFiscal(tenantId, dto.fiscal_configuration_id);
      if (!fiscalId && (await this.byFiscalEnabled(tenantId))) {
        throw new BadRequestException('Elige la razón social de la lista');
      }
      priceList.fiscal_configuration_id = fiscalId;
    }
    if (dto.billing_branch_id !== undefined) {
      priceList.billing_branch_id = await this.resolveBranch(
        tenantId,
        dto.billing_branch_id,
        priceList.fiscal_configuration_id ?? null,
      );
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

  /**
   * Duplica la lista con todos sus precios (por producto y unidad). Sirve para dar a otra razón
   * social los mismos precios y luego ajustarlos. La copia queda al final de la numeración.
   */
  async duplicate(
    id: string,
    tenantId: string,
    input: { name: string; fiscal_configuration_id?: string | null; billing_branch_id?: string | null },
  ): Promise<PriceListView> {
    const source = await this.findOne(id, tenantId);
    const name = String(input.name ?? '').trim();
    if (!name) throw new BadRequestException('Escribe el nombre de la lista nueva');
    const taken = await this.priceListRepository.findOne({ where: { tenant_id: tenantId, name } });
    if (taken) throw new ConflictException(`Lista de precios "${name}" ya existe`);
    const fiscalId =
      input.fiscal_configuration_id === undefined
        ? source.fiscal_configuration_id ?? null
        : await this.resolveFiscal(tenantId, input.fiscal_configuration_id);
    if (!fiscalId && (await this.byFiscalEnabled(tenantId))) {
      throw new BadRequestException('Elige la razón social de la lista nueva');
    }
    const branchId =
      input.billing_branch_id === undefined
        ? source.billing_branch_id ?? null
        : await this.resolveBranch(tenantId, input.billing_branch_id, fiscalId);

    const created = await this.priceListRepository.manager.transaction(async (manager) => {
      const repo = manager.getRepository(PriceList);
      const copy = await repo.save(
        repo.create({
          name,
          description: source.description,
          list_number: null,
          margin_percent: source.margin_percent ?? null,
          tenant_id: tenantId,
          is_active: true,
          is_margin_default: false,
          fiscal_configuration_id: fiscalId,
          billing_branch_id: branchId,
        }),
      );
      // Mismas columnas que product_prices, con id nuevo y la lista nueva.
      const columns: { Field: string }[] = await manager.query('SHOW COLUMNS FROM product_prices');
      const fields = columns.map((column) => column.Field).filter((field) => !['id', 'price_list_id', 'created_at', 'updated_at'].includes(field));
      const rows: Record<string, unknown>[] = await manager.query(
        `SELECT ${fields.map((field) => `\`${field}\``).join(', ')} FROM product_prices WHERE price_list_id = ?`,
        [source.id],
      );
      for (let index = 0; index < rows.length; index += 200) {
        const chunk = rows.slice(index, index + 200);
        const placeholders = chunk.map(() => `(${['?', '?', ...fields.map(() => '?'), 'NOW()', 'NOW()'].join(', ')})`).join(', ');
        const params = chunk.flatMap((row) => [uuidv4(), copy.id, ...fields.map((field) => row[field])]);
        await manager.query(
          `INSERT INTO product_prices (id, price_list_id, ${fields.map((field) => `\`${field}\``).join(', ')}, created_at, updated_at) VALUES ${placeholders}`,
          params,
        );
      }
      await this.placeAt(manager, tenantId, copy.id, null);
      return copy.id;
    });
    const names = await this.fiscalNames(tenantId);
    const saved = this.normalize(await this.priceListRepository.findOneOrFail({ where: { id: created } }));
    const branches = await this.branchNames(tenantId);
    return {
      ...saved,
      razon_social: saved.fiscal_configuration_id ? names.get(saved.fiscal_configuration_id) ?? null : null,
      sucursal: saved.billing_branch_id ? branches.get(saved.billing_branch_id) ?? null : null,
    };
  }

  private async branchNames(tenantId: string): Promise<Map<string, string>> {
    const rows: { id: string; code: string }[] = await this.priceListRepository.manager.query(
      `SELECT b.id, b.code
         FROM billing_branches b
         JOIN fiscal_configurations f ON f.id = b.fiscal_configuration_id
        WHERE f.tenant_id = ?`,
      [tenantId],
    );
    return new Map(rows.map((row) => [row.id, row.code]));
  }

  private async fiscalNames(tenantId: string): Promise<Map<string, string>> {
    const rows: { id: string; razon_social: string }[] = await this.priceListRepository.manager.query(
      'SELECT id, razon_social FROM fiscal_configurations WHERE tenant_id = ?',
      [tenantId],
    );
    return new Map(rows.map((row) => [row.id, row.razon_social]));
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
