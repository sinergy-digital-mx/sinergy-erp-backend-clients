import * as XLSX from 'xlsx';
import { brokenBalances, fingerprints, fromAi, parseBankDate, parseMoney, readSheet } from './bank-statement.util';

const excel = (rows: unknown[][]): Buffer => {
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(rows), 'Hoja1');
  return XLSX.write(book, { type: 'buffer', bookType: 'xlsx' });
};

describe('estado de cuenta del banco', () => {
  it('lee importes y fechas como los escribe cada banco', () => {
    expect(parseMoney('$1,234.50')).toBe(1234.5);
    expect(parseMoney('(1,234.50)')).toBe(-1234.5);
    expect(parseMoney('-80')).toBe(-80);
    expect(parseMoney('BBVA')).toBeNull();
    expect(parseMoney('')).toBeNull();
    expect(parseBankDate('05/12/2026')).toBe('2026-12-05');
    expect(parseBankDate('5-dic-26')).toBe('2026-12-05');
    expect(parseBankDate('2026-12-05T00:00:00')).toBe('2026-12-05');
    expect(parseBankDate(46361)).toBe('2026-12-05');
    expect(parseBankDate('31/02/2026')).toBeNull();
    expect(parseBankDate('Total')).toBeNull();
  });

  it('encuentra los encabezados aunque arriba venga el nombre del banco', () => {
    const rows = readSheet(
      excel([
        ['Banregio'],
        ['Cuenta', '123'],
        ['Fecha', 'Descripción', 'Referencia', 'Cargos', 'Abonos', 'Saldo'],
        ['03/12/2026', 'SPEI RECIBIDO', '778', '', 500, 1500],
        ['04/12/2026', 'COMISION', '', '11.60', '', 1488.4],
        ['Total', '', '', 11.6, 500, ''],
      ]),
    );
    expect(rows).toEqual([
      { date: '2026-12-03', description: 'SPEI RECIBIDO', reference: '778', amount: 500, balance: 1500 },
      { date: '2026-12-04', description: 'COMISION', reference: null, amount: -11.6, balance: 1488.4 },
    ]);
    expect(brokenBalances(rows)).toBe(0);
  });

  it('acepta CSV, importe con tipo y lo más nuevo primero', () => {
    const rows = readSheet(
      Buffer.from('Fecha,Concepto,Cargo/Abono,Importe\n10/12/2026,PAGO LUZ,Cargo,300.00\n02/12/2026,DEPOSITO,Abono,"1,000.00"\n'),
    );
    expect(rows.map((row) => [row.date, row.amount])).toEqual([
      ['2026-12-02', 1000],
      ['2026-12-10', -300],
    ]);
  });

  it('avisa si no es un archivo de movimientos', () => {
    expect(() => readSheet(excel([['Producto', 'Precio'], ['Papa', 10]]))).toThrow('No encontré las columnas');
  });

  it('subir otra vez el archivo no repite, y dos iguales el mismo día cuentan como dos', () => {
    const row = { date: '2026-12-03', description: 'COMISION', reference: null, amount: -5, balance: null };
    const first = fingerprints([row, row]);
    expect(new Set(first).size).toBe(2);
    expect(fingerprints([row, row, { ...row, amount: -6 }]).slice(0, 2)).toEqual(first);
  });

  it('detecta saldos que no cuadran', () => {
    const base = { description: '', reference: null };
    expect(
      brokenBalances([
        { ...base, date: '2026-12-01', amount: 10, balance: 100 },
        { ...base, date: '2026-12-02', amount: -30, balance: 90 },
      ]),
    ).toBe(1);
  });

  it('descarta lo que la IA no pudo leer completo', () => {
    const row = { description: ' SPEI  X ', reference: '', balance: null };
    expect(
      fromAi({
        movements: [
          { ...row, date: '2026-12-01', deposit: 0, withdrawal: 20 },
          { ...row, date: '', deposit: 5, withdrawal: 0 },
          { ...row, date: '2026-12-01', deposit: 0, withdrawal: 0 },
        ],
      }),
    ).toEqual([{ date: '2026-12-01', description: 'SPEI X', reference: null, amount: -20, balance: null }]);
  });
});
