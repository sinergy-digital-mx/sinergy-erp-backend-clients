export type ContractSaleType = 'cash' | 'financed';
export type ContractSaleKind = 'cash' | 'cash_installments' | 'financing';
export type ContractSaleMark = ContractSaleKind;
type SaleContract = {
    sale_type?: string | null;
    down_payment_financed?: boolean | number | null;
};
export declare const CONTRACT_SALE_KIND_LABELS: Record<ContractSaleKind, string>;
export declare const CONTRACT_SALE_KIND_HINTS: Record<ContractSaleKind, string>;
export declare function isCashContract(contract: SaleContract | null | undefined): boolean;
export declare function resolveContractSaleKind(contract: SaleContract | null | undefined): ContractSaleKind;
export declare const resolveContractSaleMark: typeof resolveContractSaleKind;
export declare function contractSaleTypeLabel(contract: SaleContract | null | undefined): string;
export declare function contractSaleTypeHint(contract: SaleContract | null | undefined): string;
export {};
