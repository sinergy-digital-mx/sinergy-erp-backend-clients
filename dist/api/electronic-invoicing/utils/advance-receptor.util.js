"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PUBLIC_USO_CFDI = exports.PUBLIC_REGIMEN = exports.PUBLIC_NAME = exports.PUBLIC_RFC = void 0;
exports.isGenericRfc = isGenericRfc;
exports.resolveAdvanceReceptor = resolveAdvanceReceptor;
const cfdi_regimen_person_util_1 = require("./cfdi-regimen-person.util");
exports.PUBLIC_RFC = 'XAXX010101000';
exports.PUBLIC_NAME = 'PUBLICO EN GENERAL';
exports.PUBLIC_REGIMEN = '616';
exports.PUBLIC_USO_CFDI = 'S01';
const RFC_PATTERN = /^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/;
function isGenericRfc(rfc) {
    const clean = String(rfc ?? '').replace(/[\s-]/g, '').toUpperCase();
    return clean === exports.PUBLIC_RFC || clean === 'XEXX010101000';
}
function fiveDigits(value) {
    const digits = String(value ?? '').replace(/\D/g, '');
    return digits.length === 5 ? digits : null;
}
function personName(customer, walkIn) {
    if (!customer || walkIn)
        return '';
    return (customer.company_name?.trim() ||
        [customer.name, customer.lastname].filter(Boolean).join(' ').trim() ||
        '');
}
function resolveAdvanceReceptor(customer, lugarExpedicion, options = {}) {
    const rfc = String(customer?.fiscal_rfc ?? '').replace(/[\s-]/g, '').toUpperCase();
    const postal = fiveDigits(customer?.fiscal_postal_code);
    const generic = !!options.forcePublic || !!options.walkIn || !RFC_PATTERN.test(rfc) || isGenericRfc(rfc) || !postal;
    if (generic) {
        const forcedName = options.forcePublic && !options.walkIn
            ? customer?.fiscal_razon_social?.trim() || personName(customer, false)
            : '';
        const nombre = (options.walkInName?.trim() || forcedName || personName(customer, !!options.walkIn) || exports.PUBLIC_NAME)
            .toUpperCase()
            .slice(0, 254);
        return { rfc: exports.PUBLIC_RFC, nombre, regimen: exports.PUBLIC_REGIMEN, postalCode: lugarExpedicion, generic: true };
    }
    return {
        rfc,
        nombre: customer?.fiscal_razon_social?.trim() || personName(customer, false) || exports.PUBLIC_NAME,
        regimen: (0, cfdi_regimen_person_util_1.inferReceptorRegimen)(rfc, customer?.fiscal_person_type, customer?.fiscal_regimen),
        postalCode: postal,
        generic: false,
    };
}
//# sourceMappingURL=advance-receptor.util.js.map