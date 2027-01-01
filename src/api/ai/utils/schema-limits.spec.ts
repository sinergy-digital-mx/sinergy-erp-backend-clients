import * as fs from 'fs';
import * as path from 'path';

/** Límites del proveedor de IA para el JSON de respuesta; si se pasan, rechaza toda la solicitud con 400. */
const MAX_UNIONS = 16;
const MAX_OPTIONAL = 24;

function count(node: unknown): { unions: number; optional: number } {
  const total = { unions: 0, optional: 0 };
  const visit = (value: any): void => {
    if (!value || typeof value !== 'object') return;
    if (Array.isArray(value.anyOf) || Array.isArray(value.type)) total.unions += 1;
    if (value.type === 'object' && value.properties) {
      total.optional += Object.keys(value.properties).filter((key) => !(value.required ?? []).includes(key)).length;
    }
    Object.values(value).forEach(visit);
  };
  visit(node);
  return total;
}

function files(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return files(full);
    return /\.(prompts|util)\.ts$/.test(entry.name) && /export const \w*SCHEMA\b/.test(fs.readFileSync(full, 'utf8')) ? [full] : [];
  });
}

describe('Formatos de respuesta de la IA', () => {
  const schemas = files(path.join(__dirname, '../..')).flatMap((file) =>
    Object.entries(require(file) as Record<string, unknown>).filter(([name]) => name.endsWith('SCHEMA')),
  );

  it('encuentra los formatos', () => expect(schemas.map(([name]) => name)).toContain('PURCHASE_ASSISTANT_SCHEMA'));

  it.each(schemas)('%s cabe en los límites del proveedor', (_name, schema) => {
    const { unions, optional } = count(schema);
    expect(unions).toBeLessThanOrEqual(MAX_UNIONS);
    expect(optional).toBeLessThanOrEqual(MAX_OPTIONAL);
  });
});
