/** Consecutivos por razón social (regla de la organización, apagada por defecto). */

export interface FolioDb {
  query(sql: string, params?: unknown[]): Promise<any>;
}

export interface CompanyFolioScope {
  companyId: string;
  /** Clave de la razón social dentro del folio: OSV-VTI-000001. */
  code: string;
}

export interface FolioCompany {
  id: string;
  razon_social: string;
  prefix: string | null;
  rfc: string | null;
}

/** Los folios caben en varchar(20): base de 3 + clave + consecutivo de 6. */
const MAX_CODE = 8;
const clean = (value: string | null | undefined) => (value ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');

/** Su prefijo; sin prefijo, las letras del RFC. Si otra razón social usa la misma clave, se agrega la homoclave. */
export function companyFolioCode(company: FolioCompany, all: FolioCompany[]): string {
  const base = (item: FolioCompany) =>
    clean(item.prefix).slice(0, MAX_CODE) || /^[A-ZÑ&]+/.exec((item.rfc ?? '').toUpperCase())?.[0].replace(/[^A-Z]/g, '') || clean(item.id).slice(0, 4);
  const code = base(company);
  if (!all.some((other) => other.id !== company.id && base(other) === code)) return code;
  return code.slice(0, MAX_CODE - 3) + (clean(company.rfc).slice(-3) || clean(company.id).slice(0, 3));
}

export async function foliosPerCompany(db: FolioDb, tenantId: string): Promise<boolean> {
  const rows = await db.query(`SELECT per_company FROM folio_settings WHERE tenant_id = ? LIMIT 1`, [tenantId]);
  return Number(rows?.[0]?.per_company) === 1;
}

export async function folioCompanies(db: FolioDb, tenantId: string): Promise<Array<FolioCompany & { code: string }>> {
  const all: FolioCompany[] = await db.query(
    `SELECT id, razon_social, prefix, rfc FROM fiscal_configurations WHERE tenant_id = ? ORDER BY created_at, id`,
    [tenantId],
  );
  return all.map((company) => ({ ...company, code: companyFolioCode(company, all) }));
}

/** null = consecutivo de toda la organización. */
export async function companyFolioScope(
  db: FolioDb,
  tenantId: string,
  companyId: string | null | undefined,
): Promise<CompanyFolioScope | null> {
  if (!companyId || !(await foliosPerCompany(db, tenantId))) return null;
  const company = (await folioCompanies(db, tenantId)).find((item) => item.id === companyId);
  return company ? { companyId, code: company.code } : null;
}

/** Inventario: la razón social del almacén o la de su sucursal. */
export async function warehouseFolioScope(
  db: FolioDb,
  tenantId: string,
  warehouseId: string | null | undefined,
): Promise<CompanyFolioScope | null> {
  if (!warehouseId || !(await foliosPerCompany(db, tenantId))) return null;
  const rows = await db.query(
    `SELECT COALESCE(w.fiscal_configuration_id, b.fiscal_configuration_id) AS company_id
       FROM warehouses w LEFT JOIN billing_branches b ON b.id = w.billing_branch_id
      WHERE w.id = ? AND w.tenant_id = ? LIMIT 1`,
    [warehouseId, tenantId],
  );
  return companyFolioScope(db, tenantId, rows?.[0]?.company_id);
}

export type FolioTable =
  | 'inv_s_sales_orders'
  | 'inv_s_quotations'
  | 'inv_s_purchase_order_batch'
  | 'inv_s_inventory_transfers'
  | 'inv_s_inventory_audits'
  | 'inv_s_inventory_adjustments'
  | 'acc_receivable_payments';

export function folioPrefix(base: string, scope: CompanyFolioScope | null): string {
  return scope ? `${base}-${scope.code}` : base;
}

/** Siguiente folio de la serie: OSV-000001, o OSV-VTI-000001 con folios por razón social. */
export async function nextFolio(
  db: FolioDb,
  table: FolioTable,
  tenantId: string,
  base: string,
  scope: CompanyFolioScope | null,
  digits = 6,
): Promise<string> {
  const prefix = folioPrefix(base, scope);
  const rows = await db.query(
    `SELECT MAX(CAST(SUBSTRING_INDEX(folio, '-', -1) AS UNSIGNED)) AS last FROM ${table} WHERE tenant_id = ? AND folio LIKE ?`,
    [tenantId, `${prefix}-%`],
  );
  return `${prefix}-${String(Number(rows?.[0]?.last ?? 0) + 1).padStart(digits, '0')}`;
}
