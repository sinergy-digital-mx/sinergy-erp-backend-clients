import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { PosSettings as PosSettingsRow } from '../../../entities/pos/pos-settings.entity';

export interface PosSettingsView {
  weigh_enabled: boolean;
  cancel_needs_approval: boolean;
}

const DEFAULTS: PosSettingsView = { weigh_enabled: false, cancel_needs_approval: false };

/** Configuración del punto de venta de la organización (una fila por organización). */
@Injectable()
export class PosSettingsService {
  constructor(@InjectRepository(PosSettingsRow) private readonly repo: Repository<PosSettingsRow>) {}

  async get(tenantId: string): Promise<PosSettingsView> {
    try {
      const row = await this.repo.findOne({ where: { tenant_id: tenantId } });
      return row ? this.view(row) : { ...DEFAULTS };
    } catch (error) {
      if (this.isMissingTable(error)) return { ...DEFAULTS };
      throw error;
    }
  }

  async update(tenantId: string, userId: string, patch: Partial<PosSettingsView>): Promise<PosSettingsView> {
    try {
      const existing = await this.repo.findOne({ where: { tenant_id: tenantId } });
      const row = existing ?? this.repo.create({ tenant_id: tenantId, ...DEFAULTS });
      if (patch.weigh_enabled !== undefined) row.weigh_enabled = !!patch.weigh_enabled;
      if (patch.cancel_needs_approval !== undefined) row.cancel_needs_approval = !!patch.cancel_needs_approval;
      row.updated_by = userId;
      await this.repo.save(row);
      return this.view(row);
    } catch (error) {
      if (this.isMissingTable(error)) {
        throw new BadRequestException('Falta aplicar la actualización de base de datos del punto de venta.');
      }
      throw error;
    }
  }

  private view(row: PosSettingsRow): PosSettingsView {
    return { weigh_enabled: !!row.weigh_enabled, cancel_needs_approval: !!row.cancel_needs_approval };
  }

  private isMissingTable(error: unknown): boolean {
    if (!(error instanceof QueryFailedError)) return false;
    const driver = error.driverError as { code?: string; message?: string } | undefined;
    return driver?.code === 'ER_NO_SUCH_TABLE' || /doesn.t exist/.test(String(driver?.message || error.message));
  }
}
