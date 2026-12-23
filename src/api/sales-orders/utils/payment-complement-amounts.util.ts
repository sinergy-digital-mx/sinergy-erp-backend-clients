const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

export function usdRateOf(value: number | string | null | undefined): number | null {
  const rate = Number(value);
  return rate > 0 ? rate : null;
}

/**
 * Cuánto de la factura cubre un pago, en la moneda de la factura.
 * El saldo de la orden siempre está en pesos; una factura en dólares se cubre a su propio tipo de cambio.
 * Si el pago liquida la orden y solo quedan centavos de redondeo, liquida también la factura.
 */
export function resolvePaidInInvoice(input: {
  amount: number;
  amountMxn: number;
  paymentCurrency: 'MXN' | 'USD';
  invoiceCurrency: 'MXN' | 'USD';
  invoiceExchangeRate: number | null;
  invoiceBalance: number;
  settles: boolean;
}): number {
  let paid: number;
  if (input.invoiceCurrency === 'MXN') {
    paid = round(input.amountMxn);
  } else if (input.paymentCurrency === 'USD') {
    paid = round(input.amount);
  } else {
    if (!input.invoiceExchangeRate) {
      throw new Error('La factura en dólares no tiene tipo de cambio.');
    }
    paid = round(input.amountMxn / input.invoiceExchangeRate);
  }
  const nearly = Math.abs(input.invoiceBalance - paid) <= 0.05;
  return input.settles && nearly ? input.invoiceBalance : Math.min(paid, input.invoiceBalance);
}
