"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.QzService = void 0;
const common_1 = require("@nestjs/common");
const crypto_1 = require("crypto");
let QzService = class QzService {
    certificate;
    privateKey;
    getCertificate() {
        const certificate = this.readCertificate();
        if (!certificate) {
            throw new common_1.ServiceUnavailableException('La firma de QZ Tray no está configurada en el servidor');
        }
        return certificate;
    }
    sign(request) {
        const key = this.readPrivateKey();
        if (!key) {
            throw new common_1.ServiceUnavailableException('La firma de QZ Tray no está configurada en el servidor');
        }
        const signer = (0, crypto_1.createSign)('SHA512');
        signer.update(request ?? '');
        signer.end();
        return signer.sign(key, 'base64');
    }
    readCertificate() {
        if (this.certificate === undefined) {
            this.certificate = decodePem(process.env.QZ_CERTIFICATE_B64);
        }
        return this.certificate;
    }
    readPrivateKey() {
        if (this.privateKey === undefined) {
            this.privateKey = decodePem(process.env.QZ_PRIVATE_KEY_B64);
        }
        return this.privateKey;
    }
};
exports.QzService = QzService;
exports.QzService = QzService = __decorate([
    (0, common_1.Injectable)()
], QzService);
function decodePem(value) {
    const raw = String(value ?? '').trim();
    if (!raw)
        return null;
    const text = raw.includes('-----BEGIN') ? raw : Buffer.from(raw, 'base64').toString('utf8');
    return text.includes('-----BEGIN') ? text.replace(/\\n/g, '\n') : null;
}
//# sourceMappingURL=qz.service.js.map