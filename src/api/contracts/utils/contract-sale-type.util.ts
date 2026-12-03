export type ContractSaleType = 'cash' | 'financed';

/**
 * Clasificación del contrato, derivada de `sale_type` y `down_payment_financed`:
 * - cash: Pago de contado (cash sin enganche en pagos).
 * - cash_installments: Contado en parcialidades (cash con enganche en pagos, sin financiamiento).
 * - financing: Financiamiento (financed, con o sin enganche en pagos).
 */
export type ContractSaleKind = 'cash' | 'cash_installments' | 'financing';

/** @deprecated Usar ContractSaleKind. */
export type ContractSaleMark = ContractSaleKind;

type SaleContract = {
  sale_type?: string | null;
  down_payment_financed?: boolean | number | null;
};

export const CONTRACT_SALE_KIND_LABELS: Record<ContractSaleKind, string> = {
  cash: 'Pago de contado',
  cash_installments: 'Contado en parcialidades',
  financing: 'Financiamiento',
};

export const CONTRACT_SALE_KIND_HINTS: Record<ContractSaleKind, string> = {
  cash: 'Se paga en una sola exhibición, sin mensualidad.',
  cash_installments: 'Contado en pagos, sin financiamiento. Los pagos van en Enganche en pagos.',
  financing: 'El saldo va en mensualidades. Puede llevar enganche en pagos.',
};

/** `sale_type` cash (con o sin parcialidades). Si el dato aún no llega, se trata como financiado. */
export function isCashContract(contract: SaleContract | null | undefined): boolean {
  return contract?.sale_type === 'cash';
}

function isDownPaymentFinanced(contract: SaleContract | null | undefined): boolean {
  const value = contract?.down_payment_financed;
  return value === true || Number(value) === 1;
}

export function resolveContractSaleKind(
  contract: SaleContract | null | undefined,
): ContractSaleKind {
  if (!isCashContract(contract)) {
    return 'financing';
  }
  return isDownPaymentFinanced(contract) ? 'cash_installments' : 'cash';
}

/** @deprecated Alias de resolveContractSaleKind. */
export const resolveContractSaleMark = resolveContractSaleKind;

/** Texto de lista, detalle, PDF y Excel. */
export function contractSaleTypeLabel(contract: SaleContract | null | undefined): string {
  return CONTRACT_SALE_KIND_LABELS[resolveContractSaleKind(contract)];
}

export function contractSaleTypeHint(contract: SaleContract | null | undefined): string {
  return CONTRACT_SALE_KIND_HINTS[resolveContractSaleKind(contract)];
}
