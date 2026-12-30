"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BankCoverReaderService = void 0;
const common_1 = require("@nestjs/common");
const bank_cover_util_1 = require("../utils/bank-cover.util");
const ai_client_service_1 = require("./ai-client.service");
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
let BankCoverReaderService = class BankCoverReaderService {
    ai;
    constructor(ai) {
        this.ai = ai;
    }
    async read(tenantId, file) {
        if (!file?.buffer?.length)
            throw new common_1.BadRequestException('Sube la carátula del estado de cuenta');
        const isPdf = file.buffer.subarray(0, 5).toString('latin1') === '%PDF-';
        const type = String(file.mimetype || '').toLowerCase();
        if (!isPdf && !IMAGE_TYPES.includes(type))
            throw new common_1.BadRequestException('La carátula debe ser PDF, JPG, PNG o WEBP');
        if (!isPdf && file.buffer.length > 5 * 1024 * 1024)
            throw new common_1.BadRequestException('La foto pesa más de 5 MB');
        const data = file.buffer.toString('base64');
        const document = isPdf ? { type: 'document', data } : { type: 'image', mediaType: type, data };
        const raw = await this.ai.structured(tenantId, {
            content: [document, { type: 'text', text: bank_cover_util_1.BANK_COVER_INSTRUCTIONS }],
            schema: bank_cover_util_1.BANK_COVER_SCHEMA,
            refusalMessage: 'La IA no pudo leer este archivo. Llena los datos a mano.',
        });
        if (!raw.is_bank_document)
            throw new common_1.BadRequestException('Ese archivo no trae los datos de una cuenta de banco');
        return (0, bank_cover_util_1.normalizeBankCover)(raw);
    }
};
exports.BankCoverReaderService = BankCoverReaderService;
exports.BankCoverReaderService = BankCoverReaderService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [ai_client_service_1.AiClientService])
], BankCoverReaderService);
//# sourceMappingURL=bank-cover-reader.service.js.map