import { matchMovements } from './bank-match.util';

const entry = (entry_id: string, amount: number, text = '', date = '2026-12-10') => ({ entry_id, date, amount, text });
const movement = (id: string, amount: number, text = '', date = '2026-12-10') => ({ id, date, amount, text });
const match = (movements: ReturnType<typeof movement>[], entries: ReturnType<typeof entry>[], available?: Map<string, number>) =>
  Object.fromEntries(matchMovements(movements, entries, available ?? new Map(entries.map((row) => [row.entry_id, row.amount]))));

describe('ligar banco con pólizas', () => {
  it('liga por importe y fecha cercana cuando solo hay una opción', () => {
    expect(match([movement('m', -500, '', '2026-12-12')], [entry('a', -500)])).toEqual({ m: 'a' });
    expect(match([movement('m', -500, '', '2026-12-30')], [entry('a', -500)])).toEqual({});
    expect(match([movement('m', 500)], [entry('a', -500)])).toEqual({});
  });

  it('con importes iguales usa el nombre y si no lo aclara no adivina', () => {
    const entries = [entry('a', 100, 'COBRO ABARROTES PALMA'), entry('b', 100, 'COBRO RESTAURANTE FARO')];
    expect(match([movement('m', 100, 'SPEI RESTAURANTE EL FARO')], entries)).toEqual({ m: 'b' });
    expect(match([movement('m', 100, 'SPEI 778')], entries)).toEqual({});
  });

  it('dos movimientos iguales no se pelean la misma póliza', () => {
    expect(match([movement('m', 100), movement('n', 100)], [entry('a', 100)])).toEqual({});
  });

  it('una póliza del día puede cubrir varios depósitos', () => {
    const lines = [entry('a', 100), entry('a', 250)];
    expect(match([movement('m', 100), movement('n', 250)], lines, new Map([['a', 350]]))).toEqual({ m: 'a', n: 'a' });
  });
});
