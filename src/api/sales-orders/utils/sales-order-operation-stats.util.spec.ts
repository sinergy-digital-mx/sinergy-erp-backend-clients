import { buildOperationStats, operationToday, salesOrderFocusFilter } from './sales-order-operation-stats.util';

describe('tarjetas de operación de órdenes de venta', () => {
  it('suma cada estado en su tarjeta y las fechas aparte', () => {
    const stats = buildOperationStats([
      { general_status: 'Creada', is_today: 0, is_late: 1, cnt: '3' },
      { general_status: 'Reservada', is_today: 1, is_late: 0, cnt: 2 },
      { general_status: 'En camión', is_today: 1, is_late: 0, cnt: 4 },
    ]);
    expect(stats).toEqual({ today: 6, late: 3, missing: 3, to_supply: 2, in_desk: 0, ready: 4 });
  });

  it('lo entregado o cancelado ya no está atrasado ni es para hoy', () => {
    const stats = buildOperationStats([
      { general_status: 'Entregada', is_today: 1, is_late: 0, cnt: 5 },
      { general_status: 'Cancelada', is_today: 0, is_late: 1, cnt: 5 },
    ]);
    expect(stats.today + stats.late).toBe(0);
  });

  it('el filtro de atrasadas compara contra el día de la operación', () => {
    expect(salesOrderFocusFilter('late', '2026-12-23').sql).toContain('< :focusToday');
    expect(salesOrderFocusFilter('missing', '2026-12-23').params).toEqual({ focusStatuses: ['Creada'] });
  });

  it('a las 5 de la mañana UTC en Tijuana sigue siendo el día anterior', () => {
    expect(operationToday(new Date('2026-12-24T05:00:00Z'))).toBe('2026-12-23');
  });
});
