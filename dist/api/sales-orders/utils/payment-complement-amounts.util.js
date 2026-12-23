"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.usdRateOf = usdRateOf;
exports.resolvePaidInInvoice = resolvePaidInInvoice;
const round = (value) => Math.round((value + Number.EPSILON) * 100) / 100;
function usdRateOf(value) {
    const rate = Number(value);
    return rate > 0 ? rate : null;
}
function resolvePaidInInvoice(input) {
    let paid;
    if (input.invoiceCurrency === 'MXN') {
        paid = round(input.amountMxn);
    }
    else if (input.paymentCurrency === 'USD') {
        paid = round(input.amount);
    }
    else {
        if (!input.invoiceExchangeRate) {
            throw new Error('La factura en dólares no tiene tipo de cambio.');
        }
        paid = round(input.amountMxn / input.invoiceExchangeRate);
    }
    const nearly = Math.abs(input.invoiceBalance - paid) <= 0.05;
    return input.settles && nearly ? input.invoiceBalance : Math.min(paid, input.invoiceBalance);
}
//# sourceMappingURL=payment-complement-amounts.util.js.map