import { FULL_TICKET_OPTIONS, resolveTicketOptions, sanitizeTicketOptions } from './pos-ticket-options.util';

describe('pos-ticket-options.util', () => {
  it('sin configuración sale completo', () => {
    expect(resolveTicketOptions([], 'fc1', 'br1')).toEqual(FULL_TICKET_OPTIONS);
  });

  it('sucursal gana a razón social y razón social a organización', () => {
    const rows = [
      { fiscal_configuration_id: null, billing_branch_id: null, options: { show_rfc: false, header_text: 'ORG' } },
      { fiscal_configuration_id: 'fc1', billing_branch_id: null, options: { show_invoice_qr: false, header_text: 'FC' } },
      { fiscal_configuration_id: 'fc1', billing_branch_id: 'br1', options: JSON.stringify({ show_invoice_qr: true }) },
    ];
    const branch = resolveTicketOptions(rows, 'fc1', 'br1');
    expect(branch.show_rfc).toBe(false);
    expect(branch.header_text).toBe('FC');
    expect(branch.show_invoice_qr).toBe(true);
    const otherBranch = resolveTicketOptions(rows, 'fc1', 'br2');
    expect(otherBranch.show_invoice_qr).toBe(false);
    expect(resolveTicketOptions(rows, 'fc2', null).header_text).toBe('ORG');
  });

  it('ignora llaves desconocidas y tipos incorrectos', () => {
    expect(sanitizeTicketOptions({ show_rfc: 'no', hack: true, header_text: 'x'.repeat(100) })).toEqual({
      header_text: 'x'.repeat(60),
    });
  });
});

describe('líneas del ticket (42 columnas)', () => {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { compactMoneyLine, productLine } = require('./escpos.util');

  it('nombre largo: se parte a la izquierda y el monto queda a la derecha del primer renglón', () => {
    const out: string[] = compactMoneyLine('LATTE DE LA OLLA GRANDE CON LECHE DE ALMENDRA Y CANELA', '$65.00').split('\n');
    expect(out.length).toBe(2);
    expect(out[0].length).toBe(42);
    expect(out[0].endsWith('$65.00')).toBe(true);
    expect(out[1].includes('$')).toBe(false);
  });

  it('totales alineados a la derecha', () => {
    expect(compactMoneyLine('Total:', '$23.76')).toBe('Total:' + ' '.repeat(42 - 6 - 6) + '$23.76');
  });

  it('producto con columnas: el nombre largo no empuja las cantidades', () => {
    const out: string[] = productLine('FRAPPE DIRTY CHAI CON EXTRA SHOT', '1', '$65.00', '$65.00').split('\n');
    expect(out[0].length).toBe(42);
    expect(out[0].endsWith('$65.00')).toBe(true);
    expect(out[1].trim().length).toBeGreaterThan(0);
  });
});
