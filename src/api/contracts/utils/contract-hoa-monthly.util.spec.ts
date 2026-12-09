import { buildHoaMonthlyAnalysis } from './contract-hoa-monthly.util';

function quota(partial: Record<string, unknown>) {
  return {
    contract_id: 'c1',
    contract_number: 'CONT-1-1',
    customer_name: 'Ana López',
    property_name: 'Manzana 1 Lote 1',
    currency: 'USD',
    due_date: '2026-11-05',
    amount: 50,
    amount_paid: 0,
    status: 'pendiente',
    ...partial,
  };
}

describe('buildHoaMonthlyAnalysis', () => {
  it('calcula esperado, cobrado, % y estados del mes con el lote de cada contrato', () => {
    const result = buildHoaMonthlyAnalysis({
      year: 2026,
      month: 11,
      quotas: [
        quota({ contract_id: 'a', amount_paid: 50, status: 'pagado' }),
        quota({ contract_id: 'b', amount_paid: 20, status: 'parcial', property_name: 'Manzana 2 Lote 4' }),
        quota({ contract_id: 'c' }),
        quota({ contract_id: 'd' }),
      ],
      receipts: [],
    });

    const usd = result.currencies[0];
    expect(result.month_label).toBe('Noviembre 2026');
    expect(usd.expected).toBe(200);
    expect(usd.collected).toBe(70);
    expect(usd.pending).toBe(130);
    expect(usd.collection_pct).toBe(35);
    expect(usd.paid_contracts).toBe(1);
    expect(usd.partial_contracts).toBe(1);
    expect(usd.unpaid_contracts).toBe(2);
    expect(result.contracts.find((row) => row.contract_id === 'b')?.property_name).toBe('Manzana 2 Lote 4');
  });

  it('suma el atraso de meses anteriores aparte de lo del mes', () => {
    const result = buildHoaMonthlyAnalysis({
      year: 2026,
      month: 11,
      quotas: [
        quota({ contract_id: 'a', amount_paid: 50, status: 'pagado' }),
        quota({ contract_id: 'a', due_date: '2026-09-05' }),
        quota({ contract_id: 'a', due_date: '2026-10-05', amount_paid: 10, status: 'parcial' }),
        quota({ contract_id: 'z', due_date: '2026-08-05', property_name: null }),
      ],
      receipts: [],
    });

    const usd = result.currencies[0];
    expect(usd.expected).toBe(50);
    expect(usd.prior_amount).toBe(140);
    expect(usd.prior_installments).toBe(3);
    expect(usd.prior_contracts).toBe(2);
    expect(usd.prior_only_contracts).toBe(1);
    const late = result.contracts.find((row) => row.contract_id === 'z');
    expect(late?.month_status).toBe('none');
    expect(late?.property_name).toBe('');
  });

  it('separa lo que entró en el mes entre cuotas del mes, atrasos y adelantos', () => {
    const result = buildHoaMonthlyAnalysis({
      year: 2026,
      month: 11,
      quotas: [],
      receipts: [
        { currency: 'USD', due_date: '2026-11-05', amount_paid: 50 },
        { currency: 'USD', due_date: '2026-11-30', amount_paid: 50 },
        { currency: 'USD', due_date: '2026-07-05', amount_paid: 50 },
        { currency: 'USD', due_date: '2026-12-05', amount_paid: 50 },
        { currency: 'USD', due_date: '2027-01-05', amount_paid: 25 },
        { currency: 'USD', due_date: '2026-11-10', amount_paid: 0 },
      ],
    });

    expect(result.received).toEqual([
      { currency: 'USD', total: 225, quotas: 5, for_month: 100, for_prior: 50, for_future: 75 },
    ]);
  });
});
