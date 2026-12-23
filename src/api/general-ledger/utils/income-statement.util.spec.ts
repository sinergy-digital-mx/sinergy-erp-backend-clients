import type { StatementSection } from '../../../entities/general-ledger/ledger-account.entity';
import { buildIncomeStatement } from './income-statement.util';

const row = (section: StatementSection, january: number) => ({
  account_id: section,
  code: section,
  name: section,
  section,
  net_debit: [january, ...Array<number>(11).fill(0)],
});

describe('buildIncomeStatement', () => {
  const lines = buildIncomeStatement([
    row('revenue', -1000),
    row('returns', 50),
    row('cost', 400),
    row('operating_expenses', 100),
    row('financial_income', -20),
    row('financial_expenses', 5),
    row('income_tax', 30),
  ]);
  const january = (key: string) => lines.find((line) => line.key === key && line.kind !== 'account')?.months[0];

  it('calcula cada utilidad', () => {
    expect(january('net_sales')).toBe(950);
    expect(january('gross_profit')).toBe(550);
    expect(january('operating_profit')).toBe(450);
    expect(january('profit_before_tax')).toBe(465);
    expect(january('net_profit')).toBe(435);
  });

  it('ingresos y gastos se leen en positivo', () => {
    expect(january('revenue')).toBe(1000);
    expect(january('cost')).toBe(400);
  });

  it('omite los renglones sin movimiento que casi no se usan', () => {
    expect(january('other_income')).toBeUndefined();
  });
});
