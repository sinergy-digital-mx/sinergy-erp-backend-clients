import { BadRequestException } from '@nestjs/common';
import { sendSlowJson } from './slow-response.util';

function fakeResponse() {
  const res = {
    code: 0,
    text: '',
    status: (code: number) => ((res.code = code), res),
    json: (body: unknown) => (res.text += JSON.stringify(body)),
    setHeader: () => undefined,
    write: (chunk: string) => (res.text += chunk),
    end: (chunk = '') => (res.text += chunk),
    on: () => undefined,
  };
  return res;
}
const after = <T>(ms: number, run: () => T) => new Promise<T>((resolve, reject) => setTimeout(() => {
  try { resolve(run()); } catch (error) { reject(error); }
}, ms));

describe('sendSlowJson', () => {
  it('responde normal si termina pronto', async () => {
    const res = fakeResponse();
    await sendSlowJson(res, Promise.resolve({ a: 1 }));
    expect(res.text).toBe('{"a":1}');
  });

  it('mantiene la conexión y el JSON sigue siendo válido', async () => {
    const res = fakeResponse();
    await sendSlowJson(res, after(60, () => ({ a: 1 })), 10);
    expect(res.text.startsWith(' ')).toBe(true);
    expect(JSON.parse(res.text)).toEqual({ a: 1 });
  });

  it('un error pronto sigue su camino normal; uno tardío viaja en la respuesta', async () => {
    const fail = () => { throw new BadRequestException('No se pudo'); };
    await expect(sendSlowJson(fakeResponse(), after(1, fail))).rejects.toThrow('No se pudo');
    const res = fakeResponse();
    await sendSlowJson(res, after(60, fail), 10);
    expect(JSON.parse(res.text)).toEqual({ failed: true, message: 'No se pudo' });
  });
});
