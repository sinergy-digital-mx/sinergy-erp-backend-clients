import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PriceListVersionsService } from './price-list-versions.service';

/** Publica los borradores programados cuando llega su hora. Si el servidor estuvo apagado, los publica al volver. */
@Injectable()
export class PriceListScheduleService {
  private readonly logger = new Logger(PriceListScheduleService.name);
  private running = false;

  constructor(private readonly versions: PriceListVersionsService) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async publishDue(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      for (const row of await this.versions.dueVersions()) {
        try {
          if (await this.versions.publishScheduled(row)) this.logger.log(`Lista de precios programada publicada: ${row.id}`);
        } catch (error) {
          // Se vuelve a intentar en el siguiente minuto; en pantalla sale como atrasada.
          this.logger.error(`No se pudo publicar la lista programada ${row.id}`, error instanceof Error ? error.stack : String(error));
        }
      }
    } catch (error) {
      this.logger.error('No se pudieron leer las listas programadas', error instanceof Error ? error.stack : String(error));
    } finally {
      this.running = false;
    }
  }
}
