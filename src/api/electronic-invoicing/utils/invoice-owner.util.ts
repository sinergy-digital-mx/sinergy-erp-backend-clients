import { normalizeCfdiXml, parseStampedCfdiXml } from './cfdi-xml.parser';

/** RFC con el que se factura a público en general o a un extranjero: no identifica a nadie. */
export const GENERIC_RFCS = ['XAXX010101000', 'XEXX010101000'];

export interface CfdiParties {
  uuid: string | null;
  type: string;
  folio: string;
  issuer_rfc: string;
  issuer_name: string;
  receiver_rfc: string;
  receiver_name: string;
  total: number;
}

export interface Party {
  rfc: string;
  name: string;
}

export const cleanRfc = (value: unknown): string =>
  String(value ?? '')
    .replace(/&amp;/g, '&')
    .replace(/[\s-]/g, '')
    .toUpperCase();

/** Quién factura a quién. null si el archivo no es una factura timbrada. */
export function readParties(raw: string): CfdiParties | null {
  try {
    const cfdi = parseStampedCfdiXml(normalizeCfdiXml(raw.replace(/^\uFEFF/, '')));
    return {
      uuid: cfdi.timbre.uuid.toUpperCase(),
      type: (cfdi.tipoComprobante || 'I').slice(0, 1).toUpperCase(),
      folio: `${cfdi.serie}${cfdi.folio}` || cfdi.timbre.uuid.slice(0, 8).toUpperCase(),
      issuer_rfc: cleanRfc(cfdi.emisor.rfc),
      issuer_name: (cfdi.emisor.nombre || '').replace(/&amp;/g, '&').trim(),
      receiver_rfc: cleanRfc(cfdi.receptor.rfc),
      receiver_name: (cfdi.receptor.nombre || '').replace(/&amp;/g, '&').trim(),
      total: Number(cfdi.total) || 0,
    };
  } catch {
    return null;
  }
}

/** RFC que aparecen en el texto de un PDF. */
export function rfcsIn(text: string): string[] {
  const found = text.toUpperCase().match(/(?<![A-ZÑ&0-9])[A-ZÑ&]{3,4}\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])[A-Z\d]{3}(?![A-Z0-9])/g);
  return [...new Set(found ?? [])];
}
