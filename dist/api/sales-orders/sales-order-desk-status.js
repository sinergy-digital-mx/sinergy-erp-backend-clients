"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SALES_ORDER_DESK_STATUSES = exports.SALES_ORDER_STATUS_ON_TRUCK_LEGACY = exports.SALES_ORDER_STATUS_ON_TRUCK = exports.SALES_ORDER_STATUS_READY_LEGACY = exports.SALES_ORDER_STATUS_READY_TO_SHIP = exports.SALES_ORDER_STATUS_SELECTING = exports.SALES_ORDER_STATUS_CREATED_PEPS = exports.SALES_ORDER_STATUS_CREATED = void 0;
exports.isReadyToShipStatus = isReadyToShipStatus;
exports.isOnTruckStatus = isOnTruckStatus;
exports.isLockedDeskStatus = isLockedDeskStatus;
exports.statusWhenLoaded = statusWhenLoaded;
exports.SALES_ORDER_STATUS_CREATED = 'Creada';
exports.SALES_ORDER_STATUS_CREATED_PEPS = 'Creada PEPS';
exports.SALES_ORDER_STATUS_SELECTING = 'En Selección';
exports.SALES_ORDER_STATUS_READY_TO_SHIP = 'Lista para envío';
exports.SALES_ORDER_STATUS_READY_LEGACY = 'Lista para entrega';
exports.SALES_ORDER_STATUS_ON_TRUCK = 'En camión';
exports.SALES_ORDER_STATUS_ON_TRUCK_LEGACY = 'En Camino';
exports.SALES_ORDER_DESK_STATUSES = [
    exports.SALES_ORDER_STATUS_CREATED,
    exports.SALES_ORDER_STATUS_CREATED_PEPS,
    exports.SALES_ORDER_STATUS_SELECTING,
    exports.SALES_ORDER_STATUS_READY_TO_SHIP,
    exports.SALES_ORDER_STATUS_READY_LEGACY,
    exports.SALES_ORDER_STATUS_ON_TRUCK,
    exports.SALES_ORDER_STATUS_ON_TRUCK_LEGACY,
];
function isReadyToShipStatus(status) {
    return status === exports.SALES_ORDER_STATUS_READY_TO_SHIP || status === exports.SALES_ORDER_STATUS_READY_LEGACY;
}
function isOnTruckStatus(status) {
    return status === exports.SALES_ORDER_STATUS_ON_TRUCK || status === exports.SALES_ORDER_STATUS_ON_TRUCK_LEGACY;
}
function isLockedDeskStatus(status) {
    return isReadyToShipStatus(status) || isOnTruckStatus(status);
}
function statusWhenLoaded(order) {
    if (order.requires_selection_assembly || isReadyToShipStatus(order.general_status)) {
        return exports.SALES_ORDER_STATUS_ON_TRUCK;
    }
    return exports.SALES_ORDER_STATUS_ON_TRUCK_LEGACY;
}
//# sourceMappingURL=sales-order-desk-status.js.map