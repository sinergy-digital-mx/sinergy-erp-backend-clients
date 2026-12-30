"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cleanRfc = exports.GENERIC_RFCS = void 0;
exports.readParties = readParties;
exports.rfcsIn = rfcsIn;
const cfdi_xml_parser_1 = require("./cfdi-xml.parser");
exports.GENERIC_RFCS = ['XAXX010101000', 'XEXX010101000'];
const cleanRfc = (value) => String(value ?? '')
    .replace(/&amp;/g, '&')
    .replace(/[\s-]/g, '')
    .toUpperCase();
exports.cleanRfc = cleanRfc;
function readParties(raw) {
    try {
        const cfdi = (0, cfdi_xml_parser_1.parseStampedCfdiXml)((0, cfdi_xml_parser_1.normalizeCfdiXml)(raw.replace(/^\uFEFF/, '')));
        return {
            uuid: cfdi.timbre.uuid.toUpperCase(),
            type: (cfdi.tipoComprobante || 'I').slice(0, 1).toUpperCase(),
            folio: `${cfdi.serie}${cfdi.folio}` || cfdi.timbre.uuid.slice(0, 8).toUpperCase(),
            issuer_rfc: (0, exports.cleanRfc)(cfdi.emisor.rfc),
            issuer_name: (cfdi.emisor.nombre || '').replace(/&amp;/g, '&').trim(),
            receiver_rfc: (0, exports.cleanRfc)(cfdi.receptor.rfc),
            receiver_name: (cfdi.receptor.nombre || '').replace(/&amp;/g, '&').trim(),
            total: Number(cfdi.total) || 0,
        };
    }
    catch {
        return null;
    }
}
function rfcsIn(text) {
    const found = text.toUpperCase().match(/(?<![A-ZÑ&0-9])[A-ZÑ&]{3,4}\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])[A-Z\d]{3}(?![A-Z0-9])/g);
    return [...new Set(found ?? [])];
}
//# sourceMappingURL=invoice-owner.util.js.map