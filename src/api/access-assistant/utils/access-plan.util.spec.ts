import type { AccessPlan, AccessSnapshot } from '../access-assistant.types';
import { planCard } from './access-card.util';
import { checkPlan, planSignature } from './access-plan.util';
import { reviewRoles } from './access-review.util';
import { pickOne, searchBest } from './access-search.util';

const permission = (
  id: string,
  module_code: string,
  action: string,
  label: string,
) => ({
  id,
  key: `${module_code}:${action}`,
  module: module_code === 'inventory' ? 'Inventario' : 'Usuarios',
  module_code,
  label,
  is_menu: action === 'ViewMenu',
});

const build = (): AccessSnapshot => ({
  roles: new Map([
    [
      'dir',
      {
        id: 'dir',
        name: 'Direccion',
        description: '',
        is_admin: true,
        locked: true,
        permission_ids: ['menu', 'margin', 'write'],
        guests: 0,
      },
    ],
    [
      'sys',
      {
        id: 'sys',
        name: 'Operador',
        description: '',
        is_admin: false,
        locked: true,
        permission_ids: [],
        guests: 0,
      },
    ],
    [
      'buy',
      {
        id: 'buy',
        name: 'Compras',
        description: 'Compra',
        is_admin: false,
        locked: false,
        permission_ids: ['menu', 'stock'],
        guests: 0,
      },
    ],
    [
      'hr',
      {
        id: 'hr',
        name: 'Recursos',
        description: '',
        is_admin: false,
        locked: false,
        permission_ids: ['menu', 'stock', 'write', 'off'],
        guests: 0,
      },
    ],
    [
      'old',
      {
        id: 'old',
        name: 'Viejo',
        description: '',
        is_admin: false,
        locked: false,
        permission_ids: [],
        guests: 0,
      },
    ],
  ]),
  users: new Map([
    [
      'me',
      {
        id: 'me',
        name: 'Yo',
        email: 'yo@x',
        active: true,
        role_ids: ['dir', 'buy'],
      },
    ],
    [
      'boss',
      {
        id: 'boss',
        name: 'Otro Director',
        email: 'b@x',
        active: true,
        role_ids: ['dir'],
      },
    ],
    [
      'ana',
      {
        id: 'ana',
        name: 'Ana López',
        email: 'ana@x',
        active: true,
        role_ids: ['buy'],
      },
    ],
    [
      'leo',
      {
        id: 'leo',
        name: 'Leo',
        email: 'leo@x',
        active: true,
        role_ids: ['hr'],
      },
    ],
  ]),
  permissions: new Map(
    [
      permission('menu', 'inventory', 'ViewMenu', 'Mostrar inventario'),
      permission('stock', 'inventory', 'Read', 'Ver existencias'),
      permission(
        'margin',
        'inventory',
        'ViewMargin',
        'Ver precio, costo y margen en inventario',
      ),
      permission('write', 'users', 'write', 'Crear y actualizar usuarios'),
    ].map((item) => [item.id, item]),
  ),
  controlIds: new Set(['write', 'off']),
});

const create = (
  changes: Partial<Extract<AccessPlan, { kind: 'create_role' }>> = {},
): AccessPlan => ({
  kind: 'create_role',
  name: 'Ver márgenes',
  description: '',
  permission_ids: ['margin'],
  assign: [{ user_id: 'ana', remove_role_ids: [] }],
  ...changes,
});
const userRoles = (
  user_ids: string[],
  add: string[],
  remove: string[] = [],
): AccessPlan => ({ kind: 'user_roles', user_ids, add, remove });
const edit = (
  role_id: string,
  add: string[] = [],
  remove: string[] = [],
): AccessPlan => ({ kind: 'update_role', role_id, add, remove });

describe('Reglas del asistente de accesos', () => {
  const check = (plan: AccessPlan) => () => checkPlan(build(), 'me', plan);

  it.each([
    ['rol extra para una persona', create()],
    ['agregar y quitar permisos a un rol', edit('buy', ['margin'], ['stock'])],
    ['pasar a alguien de rol', userRoles(['ana'], ['old'], ['buy'])],
    [
      'eliminar un rol sin personas',
      { kind: 'delete_role', role_id: 'old' } as AccessPlan,
    ],
    [
      'copiar un rol con permisos de usuarios que ya tenía',
      create({ copied_from: 'hr', permission_ids: ['write', 'menu'] }),
    ],
  ])('permite %s', (_, plan) => expect(check(plan)).not.toThrow());

  it.each([
    ['cambiar mi propio acceso', userRoles(['me'], ['hr']), /propio acceso/],
    [
      'quitarme un rol al crear otro',
      create({ assign: [{ user_id: 'me', remove_role_ids: ['buy'] }] }),
      /propio acceso/,
    ],
    ['cambiar a otro director', userRoles(['boss'], ['buy']), /administrador/],
    ['hacer director a alguien', userRoles(['ana'], ['dir']), /administrador/],
    [
      'editar el rol de dirección',
      edit('dir', [], ['margin']),
      /administrador/,
    ],
    ['editar un rol de sistema', edit('sys', ['margin']), /administrador/],
    [
      'copiar el rol de dirección',
      create({ copied_from: 'dir' }),
      /no se puede copiar/,
    ],
    [
      'dar permiso de manejar usuarios',
      edit('buy', ['write']),
      /acceso de otras personas/,
    ],
    [
      'dar permiso de usuarios en un rol nuevo',
      create({ permission_ids: ['write'] }),
      /acceso de otras personas/,
    ],
    [
      'usar un permiso de una sección apagada',
      edit('buy', ['off']),
      /no está activa/,
    ],
    [
      'usar una persona de otra empresa',
      userRoles(['ajena'], ['buy']),
      /no existe en tu empresa/,
    ],
    [
      'usar un rol de otra empresa',
      userRoles(['ana'], ['ajeno']),
      /no existe en tu empresa/,
    ],
    [
      'editar un rol de otra empresa',
      edit('ajeno', ['margin']),
      /no existe en tu empresa/,
    ],
    [
      'eliminar un rol en uso',
      { kind: 'delete_role', role_id: 'buy' } as AccessPlan,
      /Primero hay que pasarlas/,
    ],
    [
      'repetir el nombre con otros acentos',
      create({ name: 'cómpras' }),
      /Ya existe/,
    ],
    ['crear un rol llamado Admin', create({ name: 'Ádmin' }), /reservado/],
    [
      'renombrar un rol a Super Admin',
      { ...edit('buy'), name: 'Super Admin' } as AccessPlan,
      /reservado/,
    ],
    [
      'mandar personas repetidas',
      userRoles(['ana', 'ana'], ['old']),
      /repetidos/,
    ],
    [
      'un cambio desconocido',
      { kind: 'otro' } as unknown as AccessPlan,
      /disponible/,
    ],
  ])('no permite %s', (_, plan, message) =>
    expect(check(plan)).toThrow(message),
  );

  it('la huella cambia si alguien mueve el rol o la persona', () => {
    const plan = userRoles(['ana'], ['old'], ['buy']);
    const before = planSignature(build(), plan);
    expect(planSignature(build(), plan)).toBe(before);
    const moved = build();
    moved.roles.get('buy')!.permission_ids.push('margin');
    expect(planSignature(moved, plan)).not.toBe(before);
    const person = build();
    person.users.get('ana')!.role_ids.push('hr');
    expect(planSignature(person, plan)).not.toBe(before);
  });

  it('la tarjeta dice a quién afecta, qué gana y qué pierde', () => {
    expect(planCard(build(), edit('buy', ['margin'], ['stock']))).toMatchObject(
      {
        subtitle: 'Afecta a 2 personas: Yo, Ana López',
        danger: true,
        table: {
          rows: [
            ['Agregar', 'Inventario', expect.stringContaining('margen')],
            ['Quitar', 'Inventario', 'Ver existencias'],
          ],
        },
      },
    );
    const card = planCard(build(), userRoles(['ana'], [], ['buy']));
    expect(card.table?.rows.map((row) => row[0])).toEqual(['Pierde', 'Pierde']);
    expect(card.notes?.join()).toContain('sin rol');
    expect(
      planCard(build(), userRoles(['ana'], ['hr'])).notes?.join(),
    ).toContain('Ojo');
    expect(
      planCard(
        build(),
        create({ assign: [{ user_id: 'ana', remove_role_ids: ['buy'] }] }),
      ).notes,
    ).toEqual([
      'Ana López queda con: Ver márgenes.',
      'Ana López deja de tener: Mostrar inventario, Ver existencias.',
    ]);
  });

  it('busca «márgenes de inventario» y no adivina entre dos personas', () => {
    const all = [...build().permissions.values()];
    expect(
      searchBest(
        all,
        (item) => `${item.module} ${item.label}`,
        'los márgenes de inventario',
      ).map((item) => item.id),
    ).toEqual(['margin']);
    const people = ['Ana López', 'Ana Ruiz'];
    const pick = (name: string) =>
      pickOne(
        people,
        (item) => [item],
        (item) => item,
        name,
        'a la persona',
      );
    expect(pick('ana lopez')).toBe('Ana López');
    expect(() => pick('Ana')).toThrow(/Hay varios/);
    expect(() => pick('Luis')).toThrow(/No encontré/);
  });

  it('la revisión marca roles sin personas y permisos delicados', () => {
    expect(reviewRoles(build())).toMatchObject({
      roles_without_people: ['Viejo'],
      roles_without_permissions: ['Viejo'],
      can_manage_users_or_passwords: [
        {
          role: 'Recursos',
          people: 1,
          permissions: ['Crear y actualizar usuarios'],
        },
      ],
    });
  });
});
