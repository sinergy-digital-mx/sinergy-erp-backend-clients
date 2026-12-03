"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolveContractSaleMark = exports.CONTRACT_SALE_KIND_HINTS = exports.CONTRACT_SALE_KIND_LABELS = void 0;
exports.isCashContract = isCashContract;
exports.resolveContractSaleKind = resolveContractSaleKind;
exports.contractSaleTypeLabel = contractSaleTypeLabel;
exports.contractSaleTypeHint = contractSaleTypeHint;
exports.CONTRACT_SALE_KIND_LABELS = {
    cash: 'Pago de contado',
    cash_installments: 'Contado en parcialidades',
    financing: 'Financiamiento',
};
exports.CONTRACT_SALE_KIND_HINTS = {
    cash: 'Se paga en una sola exhibición, sin mensualidad.',
    cash_installments: 'Contado en pagos, sin financiamiento. Los pagos van en Enganche en pagos.',
    financing: 'El saldo va en mensualidades. Puede llevar enganche en pagos.',
};
function isCashContract(contract) {
    return contract?.sale_type === 'cash';
}
function isDownPaymentFinanced(contract) {
    const value = contract?.down_payment_financed;
    return value === true || Number(value) === 1;
}
function resolveContractSaleKind(contract) {
    if (!isCashContract(contract)) {
        return 'financing';
    }
    return isDownPaymentFinanced(contract) ? 'cash_installments' : 'cash';
}
exports.resolveContractSaleMark = resolveContractSaleKind;
function contractSaleTypeLabel(contract) {
    return exports.CONTRACT_SALE_KIND_LABELS[resolveContractSaleKind(contract)];
}
function contractSaleTypeHint(contract) {
    return exports.CONTRACT_SALE_KIND_HINTS[resolveContractSaleKind(contract)];
}
//# sourceMappingURL=contract-sale-type.util.js.map