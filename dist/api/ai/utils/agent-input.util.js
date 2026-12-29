"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.callerFrom = exports.numberInput = exports.textInput = exports.normalizeText = void 0;
exports.parseHistory = parseHistory;
exports.parsePayload = parsePayload;
exports.matchesWords = matchesWords;
const common_1 = require("@nestjs/common");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
function parseHistory(raw) {
    if (!raw)
        return [];
    try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    }
    catch {
        return [];
    }
}
async function parsePayload(type, payload) {
    const dto = (0, class_transformer_1.plainToInstance)(type, payload);
    const errors = await (0, class_validator_1.validate)(dto, { whitelist: true });
    if (errors.length)
        throw new common_1.BadRequestException(firstMessage(errors) ?? 'Los datos de la tarjeta no son válidos');
    return dto;
}
function firstMessage(errors) {
    for (const error of errors) {
        const message = Object.values(error.constraints ?? {})[0] ?? firstMessage(error.children ?? []);
        if (message)
            return message;
    }
    return undefined;
}
const normalizeText = (value) => String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
exports.normalizeText = normalizeText;
function matchesWords(text, search) {
    const target = (0, exports.normalizeText)(text);
    return (0, exports.normalizeText)(search)
        .split(' ')
        .filter(Boolean)
        .every((word) => target.includes(word));
}
const textInput = (value, max = 200) => typeof value === 'string' || typeof value === 'number' ? String(value).trim().slice(0, max) : '';
exports.textInput = textInput;
const numberInput = (value) => {
    if (value === null || value === undefined || value === '' || typeof value === 'boolean')
        return null;
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
};
exports.numberInput = numberInput;
const callerFrom = (user) => ({
    tenantId: user.tenant_id ?? user.tenantId,
    userId: user.user_id ?? user.id,
    name: [user.first_name, user.last_name].filter(Boolean).join(' '),
});
exports.callerFrom = callerFrom;
//# sourceMappingURL=agent-input.util.js.map