"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.amountInWords = amountInWords;
const UNITS = ['', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte', 'veintiún', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve'];
const TENS = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];
const HUNDREDS = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos'];
function below1000(value) {
    if (value === 100)
        return 'cien';
    const rest = value % 100;
    const tail = rest < 30 ? UNITS[rest] : [TENS[Math.floor(rest / 10)], UNITS[rest % 10]].filter(Boolean).join(' y ');
    return [HUNDREDS[Math.floor(value / 100)], tail].filter(Boolean).join(' ');
}
function integerInWords(value) {
    if (value === 0)
        return 'cero';
    const millions = Math.floor(value / 1_000_000);
    const thousands = Math.floor((value % 1_000_000) / 1000);
    return [
        millions && (millions === 1 ? 'un millón' : `${integerInWords(millions)} millones`),
        thousands && (thousands === 1 ? 'mil' : `${below1000(thousands)} mil`),
        below1000(value % 1000),
    ]
        .filter(Boolean)
        .join(' ');
}
function amountInWords(amount, currency = 'MXN') {
    const cents = Math.round(Math.abs(amount) * 100);
    const whole = Math.floor(cents / 100);
    const usd = currency === 'USD';
    const unit = usd ? (whole === 1 ? 'dólar' : 'dólares') : whole === 1 ? 'peso' : 'pesos';
    const of = whole >= 1_000_000 && whole % 1_000_000 === 0 ? 'de ' : '';
    const words = `${integerInWords(whole)} ${of}${unit} ${String(cents % 100).padStart(2, '0')}/100 ${usd ? 'USD' : 'M.N.'}`;
    return words.charAt(0).toUpperCase() + words.slice(1);
}
//# sourceMappingURL=amount-in-words.util.js.map