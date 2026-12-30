import { isValidClabe, normalizeBankCover } from './bank-cover.util';

describe('carátula bancaria', () => {
  it('valida el último dígito de la CLABE', () => {
    expect(isValidClabe('032180000118359719')).toBe(true);
    expect(isValidClabe('032180000118359718')).toBe(false);
    expect(isValidClabe('0321800001183597')).toBe(false);
  });

  it('no entrega una CLABE mal leída', () => {
    const good = normalizeBankCover({ clabe: '032 180 00011835971 9', holder: ' ACME  SA ', currency: 'mxn' });
    expect(good).toMatchObject({ bank_clabe: '032180000118359719', bank_account_holder: 'ACME SA', bank_currency: 'MXN', warnings: [] });
    const bad = normalizeBankCover({ clabe: '032180000118359710' });
    expect(bad.bank_clabe).toBeNull();
    expect(bad.warnings).toHaveLength(1);
  });
});
