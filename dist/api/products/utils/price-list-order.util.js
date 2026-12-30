"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.comparePriceLists = comparePriceLists;
function comparePriceLists(a, b) {
    const time = (list) => (list?.created_at ? new Date(list.created_at).getTime() : 0);
    const number = (list) => Number(list?.list_number ?? Number.MAX_SAFE_INTEGER);
    return time(a) - time(b) || number(a) - number(b);
}
//# sourceMappingURL=price-list-order.util.js.map