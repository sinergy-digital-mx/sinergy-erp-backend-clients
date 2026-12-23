"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolveReturnReasons = resolveReturnReasons;
const common_1 = require("@nestjs/common");
const shipping_delivery_service_1 = require("../shippings/services/shipping-delivery.service");
function resolveReturnReasons(dto, details, delivered) {
    const input = new Map((dto.lines ?? []).map((line) => [line.sales_order_detail_id, line]));
    const result = new Map();
    for (const detail of details) {
        if ((0, shipping_delivery_service_1.toQty)((0, shipping_delivery_service_1.toQty)(detail.quantity) - (delivered.get(detail.id) ?? 0)) <= 0)
            continue;
        const line = input.get(detail.id);
        const reason = line?.reason ?? dto.reason ?? null;
        const name = detail.product?.name ?? 'un producto';
        if (!reason)
            throw new common_1.BadRequestException(`Indica por qué no se entregó completo: ${name}`);
        const notes = line?.notes?.trim() || null;
        if (reason === 'other' && !notes && !dto.notes?.trim()) {
            throw new common_1.BadRequestException(`Escribe el motivo de ${name}`);
        }
        result.set(detail.id, { reason, notes });
    }
    return result;
}
//# sourceMappingURL=return-reasons.util.js.map