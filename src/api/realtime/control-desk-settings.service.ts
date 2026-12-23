import { Injectable, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';

/** Interruptores del proceso de Mesa de Control por organización (todos apagados por defecto). */
export interface ControlDeskSettings {
  /** Planificador: agrupar las órdenes del día en envíos planeados. */
  planner_shipments: boolean;
  /** El surtido llega a los almacenes hasta que Mesa confirma "Iniciar armado". */
  confirm_assembly_start: boolean;
  /** Al terminar: subir a la unidad del envío o guardar en posición de resguardo. */
  storage_positions: boolean;
  /** Avisos en tiempo real (websockets) a la mesa y a los almacenes. */
  realtime: boolean;
  /** Al verificar con faltante: lo que no había pasa a otra OV relacionada (queda Creada hasta que haya inventario). */
  backorder_on_shortage: boolean;
  /** Retorno de unidad: por producto se decide si se repone (otra entrega) o ya no lo quiere (baja el total). */
  redelivery_on_return: boolean;
}

export const CONTROL_DESK_SETTING_KEYS: (keyof ControlDeskSettings)[] = [
  'planner_shipments',
  'confirm_assembly_start',
  'storage_positions',
  'realtime',
  'backorder_on_shortage',
  'redelivery_on_return',
];

export const DEFAULT_CONTROL_DESK_SETTINGS: ControlDeskSettings = {
  planner_shipments: false,
  confirm_assembly_start: false,
  storage_positions: false,
  realtime: false,
  backorder_on_shortage: false,
  redelivery_on_return: false,
};

export function normalizeControlDeskSettings(raw: unknown): ControlDeskSettings {
  let source: Record<string, unknown> = {};
  if (typeof raw === 'string') {
    try {
      source = JSON.parse(raw) ?? {};
    } catch {
      source = {};
    }
  } else if (raw && typeof raw === 'object') {
    source = raw as Record<string, unknown>;
  }
  const out = { ...DEFAULT_CONTROL_DESK_SETTINGS };
  for (const key of CONTROL_DESK_SETTING_KEYS) {
    if (key in source) out[key] = source[key] === true || source[key] === 1 || source[key] === '1';
  }
  return out;
}

@Injectable()
export class ControlDeskSettingsService {
  private readonly logger = new Logger(ControlDeskSettingsService.name);

  constructor(private readonly dataSource: DataSource) {}

  async get(tenantId: string): Promise<ControlDeskSettings> {
    try {
      const rows: { fields: unknown }[] = await this.dataSource.query(
        `SELECT fields FROM control_desk_settings WHERE tenant_id = ? LIMIT 1`,
        [tenantId],
      );
      return normalizeControlDeskSettings(rows[0]?.fields);
    } catch (err) {
      // Sin migración todavía: proceso apagado.
      this.logger.warn(`control_desk_settings no disponible: ${(err as Error).message}`);
      return { ...DEFAULT_CONTROL_DESK_SETTINGS };
    }
  }

  async update(tenantId: string, patch: Partial<ControlDeskSettings>): Promise<ControlDeskSettings> {
    const next = normalizeControlDeskSettings({ ...(await this.get(tenantId)), ...patch });
    await this.dataSource.query(
      `
      INSERT INTO control_desk_settings (id, tenant_id, fields, created_at, updated_at)
      VALUES (UUID(), ?, ?, NOW(), NOW())
      ON DUPLICATE KEY UPDATE fields = VALUES(fields), updated_at = NOW()
      `,
      [tenantId, JSON.stringify(next)],
    );
    return next;
  }
}
