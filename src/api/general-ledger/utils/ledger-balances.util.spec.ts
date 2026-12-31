import { BASE_CHART } from '../general-ledger.constants';
import { AccountBalance, BalanceAccount, buildBalanceSheet, buildTrialBalance, buildVatMonths } from './ledger-balances.util';

const accounts: BalanceAccount[] = BASE_CHART.map((account) => ({
  id: account.code,
  parent_id: account.code.includes('-') ? account.code.split('-')[0] : null,
  code: account.code,
  name: account.name,
  type: account.type,
  nature: account.nature,
  sat_code: account.sat,
}));
const move = (account_id: string, debit: number, credit: number, extra: Partial<AccountBalance> = {}): AccountBalance => ({
  account_id,
  opening: 0,
  debit,
  credit,
  prior_result: 0,
  ...extra,
});

/** Compra de 10 sillas, venta de 8, cobro y pago, con IVA del 16%. */
const chairs = [
  move('115-001', 10000, 8000),
  move('119-001', 1600, 1600),
  move('201-001', 11600, 11600),
  move('105-001', 16704, 16704),
  move('401-016', 0, 14400),
  move('209-001', 2304, 2304),
  move('501-001', 8000, 0),
  move('102-001', 16704, 11600),
  move('208-001', 0, 2304),
  move('118-001', 1600, 0),
];

describe('buildTrialBalance', () => {
  it('cuadra y suma las subcuentas a su cuenta', () => {
    const trial = buildTrialBalance(accounts, chairs);
    expect(trial.debit).toBe(trial.credit);
    expect(trial.debit_balance).toBe(trial.credit_balance);
    expect(trial.rows.find((row) => row.code === '102')).toMatchObject({ closing: 5104, level: 0, has_children: true });
    expect(trial.rows.find((row) => row.code === '401-016')).toMatchObject({ closing: 14400, level: 1 });
    expect(trial.rows.some((row) => row.code === '301')).toBe(false);
  });

  it('muestra el resultado de años anteriores que falta traspasar', () => {
    const trial = buildTrialBalance(accounts, [
      move('102-001', 0, 0, { opening: 500 }),
      move('401-016', 0, 0, { prior_result: -500 }),
    ]);
    expect(trial.rows[trial.rows.length - 1]).toMatchObject({ account_id: null, closing: 500 });
    expect(trial.debit_balance).toBe(trial.credit_balance);
  });
});

describe('buildBalanceSheet', () => {
  it('activo = pasivo + capital, con la utilidad del año en el capital', () => {
    const sheet = buildBalanceSheet(accounts, chairs);
    expect(sheet).toMatchObject({ assets: 8704, liabilities: 2304, equity: 6400 });
  });

  it('separa el activo no circulante y resta la depreciación', () => {
    const sheet = buildBalanceSheet(accounts, [
      move('154-001', 300000, 0),
      move('171-001', 0, 5000),
      move('301-001', 0, 300000),
      move('613-001', 5000, 0),
    ]);
    expect(sheet.groups.find((group) => group.key === 'fixed_assets')!.total).toBe(295000);
    expect(sheet.equity).toBe(295000);
  });
});

describe('buildVatMonths', () => {
  it('cobrado menos pagado, sin contar la póliza que salda el mes', () => {
    const months = buildVatMonths(2026, [
      { period: '2026-12', collected: 2304, paid: 0, has_pending: true },
      { period: '2026-12', collected: 0, paid: 1600, has_pending: true },
      { period: '2026-12', collected: -2304, paid: -1600, has_pending: false },
    ]);
    expect(months[11]).toEqual({ period: '2026-12', collected: 2304, paid: 1600, difference: 704 });
    expect(months[0].difference).toBe(0);
  });

  it('no cuenta la póliza que salda el mes aunque también regrese IVA a pendiente', () => {
    const months = buildVatMonths(2026, [
      { period: '2026-07', collected: 13406.36, paid: 0, has_pending: true },
      { period: '2026-07', collected: 0, paid: 165563.06, has_pending: true },
      { period: '2026-07', collected: -13406.36, paid: -206992.81, has_pending: true },
    ]);
    expect(months[6]).toEqual({ period: '2026-07', collected: 13406.36, paid: 165563.06, difference: -152156.7 });
  });

  it('sí resta la cancelación de un cobro, que regresa el IVA a pendiente', () => {
    const months = buildVatMonths(2026, [
      { period: '2026-07', collected: 160, paid: 0, has_pending: true },
      { period: '2026-07', collected: -60, paid: 0, has_pending: true },
    ]);
    expect(months[6].collected).toBe(100);
  });
});
