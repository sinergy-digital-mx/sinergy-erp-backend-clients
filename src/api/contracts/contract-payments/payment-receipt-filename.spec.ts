import { attachmentDisposition, receiptFileName } from './payment-receipt.service';

describe('receiptFileName', () => {
  it('arma contrato, tipo con número y cliente', () => {
    expect(
      receiptFileName({ contractNumber: 'CONT-2-16', kind: 'payment', paymentNumber: 1, customerName: 'Quiara Carranza' }),
    ).toBe('CONT-2-16 - Pago #1 - Quiara Carranza.pdf');
    expect(
      receiptFileName({ contractNumber: 'CONT-THE PLAZA-02', kind: 'downpayment', paymentNumber: '2', customerName: 'Larry Dean Large' }),
    ).toBe('CONT-THE PLAZA-02 - Enganche #2 - Larry Dean Large.pdf');
    expect(receiptFileName({ contractNumber: 'CONT-1', kind: 'hoa', paymentNumber: 3, customerName: '' })).toBe(
      'CONT-1 - Cuota HOA #3.pdf',
    );
  });

  it('quita caracteres no válidos en nombres de archivo', () => {
    expect(receiptFileName({ contractNumber: 'CONT/1', kind: 'payment', paymentNumber: 1, customerName: 'Ana: López?' })).toBe(
      'CONT 1 - Pago #1 - Ana López.pdf',
    );
  });

  it('Content-Disposition con respaldo ASCII y UTF-8', () => {
    const header = attachmentDisposition('CONT-1 - Pago #1 - José Peña.pdf');
    expect(header).toContain('filename="CONT-1 - Pago #1 - Jose Pena.pdf"');
    expect(header).toContain("filename*=UTF-8''CONT-1%20-%20Pago%20%231%20-%20Jos%C3%A9%20Pe%C3%B1a.pdf");
  });
});
