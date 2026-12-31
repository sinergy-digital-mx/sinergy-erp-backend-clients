import { Injectable } from '@nestjs/common';
import { ReceiptLotMode, ReceivedItemDto } from '../dto/receive-purchase-order.dto';
import { computeReceivedTotals } from '../utils/purchase-order-line-breakdown.util';

/**
 * Service for calculating received totals (subtotal, IVA, IEPS, and total)
 * Validates: Requirements 5.1, 5.2, 5.3, 5.4
 */
@Injectable()
export class TotalCalculatorService {
  private getEffectiveQuantity(item: ReceivedItemDto): number {
    const hasLots = Array.isArray(item.lots) && item.lots.length > 0;
    const lotMode = item.lot_mode || (hasLots ? ReceiptLotMode.MULTIPLE : ReceiptLotMode.SINGLE);
    if (lotMode === ReceiptLotMode.MULTIPLE) {
      return (item.lots || []).reduce((sum, lot) => sum + Number(lot.quantity || 0), 0);
    }
    return Number(item.quantity || 0);
  }

  /** Totales de lo recibido, sumados por línea (ver computeReceivedTotals). */
  calculateReceivedTotals(items: ReceivedItemDto[]): ReturnType<typeof computeReceivedTotals> {
    return computeReceivedTotals(
      items.map((item) => ({
        quantity: this.getEffectiveQuantity(item),
        unit_total: item.unit_total,
        iva_percentage: item.iva_percentage,
        iva_unit: item.iva_unit,
        ieps_percentage: item.ieps_percentage,
        ieps_unit: item.ieps_unit,
      })),
    );
  }

  calculateReceivedSubtotal(items: ReceivedItemDto[]): number {
    return this.calculateReceivedTotals(items).subtotal;
  }

  calculateReceivedIvaTotal(items: ReceivedItemDto[]): number {
    return this.calculateReceivedTotals(items).iva;
  }

  calculateReceivedIepsTotal(items: ReceivedItemDto[]): number {
    return this.calculateReceivedTotals(items).ieps;
  }

  calculateReceivedTotal(items: ReceivedItemDto[]): number {
    return this.calculateReceivedTotals(items).total;
  }
}
