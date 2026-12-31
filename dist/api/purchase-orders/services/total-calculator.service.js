"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TotalCalculatorService = void 0;
const common_1 = require("@nestjs/common");
const receive_purchase_order_dto_1 = require("../dto/receive-purchase-order.dto");
const purchase_order_line_breakdown_util_1 = require("../utils/purchase-order-line-breakdown.util");
let TotalCalculatorService = class TotalCalculatorService {
    getEffectiveQuantity(item) {
        const hasLots = Array.isArray(item.lots) && item.lots.length > 0;
        const lotMode = item.lot_mode || (hasLots ? receive_purchase_order_dto_1.ReceiptLotMode.MULTIPLE : receive_purchase_order_dto_1.ReceiptLotMode.SINGLE);
        if (lotMode === receive_purchase_order_dto_1.ReceiptLotMode.MULTIPLE) {
            return (item.lots || []).reduce((sum, lot) => sum + Number(lot.quantity || 0), 0);
        }
        return Number(item.quantity || 0);
    }
    calculateReceivedTotals(items) {
        return (0, purchase_order_line_breakdown_util_1.computeReceivedTotals)(items.map((item) => ({
            quantity: this.getEffectiveQuantity(item),
            unit_total: item.unit_total,
            iva_percentage: item.iva_percentage,
            iva_unit: item.iva_unit,
            ieps_percentage: item.ieps_percentage,
            ieps_unit: item.ieps_unit,
        })));
    }
    calculateReceivedSubtotal(items) {
        return this.calculateReceivedTotals(items).subtotal;
    }
    calculateReceivedIvaTotal(items) {
        return this.calculateReceivedTotals(items).iva;
    }
    calculateReceivedIepsTotal(items) {
        return this.calculateReceivedTotals(items).ieps;
    }
    calculateReceivedTotal(items) {
        return this.calculateReceivedTotals(items).total;
    }
};
exports.TotalCalculatorService = TotalCalculatorService;
exports.TotalCalculatorService = TotalCalculatorService = __decorate([
    (0, common_1.Injectable)()
], TotalCalculatorService);
//# sourceMappingURL=total-calculator.service.js.map