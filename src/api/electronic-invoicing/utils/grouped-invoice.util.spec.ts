import { remissionLines } from '../../sales-orders/services/remission.service';
import { groupedOrderIds, spreadGroupedInvoices } from './grouped-invoice.util';

describe('factura de varias remisiones', () => {
  const invoice = { id: 'f1', source_id: 'o1', folio: 'REM-1' };
  const links = ['o1', 'o2'].map((id) => ({ electronic_invoice_id: 'f1', sales_order_id: id }));

  it('cada orden del grupo ve la factura una sola vez', () => {
    expect(spreadGroupedInvoices([invoice], links, ['o1', 'o2', 'o3']).map((row) => row.source_id)).toEqual(['o1', 'o2']);
  });

  it('no la agrega a órdenes que no se pidieron', () => {
    expect(spreadGroupedInvoices([invoice], links, ['o2']).map((row) => row.source_id)).toEqual(['o2']);
  });

  it('una factura normal no tiene órdenes agrupadas', () => {
    expect(groupedOrderIds({ metadata: null })).toEqual([]);
  });

  it('reparte el descuento global y salta lo que quedó en 0', () => {
    const order = {
      folio: 'OSV-1',
      global_discount_amount: 10,
      line_items: [
        { quantity: 2, unit_price: 25, product: { name: 'A' } },
        { quantity: 1, unit_price: 50, product: { name: 'B' } },
        { quantity: 0, unit_price: 99, product: { name: 'C' } },
      ],
    };
    const lines = remissionLines(order as never, false, false);
    expect(lines.map((line) => line.description)).toEqual(['A', 'B']);
    expect(lines.reduce((sum, line) => sum + line.quantity * line.discountUnit!, 0)).toBeCloseTo(10);
  });
});
