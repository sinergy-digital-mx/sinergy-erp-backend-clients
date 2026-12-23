import { amountInWords } from './amount-in-words.util';

describe('amountInWords', () => {
  it.each([
    [18467.7, 'MXN', 'Dieciocho mil cuatrocientos sesenta y siete pesos 70/100 M.N.'],
    [1, 'MXN', 'Un peso 00/100 M.N.'],
    [0.5, 'MXN', 'Cero pesos 50/100 M.N.'],
    [100, 'USD', 'Cien dólares 00/100 USD'],
    [21131.01, 'MXN', 'Veintiún mil ciento treinta y un pesos 01/100 M.N.'],
    [1000000, 'MXN', 'Un millón de pesos 00/100 M.N.'],
    [2001016, 'MXN', 'Dos millones mil dieciséis pesos 00/100 M.N.'],
  ])('%s %s', (amount, currency, words) => expect(amountInWords(amount, currency)).toBe(words));
});
