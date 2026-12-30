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
var PriceListScheduleService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PriceListScheduleService = void 0;
const common_1 = require("@nestjs/common");
const schedule_1 = require("@nestjs/schedule");
const price_list_versions_service_1 = require("./price-list-versions.service");
let PriceListScheduleService = PriceListScheduleService_1 = class PriceListScheduleService {
    versions;
    logger = new common_1.Logger(PriceListScheduleService_1.name);
    running = false;
    constructor(versions) {
        this.versions = versions;
    }
    async publishDue() {
        if (this.running)
            return;
        this.running = true;
        try {
            for (const row of await this.versions.dueVersions()) {
                try {
                    if (await this.versions.publishScheduled(row))
                        this.logger.log(`Lista de precios programada publicada: ${row.id}`);
                }
                catch (error) {
                    this.logger.error(`No se pudo publicar la lista programada ${row.id}`, error instanceof Error ? error.stack : String(error));
                }
            }
        }
        catch (error) {
            this.logger.error('No se pudieron leer las listas programadas', error instanceof Error ? error.stack : String(error));
        }
        finally {
            this.running = false;
        }
    }
};
exports.PriceListScheduleService = PriceListScheduleService;
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_MINUTE),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], PriceListScheduleService.prototype, "publishDue", null);
exports.PriceListScheduleService = PriceListScheduleService = PriceListScheduleService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [price_list_versions_service_1.PriceListVersionsService])
], PriceListScheduleService);
//# sourceMappingURL=price-list-schedule.service.js.map