import { round2 } from './ledger-postings.util';

export interface MatchMovement {
  id: string;
  date: string;
  amount: number;
  text: string;
}

/** Importe que una póliza mueve en el banco: un renglón, un pago que cubre varias órdenes o el total de la póliza. */
export interface MatchCandidate {
  entry_id: string;
  date: string;
  amount: number;
  text: string;
}

const MAX_DAYS = 5;

export const daysBetween = (a: string, b: string): number =>
  Math.abs(Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / 86_400_000;

const words = (text: string): Set<string> =>
  new Set(
    text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .split(/[^A-Z0-9]+/)
      .filter((word) => word.length >= 4 && !COMMON.has(word)),
  );
const COMMON = new Set(['PAGO', 'SPEI', 'TRANSFERENCIA', 'DEPOSITO', 'RETIRO', 'CUENTA', 'BANCO', 'ENVIADO', 'RECIBIDO', 'MEXICO', 'TIJUANA', 'PRUEBA', 'FACTURA', 'COBRANZA']);

export function commonWords(a: string, b: string): number {
  const other = words(b);
  return [...words(a)].filter((word) => other.has(word)).length;
}

/**
 * Liga cada movimiento con su póliza por importe y fecha. Con importes repetidos solo liga si el nombre o la
 * referencia lo aclara: es mejor dejarlo pendiente que ligarlo con el pago de otro.
 * `available` es lo que a cada póliza le falta por cubrir en el banco.
 */
export function matchMovements(
  movements: MatchMovement[],
  candidates: MatchCandidate[],
  available: Map<string, number>,
): Map<string, string> {
  const result = new Map<string, string>();
  const left = new Map(available);
  const fits = (entryId: string, amount: number): boolean => {
    const rest = left.get(entryId) ?? 0;
    return Math.sign(rest) === Math.sign(amount) && Math.abs(rest) + 0.005 >= Math.abs(amount);
  };
  const options = (movement: MatchMovement): MatchCandidate[] => {
    const byEntry = new Map<string, MatchCandidate>();
    for (const candidate of candidates) {
      if (Math.abs(candidate.amount - movement.amount) >= 0.005 || !fits(candidate.entry_id, movement.amount)) continue;
      if (daysBetween(candidate.date, movement.date) > MAX_DAYS) continue;
      const known = byEntry.get(candidate.entry_id);
      if (!known || commonWords(movement.text, candidate.text) > commonWords(movement.text, known.text)) {
        byEntry.set(candidate.entry_id, candidate);
      }
    }
    return [...byEntry.values()];
  };
  const take = (movement: MatchMovement, entryId: string): void => {
    result.set(movement.id, entryId);
    left.set(entryId, round2((left.get(entryId) ?? 0) - movement.amount));
  };

  // Primero lo que el nombre o la referencia aclara; después lo que solo tiene una opción.
  for (const byText of [true, false]) {
    let progress = true;
    while (progress) {
      progress = false;
      const pending = movements.filter((movement) => !result.has(movement.id)).map((movement) => ({ movement, found: options(movement) }));
      for (const { movement, found } of pending) {
        const current = found.filter((candidate) => fits(candidate.entry_id, movement.amount));
        let chosen: string | null = null;
        if (byText) {
          const scored = current
            .map((candidate) => ({ candidate, score: commonWords(movement.text, candidate.text) }))
            .sort((a, b) => b.score - a.score);
          if (scored[0]?.score > 0 && scored[0].score > (scored[1]?.score ?? 0)) chosen = scored[0].candidate.entry_id;
        } else if (current.length === 1) {
          // Si otro movimiento igual también podría ser esa póliza y no caben los dos, no se adivina.
          const entryId = current[0].entry_id;
          const rivals = pending.filter(
            (other) =>
              other.movement !== movement &&
              !result.has(other.movement.id) &&
              other.found.some((candidate) => candidate.entry_id === entryId) &&
              Math.abs(left.get(entryId) ?? 0) + 0.005 < Math.abs(movement.amount + other.movement.amount),
          );
          if (!rivals.length) chosen = entryId;
        }
        if (chosen) {
          take(movement, chosen);
          progress = true;
        }
      }
    }
  }
  return result;
}
