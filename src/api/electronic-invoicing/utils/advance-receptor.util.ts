import { inferReceptorRegimen } from './cfdi-regimen-person.util';

export const PUBLIC_RFC = 'XAXX010101000';
export const PUBLIC_NAME = 'PUBLICO EN GENERAL';
export const PUBLIC_REGIMEN = '616';
export const PUBLIC_USO_CFDI = 'S01';

const RFC_PATTERN = /^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/;

export interface AdvanceReceptorCustomer {
    name?: string | null;
    lastname?: string | null;
    company_name?: string | null;
    fiscal_rfc?: string | null;
    fiscal_razon_social?: string | null;
    fiscal_postal_code?: string | null;
    fiscal_person_type?: string | null;
    fiscal_regimen?: string | null;
}

export interface AdvanceReceptor {
    rfc: string;
    nombre: string;
    regimen: string;
    postalCode: string;
    generic: boolean;
}

export function isGenericRfc(rfc: string | null | undefined): boolean {
    const clean = String(rfc ?? '').replace(/[\s-]/g, '').toUpperCase();
    return clean === PUBLIC_RFC || clean === 'XEXX010101000';
}

function fiveDigits(value: string | null | undefined): string | null {
    const digits = String(value ?? '').replace(/\D/g, '');
    return digits.length === 5 ? digits : null;
}

function personName(customer: AdvanceReceptorCustomer | null | undefined, walkIn: boolean): string {
    if (!customer || walkIn) return '';
    return (
        customer.company_name?.trim() ||
        [customer.name, customer.lastname].filter(Boolean).join(' ').trim() ||
        ''
    );
}

/**
 * Receptor del anticipo. Si el cliente no tiene RFC válido o código postal fiscal,
 * se timbra a público en general (XAXX010101000, régimen 616) con el nombre de la persona.
 */
export function resolveAdvanceReceptor(
    customer: AdvanceReceptorCustomer | null | undefined,
    lugarExpedicion: string,
    options: { walkIn?: boolean; walkInName?: string | null; forcePublic?: boolean } = {},
): AdvanceReceptor {
    const rfc = String(customer?.fiscal_rfc ?? '').replace(/[\s-]/g, '').toUpperCase();
    const postal = fiveDigits(customer?.fiscal_postal_code);
    const generic =
        !!options.forcePublic || !!options.walkIn || !RFC_PATTERN.test(rfc) || isGenericRfc(rfc) || !postal;
    if (generic) {
        // «Facturar como público en general» (caja): RFC genérico con el nombre del cliente.
        const forcedName = options.forcePublic && !options.walkIn
            ? customer?.fiscal_razon_social?.trim() || personName(customer, false)
            : '';
        const nombre = (options.walkInName?.trim() || forcedName || personName(customer, !!options.walkIn) || PUBLIC_NAME)
            .toUpperCase()
            .slice(0, 254);
        return { rfc: PUBLIC_RFC, nombre, regimen: PUBLIC_REGIMEN, postalCode: lugarExpedicion, generic: true };
    }
    return {
        rfc,
        nombre: customer?.fiscal_razon_social?.trim() || personName(customer, false) || PUBLIC_NAME,
        regimen: inferReceptorRegimen(rfc, customer?.fiscal_person_type, customer?.fiscal_regimen),
        postalCode: postal!,
        generic: false,
    };
}
