import { HttpException } from '@nestjs/common';

const BEAT_MS = 20_000;

/** Lo que se usa de la respuesta de Express. */
interface StreamResponse {
  status(code: number): StreamResponse;
  json(body: unknown): unknown;
  setHeader(name: string, value: string): unknown;
  write(chunk: string): unknown;
  end(chunk?: string): unknown;
  on(event: 'close', listener: () => void): unknown;
}

/**
 * Responde un trabajo que puede pasar del minuto. nginx corta si el servidor calla 60 s: se mandan espacios
 * mientras tanto (no cambian el JSON). Con la respuesta ya empezada, el error viaja como `{ failed, message }`.
 */
export async function sendSlowJson(res: StreamResponse, work: Promise<object>, beatMs = BEAT_MS): Promise<void> {
  let started = false;
  const timer = setInterval(() => {
    if (!started) res.status(200).setHeader('Content-Type', 'application/json; charset=utf-8');
    started = true;
    res.write(' ');
  }, beatMs);
  res.on('close', () => clearInterval(timer));
  try {
    const body = await work;
    if (started) res.end(JSON.stringify(body));
    else res.status(200).json(body);
  } catch (error) {
    if (!started) throw error;
    const message = error instanceof HttpException ? error.message : 'No se pudo armar el formato. Intenta otra vez.';
    res.end(JSON.stringify({ failed: true, message }));
  } finally {
    clearInterval(timer);
  }
}
