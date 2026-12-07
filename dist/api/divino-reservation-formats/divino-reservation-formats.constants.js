"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEMO_RESERVATION_BRAND = exports.DIVINO_RESERVATION_BRAND = exports.DIVINO_RESERVATION_ENTITY_CODE = exports.DIVINO_RESERVATION_MODULE_CODE = exports.DIVINO_RESERVATION_ALLOWED_TENANT_ID = void 0;
exports.reservationBrandFor = reservationBrandFor;
exports.DIVINO_RESERVATION_ALLOWED_TENANT_ID = '54481b63-5516-458d-9bb3-d4e5cb028864';
exports.DIVINO_RESERVATION_MODULE_CODE = 'divino_reservation_formats';
exports.DIVINO_RESERVATION_ENTITY_CODE = 'DivinoReservationFormat';
exports.DIVINO_RESERVATION_BRAND = {
    address: 'Ctra. escénica Tij-Eda Km 77.5, Ens, B.C.',
    email: 'info@valledivino.mx',
    phone: '+52 (646) 155 0186',
    website: 'WWW.GIVELIVING.MX',
    facebook: '/ValleDivinoBAJA',
    instagram: '@ValleDivinoMX',
    defaultPayableTo: 'Valdetierra SA de CV',
    projectName: 'Divino',
    projectLocation: 'KM 77 de la carretera escénica Tijuana - Ensenada, Baja California, México',
};
exports.DEMO_RESERVATION_BRAND = {
    address: 'Carretera escénica Km 42, Ensenada, B.C.',
    email: 'ventas@vallearboleda.mx',
    phone: '+52 (646) 200 4180',
    website: 'WWW.VALLEARBOLEDA.MX',
    facebook: '/ValleArboleda',
    instagram: '@ValleArboleda',
    defaultPayableTo: 'Grupo Arboleda SA de CV',
    projectName: 'Arboleda',
    projectLocation: 'Km 42 de la carretera escénica Tijuana - Ensenada, Baja California, México',
};
const DEMO_TENANT_ID = 'd3e0a5c1-7b2f-4c8e-9a61-5f0b2c4d8e17';
function reservationBrandFor(tenantId) {
    return tenantId === DEMO_TENANT_ID ? exports.DEMO_RESERVATION_BRAND : exports.DIVINO_RESERVATION_BRAND;
}
//# sourceMappingURL=divino-reservation-formats.constants.js.map