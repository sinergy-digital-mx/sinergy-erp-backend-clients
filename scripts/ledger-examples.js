/**
 * Ejemplos de Contabilidad para demostraciones: inicia una razón social y captura dos meses de pólizas
 * con los mismos servicios del sistema. Todas llevan el prefijo «EJEMPLO ·» y nombres ficticios.
 *
 *   node scripts/ledger-examples.js <fiscal_configuration_id>           carga los ejemplos
 *   node scripts/ledger-examples.js <fiscal_configuration_id> --reset   los borra; vuelve a salir el asistente
 *
 * Usa el compilado (dist). LEDGER_DIST permite apuntar a otra carpeta.
 */
const path = require('path');
const dist = path.resolve(process.env.LEDGER_DIST || path.join(__dirname, '..', 'dist'));
const load = (file) => require(path.join(dist, file));

const PREFIX = 'EJEMPLO · ';
const [fiscalId, flag] = process.argv.slice(2);

// [tipo, fecha, concepto, [[cuenta, cargo, abono, referencia]], 'draft' si se queda en borrador]
const ENTRIES = [
  ['journal', '2026-11-01', 'SALDOS INICIALES', [['101-001', 15000, 0], ['102-001', 320000, 0], ['154-001', 380000, 0], ['301-001', 0, 600000], ['304-001', 0, 115000]]],
  ['journal', '2026-11-05', 'COMPRA DE JITOMATE Y CEBOLLA', [['502-000', 180000, 0, 'F-1021'], ['201-001-0001', 0, 180000, 'F-1021']]],
  ['journal', '2026-11-06', 'COMPRA DE CAJAS Y EMPAQUE', [['502-016', 10000, 0, 'E-330'], ['119-001', 1600, 0, 'E-330'], ['201-001-0002', 0, 11600, 'E-330']]],
  ['journal', '2026-11-08', 'VENTA A CRÉDITO RESTAURANTE EL FARO', [['105-001-0001', 101800, 0, 'V-201'], ['401-000', 0, 96000, 'V-201'], ['401-016', 0, 5000, 'V-201'], ['209-001', 0, 800, 'V-201']]],
  ['journal', '2026-11-12', 'VENTA A CRÉDITO ABARROTES LA PALMA', [['105-001-0002', 198000, 0, 'V-214'], ['401-000', 0, 198000, 'V-214']]],
  ['expense', '2026-11-15', 'COMBUSTIBLE DE REPARTO', [['601-048', 9000, 0], ['118-001', 1440, 0], ['102-001', 0, 10440]]],
  ['income', '2026-11-20', 'COBRO RESTAURANTE EL FARO', [['102-001', 101800, 0, 'V-201'], ['105-001-0001', 0, 101800, 'V-201'], ['209-001', 800, 0, 'V-201'], ['208-001', 0, 800, 'V-201']]],
  ['income', '2026-11-22', 'COBRO PARCIAL ABARROTES LA PALMA', [['102-001', 100000, 0, 'V-214'], ['105-001-0002', 0, 100000, 'V-214']]],
  ['expense', '2026-11-25', 'PAGO A AGRÍCOLA DEL VALLE', [['201-001-0001', 180000, 0, 'F-1021'], ['102-001', 0, 180000, 'F-1021']]],
  ['expense', '2026-11-26', 'PAGO A EMPAQUES DEL NORTE', [['201-001-0002', 11600, 0, 'E-330'], ['102-001', 0, 11600, 'E-330'], ['118-001', 1600, 0, 'E-330'], ['119-001', 0, 1600, 'E-330']]],
  ['expense', '2026-11-28', 'RENTA DE BODEGA', [['601-045', 18000, 0], ['118-001', 2880, 0], ['102-001', 0, 20880]]],
  ['expense', '2026-11-30', 'NÓMINA DE NOVIEMBRE', [['601-001', 42000, 0], ['216-001', 0, 2400], ['102-001', 0, 39600]]],
  ['journal', '2026-11-30', 'DEPRECIACIÓN DE VEHÍCULOS', [['613-001', 7916.67, 0], ['171-001', 0, 7916.67]]],

  ['journal', '2026-12-02', 'COMPRA DE PAPA, CHILE Y AGUACATE', [['502-000', 210000, 0, 'F-1088'], ['201-001-0001', 0, 210000, 'F-1088']]],
  ['journal', '2026-12-04', 'VENTA A CRÉDITO RESTAURANTE EL FARO', [['105-001-0001', 141920, 0, 'V-260'], ['401-000', 0, 128000, 'V-260'], ['401-016', 0, 12000, 'V-260'], ['209-001', 0, 1920, 'V-260']]],
  ['journal', '2026-12-09', 'VENTA A CRÉDITO ABARROTES LA PALMA', [['105-001-0002', 215000, 0, 'V-275'], ['401-000', 0, 215000, 'V-275']]],
  ['income', '2026-12-10', 'VENTAS DE MOSTRADOR EN EFECTIVO', [['101-001', 46000, 0], ['401-000', 0, 46000]]],
  ['journal', '2026-12-11', 'NOTA DE CRÉDITO POR PRODUCTO DAÑADO', [['402-001', 6500, 0, 'NC-12'], ['105-001-0002', 0, 6500, 'NC-12']]],
  ['journal', '2026-12-12', 'COMPRA DE CAJAS Y EMPAQUE', [['502-016', 8000, 0, 'E-351'], ['119-001', 1280, 0, 'E-351'], ['201-001-0002', 0, 9280, 'E-351']]],
  ['income', '2026-12-15', 'COBRO ABARROTES LA PALMA', [['102-001', 218000, 0], ['105-001-0002', 0, 98000, 'V-214'], ['105-001-0002', 0, 120000, 'V-275']]],
  ['income', '2026-12-16', 'COBRO RESTAURANTE EL FARO', [['102-001', 141920, 0, 'V-260'], ['105-001-0001', 0, 141920, 'V-260'], ['209-001', 1920, 0, 'V-260'], ['208-001', 0, 1920, 'V-260']]],
  ['expense', '2026-12-17', 'PAGO PARCIAL A AGRÍCOLA DEL VALLE', [['201-001-0001', 150000, 0, 'F-1088'], ['102-001', 0, 150000, 'F-1088']]],
  ['expense', '2026-12-17', 'PAGO DE ISR RETENIDO DE NOVIEMBRE', [['216-001', 2400, 0], ['102-001', 0, 2400]]],
  ['expense', '2026-12-18', 'PAGO A EMPAQUES DEL NORTE', [['201-001-0002', 9280, 0, 'E-351'], ['102-001', 0, 9280, 'E-351'], ['118-001', 1280, 0, 'E-351'], ['119-001', 0, 1280, 'E-351']]],
  ['expense', '2026-12-18', 'RENTA DE BODEGA', [['601-045', 18000, 0], ['118-001', 2880, 0], ['102-001', 0, 20880]]],
  ['expense', '2026-12-19', 'COMBUSTIBLE DE REPARTO', [['601-048', 11000, 0], ['118-001', 1760, 0], ['102-001', 0, 12760]]],
  ['journal', '2026-12-20', 'DEPÓSITO DE CAJA AL BANCO', [['102-001', 50000, 0], ['101-001', 0, 50000]]],
  ['expense', '2026-12-22', 'NÓMINA DE LA PRIMERA QUINCENA', [['601-001', 28000, 0], ['216-001', 0, 1600], ['102-001', 0, 26400]], 'draft'],
  ['expense', '2026-12-22', 'COMISIONES BANCARIAS', [['701-010', 850, 0], ['118-001', 136, 0], ['102-001', 0, 986]], 'draft'],
];

const PARTIES = [
  ['105-001-0001', 'Restaurante El Faro (ejemplo)', '105-001'],
  ['105-001-0002', 'Abarrotes La Palma (ejemplo)', '105-001'],
  ['201-001-0001', 'Agrícola del Valle (ejemplo)', '201-001'],
  ['201-001-0002', 'Empaques del Norte (ejemplo)', '201-001'],
];

async function seed(source, tenantId) {
  const { LedgerSetupService } = load('api/general-ledger/services/ledger-setup.service.js');
  const { LedgerEntriesService } = load('api/general-ledger/services/ledger-entries.service.js');
  const setup = new LedgerSetupService(source);
  const entries = new LedgerEntriesService(source, setup, null);
  const scope = { fiscal_configuration_id: fiscalId };

  await setup.start(tenantId, null, { ...scope, cost_method: 'purchases', numbering: 'month' });
  const accounts = new Map((await setup.listAccounts(tenantId, fiscalId)).map((account) => [account.code, account]));
  for (const [code, name, parentCode] of PARTIES) {
    const { id, type, nature, sat_code } = accounts.get(parentCode);
    const input = { ...scope, code, name, parent_id: id, type, nature, sat_code, is_postable: true, is_active: true };
    accounts.set(code, await setup.saveAccount(tenantId, input));
  }

  const ids = [];
  for (const [type, date, concept, lines, status] of ENTRIES) {
    const saved = await entries.save(tenantId, null, {
      ...scope,
      type,
      date,
      concept: PREFIX + concept,
      lines: lines.map(([code, debit, credit, reference]) => {
        if (!accounts.has(code)) throw new Error(`Falta la cuenta ${code}`);
        return { account_id: accounts.get(code).id, debit, credit, reference: reference ?? null };
      }),
    });
    if (saved.total_debit !== saved.total_credit) throw new Error(`No cuadra: ${concept}`);
    if (status !== 'draft') ids.push(saved.id);
  }
  const { posted } = await entries.post(tenantId, null, { ...scope, ids });
  console.log(`Listo: ${ENTRIES.length} pólizas, ${posted} contabilizadas y ${ENTRIES.length - posted} en borrador.`);
}

async function reset(source) {
  const [real] = await source.query(
    'SELECT COUNT(*) AS total FROM gl_entries WHERE fiscal_configuration_id = ? AND concept NOT LIKE ?',
    [fiscalId, `${PREFIX}%`],
  );
  if (Number(real.total)) throw new Error(`Hay ${real.total} pólizas que no son ejemplos: no se borró nada`);
  await source.transaction(async (manager) => {
    // Los movimientos y documentos se borran en cascada con la póliza.
    for (const table of ['gl_entries', 'gl_periods', 'gl_settings', 'gl_accounts']) {
      await manager.query(`DELETE FROM ${table} WHERE fiscal_configuration_id = ?`, [fiscalId]);
    }
  });
  console.log('Ejemplos borrados. Al abrir Contabilidad vuelve a salir el asistente.');
}

async function main() {
  if (!/^[0-9a-f-]{36}$/.test(fiscalId ?? '')) throw new Error('Falta el id de la razón social');
  const exported = load('database/data-source.js');
  const source = Object.values(exported).find((value) => typeof value?.initialize === 'function');
  await source.initialize();
  try {
    const [fiscal] = await source.query('SELECT tenant_id, razon_social FROM fiscal_configurations WHERE id = ?', [fiscalId]);
    if (!fiscal) throw new Error('No existe esa razón social');
    console.log(fiscal.razon_social);
    if (flag === '--reset') await reset(source);
    else await seed(source, fiscal.tenant_id);
  } finally {
    await source.destroy();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
