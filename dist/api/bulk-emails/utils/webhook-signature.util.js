"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isValidSignature = isValidSignature;
const crypto_1 = require("crypto");
function isValidSignature(secret, headers, body, now = Date.now()) {
    const { id, timestamp, signature } = headers;
    if (!id || !timestamp || !signature)
        return false;
    const seconds = Number(timestamp);
    if (!Number.isFinite(seconds) || Math.abs(now / 1000 - seconds) > 300)
        return false;
    const key = Buffer.from(secret.replace(/^whsec_/, ''), 'base64');
    const expected = (0, crypto_1.createHmac)('sha256', key).update(`${id}.${timestamp}.${body}`).digest();
    return signature.split(' ').some((entry) => {
        const [version, value] = entry.split(',');
        if (version !== 'v1' || !value)
            return false;
        const received = Buffer.from(value, 'base64');
        return received.length === expected.length && (0, crypto_1.timingSafeEqual)(received, expected);
    });
}
//# sourceMappingURL=webhook-signature.util.js.map