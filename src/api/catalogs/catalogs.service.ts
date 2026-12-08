import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Catalog, CatalogType } from '../../entities/catalog.entity';

@Injectable()
export class CatalogsService {
  constructor(
    @InjectRepository(Catalog)
    private catalogRepo: Repository<Catalog>,
  ) {}

  /**
   * Claves del SAT (c_ClaveProdServ): por inicio de clave si escriben dígitos, si no por
   * descripción o palabras similares. Solo vigentes; máximo 30.
   */
  async searchSatProductKeys(raw: string) {
    const query = raw.trim();
    if (query.length < 2) return [];
    const digits = /^\d+$/.test(query);
    const like = `%${query.replace(/[%_\\]/g, (char) => `\\${char}`)}%`;
    const rows: Array<{ code: string; description: string; similar_words: string | null }> =
      await this.catalogRepo.manager.query(
        digits
          ? `SELECT code, description, similar_words FROM sat_product_keys
             WHERE code LIKE ? AND (valid_to IS NULL OR valid_to >= CURDATE())
             ORDER BY code LIMIT 30`
          : `SELECT code, description, similar_words FROM sat_product_keys
             WHERE (description LIKE ? OR similar_words LIKE ?) AND (valid_to IS NULL OR valid_to >= CURDATE())
             ORDER BY (description LIKE ?) DESC, CHAR_LENGTH(description), code LIMIT 30`,
        digits ? [`${query}%`] : [like, like, `${query}%`],
      );
    return rows;
  }

  async getSatProductKey(code: string) {
    const rows: Array<{ code: string; description: string; similar_words: string | null; valid_to: string | null }> =
      await this.catalogRepo.manager.query(
        `SELECT code, description, similar_words, valid_to FROM sat_product_keys WHERE code = ? LIMIT 1`,
        [code.trim()],
      );
    if (!rows.length) throw new NotFoundException(`La clave SAT ${code} no existe en el catálogo del SAT.`);
    return rows[0];
  }

  async findByType(catalogType: CatalogType) {
    return this.catalogRepo.find({
      where: { catalog_type: catalogType, is_active: true },
      order: { sort_order: 'ASC', name: 'ASC' },
    });
  }

  async findByTypeAndCode(catalogType: CatalogType, code: string) {
    return this.catalogRepo.findOne({
      where: { catalog_type: catalogType, code, is_active: true },
    });
  }

  async search(catalogType: CatalogType, query: string) {
    return this.catalogRepo
      .createQueryBuilder('c')
      .where('c.catalog_type = :type', { type: catalogType })
      .andWhere('c.is_active = :active', { active: true })
      .andWhere(
        '(LOWER(c.name) LIKE LOWER(:query) OR c.code LIKE :query OR c.value LIKE :query)',
        { query: `%${query}%` }
      )
      .orderBy('c.sort_order', 'ASC')
      .addOrderBy('c.name', 'ASC')
      .getMany();
  }

  async findAll(catalogType?: CatalogType) {
    const query = this.catalogRepo
      .createQueryBuilder('c')
      .where('c.is_active = :active', { active: true });

    if (catalogType) {
      query.andWhere('c.catalog_type = :type', { type: catalogType });
    }

    return query
      .orderBy('c.catalog_type', 'ASC')
      .addOrderBy('c.sort_order', 'ASC')
      .addOrderBy('c.name', 'ASC')
      .getMany();
  }
}
