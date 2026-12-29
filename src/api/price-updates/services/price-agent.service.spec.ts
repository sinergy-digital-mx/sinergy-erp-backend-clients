import { AgentPriceCell } from './price-agent-data.service';
import { matchesList, pickCells } from './price-agent.service';

const cell = (listNumber: number, uom: string, price: number | null) =>
  ({
    list: { id: `l${listNumber}`, name: `Lista${listNumber}`, list_number: listNumber },
    uom: { id: uom, name: uom },
    price,
    draft_price: null,
  }) as unknown as AgentPriceCell;
const product = { uoms: [], cells: [cell(4, 'Kilo', 20), cell(4, 'Caja', 180), cell(5, 'Kilo', null), cell(5, 'Caja', null)] };

it('reconoce la lista por número o nombre', () => {
  const list = { name: 'Lista4', list_number: 4 };
  for (const text of ['L4', '4', 'lista 4', 'Lista4']) expect(matchesList(list, text)).toBe(true);
  expect(matchesList({ name: 'Lista27-Cabanna', list_number: 27 }, 'cabanna')).toBe(true);
  expect(matchesList({ name: 'Lista27-Cabanna', list_number: 27 }, '2')).toBe(false);
});

it('un precio fijo exige unidad si hay varias', () => {
  expect(pickCells(product, 'L4', '', true).error).toContain('Kilo, Caja');
  expect(pickCells(product, 'L4', 'kilo', true).cells).toHaveLength(1);
});

it('«todas» solo toca listas que ya tienen precio', () => {
  expect(pickCells(product, 'todas', '', false).cells).toHaveLength(2);
  expect(pickCells(product, '', '', false).error).toBeDefined();
  expect(pickCells(product, 'L9', '', false).error).toContain('L9');
});
