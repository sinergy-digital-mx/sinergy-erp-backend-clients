"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.planCard = planCard;
exports.list = list;
const access_plan_util_1 = require("./access-plan.util");
const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;
const PERMISSION_COLUMNS = [
    { label: 'Cambio' },
    { label: 'Sección' },
    { label: 'Permiso' },
];
function planCard(data, plan) {
    const rows = (ids, change) => [...ids]
        .map((id) => data.permissions.get(id))
        .filter((item) => !!item)
        .sort((a, b) => a.module.localeCompare(b.module, 'es') ||
        a.label.localeCompare(b.label, 'es'))
        .map((item) => [change, item.module, item.label]);
    const roleName = (id) => data.roles.get(id)?.name ?? '—';
    const userName = (id) => data.users.get(id)?.name ?? '—';
    const roleNames = (ids) => ids.map(roleName).join(', ') || 'Sin rol';
    const control = (ids) => {
        const found = [...ids].filter((id) => data.controlIds.has(id));
        return found.length
            ? [
                `Ojo: incluye permisos para manejar usuarios o contraseñas (${found.map((id) => data.permissions.get(id)?.label ?? 'permiso de usuarios').join(', ')}).`,
            ]
            : [];
    };
    switch (plan.kind) {
        case 'create_role': {
            const permissionIds = new Set(plan.permission_ids);
            const notes = [...control(permissionIds)];
            for (const { user_id, remove_role_ids } of plan.assign) {
                const user = data.users.get(user_id);
                const before = (0, access_plan_util_1.permissionsOf)(data, user.role_ids);
                const after = (0, access_plan_util_1.permissionsOf)(data, (0, access_plan_util_1.rolesAfter)(user, [], remove_role_ids));
                permissionIds.forEach((id) => after.add(id));
                const lost = [...before]
                    .filter((id) => !after.has(id) && data.permissions.has(id))
                    .map((id) => data.permissions.get(id).label);
                const remaining = (0, access_plan_util_1.rolesAfter)(user, [], remove_role_ids).map(roleName);
                notes.push(`${user.name} queda con: ${[...remaining, plan.name].join(', ')}.`);
                if (lost.length)
                    notes.push(`${user.name} deja de tener: ${list(lost)}.`);
            }
            if (!plan.assign.length)
                notes.push('Nadie lo tiene todavía: se crea sin asignar.');
            return {
                title: `Crear el rol «${plan.name}»`,
                subtitle: [
                    plural(permissionIds.size, 'permiso', 'permisos'),
                    plan.copied_from ? `copiado de «${roleName(plan.copied_from)}»` : '',
                    plan.assign.length
                        ? `para ${list(plan.assign.map((item) => userName(item.user_id)))}`
                        : '',
                ]
                    .filter(Boolean)
                    .join(' · '),
                table: {
                    columns: PERMISSION_COLUMNS,
                    rows: rows(permissionIds, 'Tendrá'),
                },
                notes,
                confirm_label: plan.assign.length ? 'Crear y asignar' : 'Crear rol',
            };
        }
        case 'update_role': {
            const role = data.roles.get(plan.role_id);
            const people = (0, access_plan_util_1.usersWithRole)(data, role.id).map((user) => user.name);
            const table = [
                ...rows(plan.add, 'Agregar'),
                ...rows(plan.remove, 'Quitar'),
            ];
            const hidden = plan.remove.filter((id) => !data.permissions.has(id)).length;
            return {
                title: `Cambiar el rol «${role.name}»`,
                subtitle: people.length
                    ? `Afecta a ${plural(people.length, 'persona', 'personas')}: ${list(people)}`
                    : 'Nadie tiene este rol',
                ...(table.length
                    ? { table: { columns: PERMISSION_COLUMNS, rows: table } }
                    : {}),
                notes: [
                    ...(plan.name !== undefined ? [`Nuevo nombre: ${plan.name}`] : []),
                    ...(plan.description !== undefined
                        ? [`Nueva descripción: ${plan.description || 'sin descripción'}`]
                        : []),
                    ...(hidden
                        ? [
                            `También quita ${plural(hidden, 'permiso', 'permisos')} de secciones apagadas.`,
                        ]
                        : []),
                ],
                confirm_label: 'Guardar cambios',
                danger: plan.remove.length > 0,
            };
        }
        case 'delete_role':
            return {
                title: `Eliminar el rol «${roleName(plan.role_id)}»`,
                subtitle: 'Nadie lo tiene asignado',
                notes: ['No se puede deshacer.'],
                confirm_label: 'Eliminar rol',
                danger: true,
            };
        case 'user_roles': {
            const notes = control((0, access_plan_util_1.permissionsOf)(data, plan.add));
            const without = plan.user_ids.filter((id) => !(0, access_plan_util_1.rolesAfter)(data.users.get(id), plan.add, plan.remove).length);
            if (without.length)
                notes.push(`${list(without.map(userName))}: sin rol, ya no podrá ver nada.`);
            const change = [
                plan.add.length ? `Agregar ${roleNames(plan.add)}` : '',
                plan.remove.length ? `Quitar ${roleNames(plan.remove)}` : '',
            ]
                .filter(Boolean)
                .join(' · ');
            if (plan.user_ids.length > 1) {
                return {
                    title: `Cambiar el rol de ${plan.user_ids.length} personas`,
                    subtitle: change,
                    table: {
                        columns: [
                            { label: 'Persona' },
                            { label: 'Hoy' },
                            { label: 'Quedará' },
                        ],
                        rows: plan.user_ids.map((id) => {
                            const user = data.users.get(id);
                            return [
                                user.name,
                                roleNames(user.role_ids),
                                roleNames((0, access_plan_util_1.rolesAfter)(user, plan.add, plan.remove)),
                            ];
                        }),
                    },
                    notes,
                    confirm_label: 'Guardar cambios',
                    danger: plan.remove.length > 0,
                };
            }
            const user = data.users.get(plan.user_ids[0]);
            const next = (0, access_plan_util_1.rolesAfter)(user, plan.add, plan.remove);
            const before = (0, access_plan_util_1.permissionsOf)(data, user.role_ids);
            const after = (0, access_plan_util_1.permissionsOf)(data, next);
            const table = [
                ...rows([...after].filter((id) => !before.has(id)), 'Gana'),
                ...rows([...before].filter((id) => !after.has(id)), 'Pierde'),
            ];
            return {
                title: `Cambiar el rol de ${user.name}`,
                subtitle: `${roleNames(user.role_ids)} → ${roleNames(next)}`,
                ...(table.length
                    ? { table: { columns: PERMISSION_COLUMNS, rows: table } }
                    : {}),
                notes: [
                    ...(table.length ? [] : ['Sus permisos quedan igual.']),
                    ...notes,
                ],
                confirm_label: 'Guardar cambios',
                danger: table.some(([kind]) => kind === 'Pierde'),
            };
        }
    }
}
function list(names, max = 6) {
    const shown = names.slice(0, max).join(', ');
    return names.length > max ? `${shown} y ${names.length - max} más` : shown;
}
//# sourceMappingURL=access-card.util.js.map