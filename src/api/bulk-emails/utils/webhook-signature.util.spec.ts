import { createHmac } from 'crypto';
import { isValidSignature } from './webhook-signature.util';

describe('isValidSignature', () => {
  const key = Buffer.from('una clave de prueba');
  const secret = `whsec_${key.toString('base64')}`;
  const now = 1_800_000_000_000;
  const timestamp = String(now / 1000);
  const sign = (body: string) => `v1,${createHmac('sha256', key).update(`m1.${timestamp}.${body}`).digest('base64')}`;

  it('acepta la firma correcta, también entre varias', () => {
    expect(isValidSignature(secret, { id: 'm1', timestamp, signature: `v1,AAAA ${sign('{}')}` }, '{}', now)).toBe(true);
  });

  it('rechaza cuerpo cambiado, aviso viejo y datos faltantes', () => {
    expect(isValidSignature(secret, { id: 'm1', timestamp, signature: sign('{}') }, '{"a":1}', now)).toBe(false);
    expect(isValidSignature(secret, { id: 'm1', timestamp, signature: sign('{}') }, '{}', now + 301_000)).toBe(false);
    expect(isValidSignature(secret, { id: 'm1', timestamp }, '{}', now)).toBe(false);
  });
});
