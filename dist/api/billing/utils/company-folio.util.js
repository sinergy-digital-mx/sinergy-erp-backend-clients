"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.companyFolioCode = companyFolioCode;
exports.foliosPerCompany = foliosPerCompany;
exports.folioCompanies = folioCompanies;
exports.companyFolioScope = companyFolioScope;
exports.warehouseFolioScope = warehouseFolioScope;
exports.folioPrefix = folioPrefix;
exports.nextFolio = nextFolio;
const MAX_CODE = 8;
const clean = (value) => (value ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
function companyFolioCode(company, all) {
    const base = (item) => clean(item.prefix).slice(0, MAX_CODE) || /^[A-ZÑ&]+/.exec((item.rfc ?? '').toUpperCase())?.[0].replace(/[^A-Z]/g, '') || clean(item.id).slice(0, 4);
    const code = base(company);
    if (!all.some((other) => other.id !== company.id && base(other) === code))
        return code;
    return code.slice(0, MAX_CODE - 3) + (clean(company.rfc).slice(-3) || clean(company.id).slice(0, 3));
}
async function foliosPerCompany(db, tenantId) {
    const rows = await db.query(`SELECT per_company FROM folio_settings WHERE tenant_id = ? LIMIT 1`, [tenantId]);
    return Number(rows?.[0]?.per_company) === 1;
}
async function folioCompanies(db, tenantId) {
    const all = await db.query(`SELECT id, razon_social, prefix, rfc FROM fiscal_configurations WHERE tenant_id = ? ORDER BY created_at, id`, [tenantId]);
    return all.map((company) => ({ ...company, code: companyFolioCode(company, all) }));
}
async function companyFolioScope(db, tenantId, companyId) {
    if (!companyId || !(await foliosPerCompany(db, tenantId)))
        return null;
    const company = (await folioCompanies(db, tenantId)).find((item) => item.id === companyId);
    return company ? { companyId, code: company.code } : null;
}
async function warehouseFolioScope(db, tenantId, warehouseId) {
    if (!warehouseId || !(await foliosPerCompany(db, tenantId)))
        return null;
    const rows = await db.query(`SELECT COALESCE(w.fiscal_configuration_id, b.fiscal_configuration_id) AS company_id
       FROM warehouses w LEFT JOIN billing_branches b ON b.id = w.billing_branch_id
      WHERE w.id = ? AND w.tenant_id = ? LIMIT 1`, [warehouseId, tenantId]);
    return companyFolioScope(db, tenantId, rows?.[0]?.company_id);
}
function folioPrefix(base, scope) {
    return scope ? `${base}-${scope.code}` : base;
}
async function nextFolio(db, table, tenantId, base, scope, digits = 6) {
    const prefix = folioPrefix(base, scope);
    const rows = await db.query(`SELECT MAX(CAST(SUBSTRING_INDEX(folio, '-', -1) AS UNSIGNED)) AS last FROM ${table} WHERE tenant_id = ? AND folio LIKE ?`, [tenantId, `${prefix}-%`]);
    return `${prefix}-${String(Number(rows?.[0]?.last ?? 0) + 1).padStart(digits, '0')}`;
}
//# sourceMappingURL=company-folio.util.js.map