import type { LedgerAccount } from '../../../entities/general-ledger/ledger-account.entity';
import { filingsThatLock, lineProblem, monthLockReason, resolveAccount } from './ledger-agent.util';

const line = (debit: number, credit: number) => ({ account: '1', debit, credit, description: null, reference: null });

describe('candado del mes', () => {
  it('bloquea lo presentado de ese mes, no el catálogo', () => {
    const filings = [
      { period: '2026-11', kind: 'diot' as const },
      { period: '2026-11', kind: 'catalog' as const },
      { period: '2026-10', kind: 'monthly_taxes' as const },
    ];
    expect(filingsThatLock(filings, '2026-11')).toEqual(['diot']);
    expect(filingsThatLock(filings, '2026-12')).toEqual([]);
  });

  it('la anual bloquea todos los meses de su año', () => {
    const filings = [{ period: '2026-12', kind: 'annual' as const }];
    expect(filingsThatLock(filings, '2026-03')).toEqual(['annual']);
    expect(filingsThatLock(filings, '2025-12')).toEqual([]);
  });

  it('explica el motivo', () => {
    expect(monthLockReason('2026-11', true, [])).toContain('noviembre 2026 está cerrado');
    expect(monthLockReason('2026-11', false, ['diot'])).toContain('ya se presentó');
    expect(monthLockReason('2026-11', false, [])).toBeNull();
  });
});

it('revisa los movimientos de la póliza', () => {
  expect(lineProblem([line(100, 0), line(0, 100)])).toBeNull();
  expect(lineProblem([line(0.1, 0), line(0.2, 0), line(0, 0.3)])).toBeNull();
  expect(lineProblem([line(100, 0), line(0, 90)])).toContain('faltan abonos por 10.00');
  expect(lineProblem([line(100, 0)])).toContain('dos movimientos');
  expect(lineProblem([line(100, 100), line(0, 0)])).toContain('no los dos');
});

it('encuentra la cuenta por código, nombre o única coincidencia', () => {
  const accounts = [
    { code: '601.01', name: 'Renta', is_postable: true },
    { code: '601.02', name: 'Energía eléctrica', is_postable: true },
    { code: '601', name: 'Gastos generales', is_postable: false },
  ] as LedgerAccount[];
  expect(resolveAccount(accounts, '601').account?.name).toBe('Gastos generales');
  expect(resolveAccount(accounts, 'energia').account?.code).toBe('601.02');
  expect(resolveAccount(accounts, '601.0').options).toHaveLength(2);
  expect(resolveAccount(accounts, 'xyz')).toEqual({ account: undefined, options: [] });
});
