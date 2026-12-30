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
exports.AccessConfirmDto = exports.AccessTurnDto = exports.AccessSessionDto = exports.OpenAccessSessionDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
const agent_dto_1 = require("../../ai/dto/agent.dto");
class OpenAccessSessionDto {
    password;
}
exports.OpenAccessSessionDto = OpenAccessSessionDto;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Contraseña del usuario que abre el asistente' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: 'Escribe tu contraseña' }),
    (0, class_validator_1.MaxLength)(200),
    __metadata("design:type", String)
], OpenAccessSessionDto.prototype, "password", void 0);
class AccessSessionDto {
    session_token;
}
exports.AccessSessionDto = AccessSessionDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(64, 64),
    __metadata("design:type", String)
], AccessSessionDto.prototype, "session_token", void 0);
class AccessTurnDto extends agent_dto_1.AgentTurnDto {
    session_token;
}
exports.AccessTurnDto = AccessTurnDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(64, 64),
    __metadata("design:type", String)
], AccessTurnDto.prototype, "session_token", void 0);
class AccessConfirmDto extends agent_dto_1.AgentConfirmDto {
    session_token;
}
exports.AccessConfirmDto = AccessConfirmDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(64, 64),
    __metadata("design:type", String)
], AccessConfirmDto.prototype, "session_token", void 0);
//# sourceMappingURL=access-assistant.dto.js.map