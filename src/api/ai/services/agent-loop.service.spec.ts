import { BadRequestException } from '@nestjs/common';
import type { AgentTool } from '../agent.types';
import { AgentLoopService } from './agent-loop.service';

const caller = { tenantId: 't', userId: 'u', name: '' };
const text = (value: string) => ({ stop_reason: 'end_turn', content: [{ type: 'text', text: value }] });
const use = (name: string) => ({ stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 'x', name, input: { a: 1 } }] });

function setup(responses: unknown[], allowed: string[]) {
  // Se copia cada petición: el arreglo de mensajes sigue creciendo después.
  const requests: any[] = [];
  const create = jest.fn(async (request: any) => {
    requests.push(JSON.parse(JSON.stringify(request)));
    return responses.shift() ?? use('ver');
  });
  const loop = new AgentLoopService(
    { agentClient: async () => ({ client: { beta: { messages: { create } } }, model: 'm', useFallback: false }) } as any,
    { hasPermission: async (_u: string, _t: string, _e: string, action: string) => allowed.includes(action) } as any,
    { query: async () => [] } as any,
  );
  jest.spyOn(loop, 'ensureEnabled').mockResolvedValue();
  return { loop, requests };
}

const tool = (name: string, action: string, run: AgentTool<string>['run']): AgentTool<string> => ({
  name,
  description: '',
  input_schema: {},
  permissions: [{ entity: 'e', action }],
  run,
});

describe('AgentLoopService', () => {
  it('solo ofrece las herramientas permitidas y rechaza las demás', async () => {
    const write = jest.fn();
    const { loop, requests } = setup([use('cambiar'), text('No tienes permiso')], ['Read']);
    const result = await loop.turn(
      caller,
      { system: (names) => names.join(), context: 'c', tools: [tool('ver', 'Read', jest.fn()), tool('cambiar', 'Update', write)] },
      { message: 'hola', history: [] },
    );
    expect(requests[0].tools.map((item: any) => item.name)).toEqual(['ver']);
    expect(write).not.toHaveBeenCalled();
    expect(requests[1].messages.at(-1).content[0].content).toContain('no disponible');
    expect(result.reply).toBe('No tienes permiso');
  });

  it('pasa la tarjeta a la pantalla y el motivo del rechazo a la IA', async () => {
    const card = { type: 'navigate' as const, label: 'x', url: '/x' };
    const { loop, requests } = setup([use('ver'), use('falla'), text('Listo')], ['Read']);
    const result = await loop.turn(
      caller,
      {
        system: () => '',
        context: 'c',
        tools: [
          tool('ver', 'Read', () => ({ content: {}, action: card })),
          tool('falla', 'Read', () => {
            throw new BadRequestException('noviembre 2026 está cerrado');
          }),
        ],
      },
      { message: 'hola', history: [{ role: 'assistant', text: 'previo' }, { role: 'user', text: 'antes' }] },
    );
    expect(result.actions).toEqual([card]);
    expect(requests[2].messages.at(-1).content[0].content).toContain('está cerrado');
    // El historial empieza con el usuario y los turnos se alternan.
    expect(requests[0].messages.map((item: any) => item.role)).toEqual(['user']);
  });

  it('no expone errores internos', async () => {
    const { loop, requests } = setup([use('ver'), text('Listo')], ['Read']);
    await loop.turn(
      caller,
      { system: () => '', context: 'c', tools: [tool('ver', 'Read', () => Promise.reject(new Error('SELECT secreto')))] },
      { message: 'hola', history: [] },
    );
    expect(JSON.stringify(requests[1])).not.toContain('secreto');
  });

  it('en la última vuelta obliga a contestar', async () => {
    const { loop, requests } = setup([], ['Read']);
    await loop.turn(caller, { system: () => '', context: 'c', tools: [tool('ver', 'Read', () => ({ content: {} }))] }, { message: 'hola', history: [] });
    expect(requests).toHaveLength(9);
    expect(requests[8].tool_choice).toEqual({ type: 'none' });
    expect(requests[7].tool_choice).toBeUndefined();
  });
});
