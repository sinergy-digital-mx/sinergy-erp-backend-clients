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
exports.ReturnPickTaskDto = exports.ReturnPickLineDto = exports.VERIFY_ISSUES = void 0;
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
exports.VERIFY_ISSUES = ['missing', 'excess', 'qty'];
class ReturnPickLineDto {
    id;
    issue;
    qty;
}
exports.ReturnPickLineDto = ReturnPickLineDto;
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], ReturnPickLineDto.prototype, "id", void 0);
__decorate([
    (0, class_validator_1.IsIn)(exports.VERIFY_ISSUES),
    __metadata("design:type", String)
], ReturnPickLineDto.prototype, "issue", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], ReturnPickLineDto.prototype, "qty", void 0);
class ReturnPickTaskDto {
    notes;
    lines;
}
exports.ReturnPickTaskDto = ReturnPickTaskDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(500),
    __metadata("design:type", String)
], ReturnPickTaskDto.prototype, "notes", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => ReturnPickLineDto),
    __metadata("design:type", Array)
], ReturnPickTaskDto.prototype, "lines", void 0);
//# sourceMappingURL=return-pick-task.dto.js.map