import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';
import { QuotationController } from '../../../quotations/controllers/quotation.controller';
import { JwtPermissionGuard } from '../../../rbac/guards/jwt-permission.guard';
import { SalesOrderController } from '../sales-order.controller';

const guard = new JwtPermissionGuard(new Reflector());

function allowed(controller: any, method: string, permissions: string[], hasAdminRole = false): boolean {
  const handler = controller.prototype[method];
  if (!handler) throw new Error(`No existe ${method}`);
  const context = {
    getHandler: () => handler,
    getClass: () => controller,
    switchToHttp: () => ({ getRequest: () => ({ user: { permissions, hasAdminRole } }) }),
  } as unknown as ExecutionContext;
  try {
    return guard.canActivate(context);
  } catch (error) {
    if (error instanceof ForbiddenException) return false;
    throw error;
  }
}
const can = (role: string[], method: string) => allowed(SalesOrderController, method, role);

const ROLES = {
  none: [] as string[],
  driver: ['DriverPortal:Read', 'DriverPortal:Update'],
  checker: ['WarehouseControl:Read', 'WarehouseControl:Update'],
  collections: [
    'Accounting:Read', 'Accounting:ManageReceivables', 'Payment:Leer', 'Payment:Crear', 'Payment:Actualizar',
    'electronic_invoices:Read', 'electronic_invoices:Stamp', 'electronic_invoices:SyncSat', 'sales_orders:read',
  ],
  accounting: ['Accounting:Read', 'Payment:Leer', 'electronic_invoices:Read', 'sales_orders:read'],
  seller: ['sales_orders:read', 'sales_orders:write', 'Quotation:Read', 'Quotation:Convert'],
  cashier: ['PosShift:Create', 'PosShift:Read', 'PosShift:Update', 'POS:ReturnToSales'],
  manager: ['sales_orders:write', 'sales_orders:delete', 'electronic_invoices:Stamp', 'electronic_invoices:Cancel'],
};

describe('Permisos de órdenes, pagos y facturas', () => {
  it('los dos controladores usan el guard', () => {
    for (const controller of [SalesOrderController, QuotationController]) {
      expect(Reflect.getMetadata(GUARDS_METADATA, controller)).toContain(JwtPermissionGuard);
    }
  });

  it.each(['none', 'driver'] as const)('%s no consulta ni modifica nada', (role) => {
    for (const method of ['findAll', 'findOne', 'create', 'createPayment', 'deletePayment', 'stampInvoice', 'cancelInvoice', 'cancel']) {
      expect([method, can(ROLES[role], method)]).toEqual([method, false]);
    }
    expect(allowed(QuotationController, 'convert', ROLES[role])).toBe(false);
  });

  it('verificador consulta y surte, sin tocar ventas ni dinero', () => {
    expect(can(ROLES.checker, 'findOne')).toBe(true);
    expect(can(ROLES.checker, 'setControlDesk')).toBe(true);
    for (const method of ['create', 'addLineItem', 'createPayment', 'applyDeliveryDrops', 'cancel']) {
      expect([method, can(ROLES.checker, method)]).toEqual([method, false]);
    }
  });

  it('cobranza registra pagos y timbra, sin borrar pagos ni cancelar facturas', () => {
    for (const method of ['findAll', 'createPayment', 'stampInvoice', 'stampPaymentComplement', 'syncInvoiceSat']) {
      expect([method, can(ROLES.collections, method)]).toEqual([method, true]);
    }
    for (const method of ['deletePayment', 'deletePaymentDocument', 'cancelInvoice', 'create', 'cancel']) {
      expect([method, can(ROLES.collections, method)]).toEqual([method, false]);
    }
  });

  it('contabilidad solo consulta', () => {
    expect(can(ROLES.accounting, 'findOne')).toBe(true);
    for (const method of ['create', 'createPayment', 'deletePayment', 'stampInvoice', 'cancelInvoice', 'updateNotes', 'cancel']) {
      expect([method, can(ROLES.accounting, method)]).toEqual([method, false]);
    }
  });

  it('ventas crea, edita, cobra y factura anticipos como hasta ahora', () => {
    for (const method of ['create', 'clone', 'applyChanges', 'createPayment', 'stampAdvance', 'cancel']) {
      expect([method, can(ROLES.seller, method)]).toEqual([method, true]);
    }
    for (const method of ['deletePayment', 'stampInvoice', 'cancelInvoice']) {
      expect([method, can(ROLES.seller, method)]).toEqual([method, false]);
    }
    expect(allowed(QuotationController, 'convert', ROLES.seller)).toBe(true);
  });

  it('caja consulta, cobra y marca envío', () => {
    for (const method of ['findOne', 'getTicketRecibo', 'createPayment', 'updateForShipping', 'sendToCollection']) {
      expect([method, can(ROLES.cashier, method)]).toEqual([method, true]);
    }
    expect(can(ROLES.cashier, 'cancelInvoice')).toBe(false);
  });

  it('gerente borra pagos y cancela facturas', () => {
    expect(can(ROLES.manager, 'deletePayment')).toBe(true);
    expect(can(ROLES.manager, 'cancelInvoice')).toBe(true);
  });

  it('administrador puede con cualquier permiso de la entidad', () => {
    expect(allowed(SalesOrderController, 'deletePayment', ['sales_orders:ViewStats'], true)).toBe(true);
  });

  it('las reglas de captura se leen con cualquier sesión (POS y clientes)', () => {
    expect(can(ROLES.none, 'getCreationSettings')).toBe(true);
  });
});
