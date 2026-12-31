import { InventoryTransferStatus } from '../../../entities/inventory/inventory-transfer-status.enum';
import {
  quantitiesMatch,
  receptionQuantityError,
  receptionShortage,
  receptionStatus,
  roundTransferQty,
  transferNeedsShipping,
} from './inventory-transfer-reception.util';

describe('inventory transfer reception', () => {
  it('redondea a 3 decimales', () => {
    expect(roundTransferQty(1.23456)).toBe(1.235);
  });

  it('trata como iguales cantidades que solo difieren por redondeo', () => {
    expect(quantitiesMatch(10, 10.0004)).toBe(true);
    expect(quantitiesMatch(10, 9.5)).toBe(false);
  });

  it('marca diferencia cuando alguna línea no cuadra', () => {
    expect(
      receptionStatus([
        { shipped: 4, received: 4 },
        { shipped: 2, received: 1 },
      ]),
    ).toBe(InventoryTransferStatus.RECEIVED_WITH_DIFFERENCE);
    expect(receptionStatus([{ shipped: 4, received: 4 }])).toBe(InventoryTransferStatus.RECEIVED);
  });

  it('calcula lo que regresa al origen', () => {
    expect(receptionShortage(20, 15)).toBe(5);
    expect(receptionShortage(300, 0)).toBe(300);
    expect(receptionShortage(0.3, 0.1)).toBe(0.2);
    expect(receptionShortage(10, 9.9996)).toBe(0);
    expect(receptionShortage(10, 10)).toBe(0);
  });

  it('la misma sucursal no pide envío', () => {
    expect(transferNeedsShipping('branch-a', 'branch-a')).toBe(false);
    expect(transferNeedsShipping('branch-a', 'branch-b')).toBe(true);
    expect(transferNeedsShipping(null, 'branch-a')).toBe(true);
    expect(transferNeedsShipping('branch-a', undefined)).toBe(true);
  });

  it('rechaza recibir más de lo enviado', () => {
    expect(receptionQuantityError(5, 6)).toMatch(/más de lo enviado/);
    expect(receptionQuantityError(5, 5)).toBeNull();
    expect(receptionQuantityError(5, 0)).toBeNull();
  });
});
