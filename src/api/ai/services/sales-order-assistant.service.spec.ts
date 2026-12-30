import { ASSISTANT_EXTRACT_SCHEMA } from '../utils/sales-order-assistant.prompts';
import { SalesOrderAssistantService } from './sales-order-assistant.service';

const base = { reply: 'Listo', customer_hint: null, delivery_date: null, delivery_time: null, lines: [] };

function setup(answer: Record<string, unknown>) {
  const structured = jest.fn().mockResolvedValue({ ...base, ...answer });
  const service = new SalesOrderAssistantService({ structured } as any, { query: jest.fn().mockResolvedValue([]) } as any);
  const sentText = () => structured.mock.calls[0][1].content.at(-1).text as string;
  return { service, sentText };
}
const input = { message: 'llamar antes', history: [], lines: [], customer_id: null };

describe('Crear orden con IA: notas', () => {
  it('pide las notas generales a la IA', () => {
    expect(ASSISTANT_EXTRACT_SCHEMA.required).toContain('notes');
  });

  it('devuelve las notas generales leídas', async () => {
    const { service } = setup({ notes: '  Entregar por la puerta de atrás. ' });
    expect((await service.turn('t', input)).notes).toBe('Entregar por la puerta de atrás.');
  });

  it('sin notas devuelve null y las largas caben en el campo', async () => {
    expect((await setup({ notes: null }).service.turn('t', input)).notes).toBeNull();
    expect((await setup({ notes: 'x'.repeat(900) }).service.turn('t', input)).notes).toHaveLength(500);
  });

  it('manda a la IA las notas que ya tiene el borrador para no perderlas', async () => {
    const { service, sentText } = setup({ notes: null });
    await service.turn('t', {
      ...input,
      notes: 'Preguntar por Juan',
      lines: [{ ref: 'cilantro', quantity: 3, unit: 'manojo', note: 'sin raíz', product_id: null }],
    });
    expect(sentText()).toContain('Preguntar por Juan');
    expect(sentText()).toContain('sin raíz');
  });
});
