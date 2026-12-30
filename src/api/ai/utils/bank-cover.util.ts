/** Lectura de la carátula del estado de cuenta de un proveedor: banco, CLABE, cuenta y titular. */

const nullableString = { anyOf: [{ type: 'string' }, { type: 'null' }] };

export const BANK_COVER_SCHEMA: Record<string, unknown> = {
  type: 'object',
  additionalProperties: false,
  required: ['is_bank_document', 'bank_name', 'holder', 'account_number', 'clabe', 'currency', 'rfc'],
  properties: {
    is_bank_document: { type: 'boolean' },
    bank_name: nullableString,
    holder: nullableString,
    account_number: nullableString,
    clabe: nullableString,
    currency: nullableString,
    rfc: nullableString,
  },
};

export const BANK_COVER_INSTRUCTIONS = [
  'Debería ser la carátula de un estado de cuenta bancario de México o un documento del banco con los datos de la cuenta.',
  'Extrae los datos tal como aparecen impresos. Si un dato no se ve o no se lee con seguridad, usa null; no lo inventes ni completes dígitos.',
  '- is_bank_document: true solo si trae datos de una cuenta de banco.',
  '- bank_name: nombre corto del banco (BBVA, Banorte, Banregio, Santander).',
  '- holder: nombre o razón social del titular de la cuenta.',
  '- account_number: número de cuenta, solo dígitos. No es el número de cliente ni el de tarjeta.',
  '- clabe: CLABE interbancaria de 18 dígitos, sin espacios.',
  '- currency: MXN o USD.',
  '- rfc: RFC del titular, no el del banco.',
].join('\n');

export interface BankCoverRaw {
  is_bank_document?: boolean;
  bank_name?: string | null;
  holder?: string | null;
  account_number?: string | null;
  clabe?: string | null;
  currency?: string | null;
  rfc?: string | null;
}

export interface BankCoverReading {
  bank_name: string | null;
  bank_account_holder: string | null;
  bank_account_number: string | null;
  bank_clabe: string | null;
  bank_currency: string | null;
  rfc: string | null;
  /** Lo que conviene revisar a mano. */
  warnings: string[];
}

const WEIGHTS = [3, 7, 1];

/** El último dígito de la CLABE se calcula con los otros 17: detecta un número mal leído. */
export function isValidClabe(clabe: string): boolean {
  if (!/^\d{18}$/.test(clabe)) return false;
  const sum = [...clabe.slice(0, 17)].reduce((total, digit, index) => total + ((Number(digit) * WEIGHTS[index % 3]) % 10), 0);
  return (10 - (sum % 10)) % 10 === Number(clabe[17]);
}

export function normalizeBankCover(raw: BankCoverRaw): BankCoverReading {
  const text = (value: string | null | undefined): string | null => value?.replace(/\s+/g, ' ').trim() || null;
  const digits = (value: string | null | undefined): string | null => value?.replace(/\D/g, '') || null;
  const read = digits(raw.clabe);
  const clabe = read && isValidClabe(read) ? read : null;
  const warnings: string[] = [];
  if (read && !clabe) warnings.push('La CLABE no se leyó bien. Captúrala a mano.');
  else if (!read) warnings.push('El documento no trae CLABE.');
  const currency = text(raw.currency)?.toUpperCase() ?? null;
  return {
    bank_name: text(raw.bank_name),
    bank_account_holder: text(raw.holder),
    bank_account_number: digits(raw.account_number),
    bank_clabe: clabe,
    bank_currency: currency === 'MXN' || currency === 'USD' ? currency : null,
    rfc: raw.rfc?.replace(/[\s-]/g, '').toUpperCase() || null,
    warnings,
  };
}
