/**
 * Correo de usuario normalizado: sin espacios y en minúsculas.
 * Vacío = null (varios usuarios pueden no tener correo; con correo es único en todo el sistema).
 */
export function normalizeLoginEmail(email: string | null | undefined): string | null {
  const value = String(email ?? '').trim().toLowerCase();
  return value || null;
}
