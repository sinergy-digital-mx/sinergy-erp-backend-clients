/** Organización Madereria Zona Norte. Este módulo solo opera para ella. */
export const MADERERIA_ORGANIZATION_ID =
  'afff1757-dbcf-4715-a756-6b22bb2c59d5';

export const IMPORT_VENDOR_NAME = 'PROVEEDOR IMPORTACION';

/** Palabra que se escribe para confirmar el borrado de los datos de prueba. */
export const RESET_CONFIRMATION = 'ELIMINAR';

export const MODULE_CODE = 'madereria_inventory_import';
export const ENTITY_CODE = 'madereria_inventory_import';
export const MODULE_NAME = 'Madereria Importacion Inventario';

/** Tasa de la franja fronteriza: la misma del resto del catálogo. */
export const DEFAULT_IVA_PERCENTAGE = 8;
export const DEFAULT_IEPS_PERCENTAGE = 0;
export const DEFAULT_UOM_NAME = 'Pieza';

/** Qué hacer con la existencia que ya tiene el almacén: sumarle el archivo o dejarla en cero. */
export const STOCK_MODES = ['add', 'replace'] as const;
export type StockMode = (typeof STOCK_MODES)[number];
