import { Injectable, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { WhatsappSessionService } from '../../whatsapp/services/whatsapp-session.service';
import { WhatsappMessageService } from '../../whatsapp/services/whatsapp-message.service';
import { SalesOrderCreationSettingsService } from './sales-order-creation-settings.service';
import { buildSalesOrderChangeMessage } from '../utils/sales-order-change-message.util';

/** Aviso a un grupo de WhatsApp cuando se modifica una orden. Nunca deshace el cambio. */
@Injectable()
export class SalesOrderChangeNoticeService {
  private readonly logger = new Logger(SalesOrderChangeNoticeService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly whatsapp: WhatsappMessageService,
    private readonly settings: SalesOrderCreationSettingsService,
    private readonly sessions: WhatsappSessionService,
  ) {}

  /** Grupos a los que se puede avisar. Ventas los ve aunque no administre WhatsApp. */
  async groups(tenantId: string): Promise<{ data: { id: string; name: string }[] }> {
    const rules = await this.settings.getRules(tenantId);
    if (!rules.notify_group_on_change) return { data: [] };
    const { data } = await this.sessions.listGroups(tenantId);
    return { data: data.map((group) => ({ id: group.id, name: group.name })) };
  }

  async send(
    orderId: string,
    summary: string[],
    group: { id: string; name?: string },
    tenantId: string,
    userId: string,
  ): Promise<{ sent: boolean; message?: string }> {
    if (!summary.length) return { sent: false, message: 'No hubo cambios que avisar.' };
    try {
      const rules = await this.settings.getRules(tenantId);
      if (!rules.notify_group_on_change) return { sent: false, message: 'El aviso al grupo está apagado.' };
      const [order] = await this.dataSource.query(
        `SELECT so.folio, DATE_FORMAT(so.expected_delivery_date, '%Y-%m-%d') AS delivery_date,
                TIME_FORMAT(so.expected_delivery_time, '%H:%i') AS delivery_time,
                COALESCE(NULLIF(c.company_name, ''), TRIM(CONCAT(COALESCE(c.name, ''), ' ', COALESCE(c.lastname, '')))) AS customer,
                TRIM(CONCAT(COALESCE(u.first_name, ''), ' ', COALESCE(u.last_name, ''))) AS author
           FROM inv_s_sales_orders so
           LEFT JOIN customers c ON c.id = so.customer_id
           LEFT JOIN users u ON u.id = ?
          WHERE so.id = ? AND so.tenant_id = ?`,
        [userId, orderId, tenantId],
      );
      if (!order) return { sent: false, message: 'Orden no encontrada.' };
      await this.whatsapp.sendText(tenantId, userId, {
        group_id: group.id,
        text: buildSalesOrderChangeMessage({ ...order, changes: summary }),
        reference_type: 'sales_order_change',
        reference_id: orderId,
      });
      if (rules.notify_group?.id !== group.id) {
        await this.settings.updateRules(tenantId, userId, {
          notify_group: { id: group.id, name: group.name ?? '' },
        });
      }
      return { sent: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'No se pudo enviar el aviso.';
      this.logger.warn(`Aviso de cambio de la orden ${orderId}: ${message}`);
      return { sent: false, message };
    }
  }
}
