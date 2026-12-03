import { createVerify, generateKeyPairSync } from 'crypto';
import { ServiceUnavailableException } from '@nestjs/common';
import { QzService } from './qz.service';

describe('QzService', () => {
  const original = { ...process.env };

  afterEach(() => {
    process.env = { ...original };
  });

  it('firma con SHA512 y la firma se verifica con la llave pública', () => {
    const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
    const pem = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
    process.env.QZ_PRIVATE_KEY_B64 = Buffer.from(pem).toString('base64');

    const service = new QzService();
    const signature = service.sign('solicitud-de-prueba');

    const verifier = createVerify('SHA512');
    verifier.update('solicitud-de-prueba');
    expect(verifier.verify(publicKey, signature, 'base64')).toBe(true);
  });

  it('avisa si el servidor no tiene la configuración', () => {
    delete process.env.QZ_PRIVATE_KEY_B64;
    delete process.env.QZ_CERTIFICATE_B64;
    const service = new QzService();
    expect(() => service.sign('x')).toThrow(ServiceUnavailableException);
    expect(() => service.getCertificate()).toThrow(ServiceUnavailableException);
  });
});
