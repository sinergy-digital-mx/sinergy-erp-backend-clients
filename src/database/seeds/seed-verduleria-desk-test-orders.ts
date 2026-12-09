import 'dotenv/config';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../../app.module';
import { SalesOrderService } from '../../api/sales-orders/services/sales-order.service';

/**
 * Órdenes de prueba de Mesa de Control para Verdulería (15 por día).
 * Usa SalesOrderService.create: misma reserva PEPS, tarea por almacén y estatus que una orden real.
 * Uso: npx ts-node -r tsconfig-paths/register src/database/seeds/seed-verduleria-desk-test-orders.ts 2026-12-08 2026-12-09
 */

const TENANT_ID = 'a9c67ebf-715f-4cec-9af5-ba233e9f8e05';
const BRANCH_ID = 'f58eba7b-2559-4543-aac7-844f425be938';
const FISCAL_ID = '008ca9b9-cd03-44f8-97fc-2830b8f5ec04';
const ADMIN_ID = '2c933091-b1d7-4584-a2e7-b51a86a97b6a';
const TAG = '[PRUEBA-MDC]';
const PER_DAY = 15;

const COLD = [
  { id: 'ea23a82d-bdfc-475a-bbb3-8a1f268583e5', uom: 'cecef3f7-e805-427a-9d10-6369841a7234', price: 18 },
  { id: '67a06d77-bfbb-4843-a14d-57e7d0a42808', uom: '5c8f9968-4f90-4f7f-a3ef-9f34231e653b', price: 22 },
  { id: 'e6cd887c-b1cd-46aa-950e-1bb06b5517d3', uom: '002aff84-9056-4943-b90a-12293f10536c', price: 45 },
  { id: 'a9b1318d-0b2e-435c-806d-0e55759b3f2f', uom: '1756bbf0-8602-4489-8c4d-b3fefa31266e', price: 38 },
  { id: '3bf0add0-a479-4e00-8bb3-ec3d0b91deb7', uom: 'c72a01dc-c459-47b6-a861-1d7ca5a288d5', price: 32 },
];
const DRY = [
  { id: 'b8382585-868d-412f-b233-5bea12ce4d0e', uom: '1ee512e6-d274-4617-831e-7dfb2b00b1a8', price: 16 },
  { id: '1e73870f-2da2-4956-95fc-83f15dfbfd8b', uom: 'a41f8982-6077-484e-944b-0012bd7a8a23', price: 14 },
  { id: 'e326107a-9bd3-4cb3-a961-899bd9aa7fc4', uom: '4373c8c4-c7a7-4ea6-8aad-094466fd2770', price: 12 },
  { id: '0ffae9e4-257d-438f-b77c-a0efcb6cd63e', uom: 'cb201c35-e054-4254-877a-514026b170c6', price: 20 },
  { id: '7c90f61a-074e-436c-9fb8-125c8335fb72', uom: '82c704e4-587c-4e60-ae56-4871a73856d7', price: 28 },
];
const CUSTOMERS = [15047, 15049, 15057, 15058, 15059, 15061, 15063, 15046, 15048, 15050, 15051, 15052, 15053, 15055, 15056];

/** Rotación fija para que cada orden tenga frío y seco sin depender de azar. */
function linesFor(index: number) {
  const pick = <T>(list: T[], offset: number, count: number) =>
    Array.from({ length: count }, (_, i) => list[(index + offset + i) % list.length]);
  const cold = pick(COLD, 0, 1 + (index % 3));
  const dry = pick(DRY, 2, 1 + ((index + 1) % 3));
  return [...cold, ...dry].map((product, i) => ({
    product_id: product.id,
    product_uom_id: product.uom,
    quantity: 2 + ((index * 3 + i * 5) % 9),
    unit_price: product.price,
  }));
}

async function main() {
  const days = process.argv.slice(2).filter((arg) => /^\d{4}-\d{2}-\d{2}$/.test(arg));
  if (!days.length) throw new Error('Indica los días: AAAA-MM-DD AAAA-MM-DD');

  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
  const service = app.get(SalesOrderService);
  let created = 0;
  try {
    for (const day of days) {
      for (let i = 0; i < PER_DAY; i++) {
        const order = await service.create(
          {
            fiscal_configuration_id: FISCAL_ID,
            billing_branch_id: BRANCH_ID,
            customer_id: CUSTOMERS[i % CUSTOMERS.length],
            // Mediodía: con solo AAAA-MM-DD el servicio la guarda un día antes por zona horaria.
            expected_delivery_date: `${day}T12:00:00`,
            sales_order_type: 'MANUAL',
            currency: 'MXN',
            requires_selection_assembly: true,
            for_shipping: true,
            notes: `${TAG} Prueba de Mesa de Control ${day} #${i + 1}`,
            line_items: linesFor(i + (day.endsWith('9') ? 7 : 0)),
          } as any,
          TENANT_ID,
          ADMIN_ID,
        );
        created++;
        console.log(`${day} · ${(order as any).folio ?? (order as any).id} · ${(order as any).general_status}`);
      }
    }
  } finally {
    await app.close();
  }
  console.log(`Listo: ${created} órdenes.`);
}

main().catch((error) => {
  console.error(error?.message ?? error);
  process.exit(1);
});
