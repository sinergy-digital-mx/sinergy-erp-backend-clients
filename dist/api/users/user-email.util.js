"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeLoginEmail = normalizeLoginEmail;
function normalizeLoginEmail(email) {
    const value = String(email ?? '').trim().toLowerCase();
    return value || null;
}
//# sourceMappingURL=user-email.util.js.map