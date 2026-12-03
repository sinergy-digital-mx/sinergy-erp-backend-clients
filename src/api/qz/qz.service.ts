import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { createSign } from 'crypto';

/**
 * Firma de QZ Tray: el POS manda cada solicitud firmada con el certificado de Pólux, así QZ
 * deja marcar "Remember this decision" + Allow y no vuelve a preguntar en esa computadora.
 *
 * Variables del servidor (.env), en base64 de una sola línea:
 *   QZ_CERTIFICATE_B64  → certificado público (digital-certificate.txt)
 *   QZ_PRIVATE_KEY_B64  → llave privada (private-key.pem). Nunca va en el código.
 */
@Injectable()
export class QzService {
  private certificate: string | null | undefined;
  private privateKey: string | null | undefined;

  getCertificate(): string {
    const certificate = this.readCertificate();
    if (!certificate) {
      throw new ServiceUnavailableException('La firma de QZ Tray no está configurada en el servidor');
    }
    return certificate;
  }

  /** Firma con RSA-SHA512 y regresa base64 (lo que espera qz.security.setSignaturePromise). */
  sign(request: string): string {
    const key = this.readPrivateKey();
    if (!key) {
      throw new ServiceUnavailableException('La firma de QZ Tray no está configurada en el servidor');
    }
    const signer = createSign('SHA512');
    signer.update(request ?? '');
    signer.end();
    return signer.sign(key, 'base64');
  }

  private readCertificate(): string | null {
    if (this.certificate === undefined) {
      this.certificate = decodePem(process.env.QZ_CERTIFICATE_B64);
    }
    return this.certificate;
  }

  private readPrivateKey(): string | null {
    if (this.privateKey === undefined) {
      this.privateKey = decodePem(process.env.QZ_PRIVATE_KEY_B64);
    }
    return this.privateKey;
  }
}

function decodePem(value: string | undefined): string | null {
  const raw = String(value ?? '').trim();
  if (!raw) return null;
  // Acepta el PEM en base64 (recomendado) o el PEM directo.
  const text = raw.includes('-----BEGIN') ? raw : Buffer.from(raw, 'base64').toString('utf8');
  return text.includes('-----BEGIN') ? text.replace(/\\n/g, '\n') : null;
}
