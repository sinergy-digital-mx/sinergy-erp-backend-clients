"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.usersWithRole = exports.isAdminUser = exports.isReservedRoleName = void 0;
exports.permissionsOf = permissionsOf;
exports.rolesAfter = rolesAfter;
exports.checkPlan = checkPlan;
exports.planSignature = planSignature;
const common_1 = require("@nestjs/common");
const crypto_1 = require("crypto");
const agent_input_util_1 = require("../../ai/utils/agent-input.util");
const MAX_USERS = 50;
const fail = (message) => {
    throw new common_1.BadRequestException(message);
};
const isReservedRoleName = (name) => /^(super|system)?(admin|administrator|administrador|administradora)$/.test((0, agent_input_util_1.normalizeText)(name).replace(/[^a-z]/g, ''));
exports.isReservedRoleName = isReservedRoleName;
const isAdminUser = (data, user) => user.role_ids.some((id) => data.roles.get(id)?.is_admin);
exports.isAdminUser = isAdminUser;
const usersWithRole = (data, roleId) => [...data.users.values()].filter((user) => user.role_ids.includes(roleId));
exports.usersWithRole = usersWithRole;
function permissionsOf(data, roleIds) {
    return new Set(roleIds.flatMap((id) => data.roles.get(id)?.permission_ids ?? []));
}
function rolesAfter(user, add, remove) {
    return [
        ...user.role_ids.filter((id) => !remove.includes(id)),
        ...add.filter((id) => !user.role_ids.includes(id)),
    ];
}
function checkPlan(data, callerId, plan) {
    switch (plan.kind) {
        case 'create_role': {
            checkName(data, plan.name);
            checkDescription(plan.description);
            const source = plan.copied_from ? role(data, plan.copied_from) : null;
            if (source?.locked)
                fail(`El rol «${source.name}» no se puede copiar desde aquí: es de administrador.`);
            checkPermissions(data, plan.permission_ids, new Set(source?.permission_ids ?? []));
            if (!plan.permission_ids.length)
                fail('El rol necesita al menos un permiso.');
            if (plan.assign.length > MAX_USERS)
                fail(`Máximo ${MAX_USERS} personas por cambio.`);
            unique(plan.assign.map((item) => item.user_id));
            for (const item of plan.assign) {
                const target = person(data, callerId, item.user_id);
                for (const id of item.remove_role_ids)
                    removable(data, target, id);
            }
            return;
        }
        case 'update_role': {
            const target = editable(data, plan.role_id);
            if (plan.name !== undefined)
                checkName(data, plan.name, target.id);
            if (plan.description !== undefined)
                checkDescription(plan.description);
            checkPermissions(data, plan.add);
            for (const id of plan.add)
                if (target.permission_ids.includes(id))
                    fail(`El rol ya tiene «${label(data, id)}».`);
            for (const id of plan.remove)
                if (!target.permission_ids.includes(id))
                    fail(`El rol no tiene «${label(data, id)}».`);
            if (plan.add.some((id) => plan.remove.includes(id)))
                fail('Un permiso no puede agregarse y quitarse a la vez.');
            if (!plan.add.length &&
                !plan.remove.length &&
                plan.name === undefined &&
                plan.description === undefined) {
                fail('No hay nada que cambiar en ese rol.');
            }
            return;
        }
        case 'delete_role': {
            const target = editable(data, plan.role_id);
            const count = (0, exports.usersWithRole)(data, target.id).length;
            if (count)
                fail(`«${target.name}» lo usan ${count} personas. Primero hay que pasarlas a otro rol.`);
            if (target.guests)
                fail(`«${target.name}» lo tienen personas de fuera de tu empresa: elimínalo a mano.`);
            return;
        }
        case 'user_roles': {
            if (!plan.user_ids.length)
                fail('Falta a quién cambiarle el rol.');
            if (plan.user_ids.length > MAX_USERS)
                fail(`Máximo ${MAX_USERS} personas por cambio.`);
            if (!plan.add.length && !plan.remove.length)
                fail('Falta qué rol agregar o quitar.');
            unique(plan.user_ids);
            for (const id of plan.add)
                editable(data, id);
            if (plan.add.some((id) => plan.remove.includes(id)))
                fail('Un rol no puede agregarse y quitarse a la vez.');
            for (const id of plan.user_ids) {
                const target = person(data, callerId, id);
                for (const roleId of plan.remove)
                    removable(data, target, roleId);
                for (const roleId of plan.add) {
                    if (target.role_ids.includes(roleId))
                        fail(`${target.name} ya tiene el rol «${role(data, roleId).name}».`);
                }
            }
            return;
        }
        default:
            fail('Este cambio ya no está disponible.');
    }
}
function planSignature(data, plan) {
    const userIds = plan.kind === 'user_roles'
        ? plan.user_ids
        : plan.kind === 'create_role'
            ? plan.assign.map((item) => item.user_id)
            : (0, exports.usersWithRole)(data, plan.role_id).map((user) => user.id);
    const roleIds = new Set(userIds.flatMap((id) => data.users.get(id)?.role_ids ?? []));
    if (plan.kind === 'user_roles')
        plan.add.forEach((id) => roleIds.add(id));
    if (plan.kind === 'update_role' || plan.kind === 'delete_role')
        roleIds.add(plan.role_id);
    const state = {
        users: [...userIds]
            .sort()
            .map((id) => [id, [...(data.users.get(id)?.role_ids ?? [])].sort()]),
        roles: [...roleIds].sort().map((id) => {
            const found = data.roles.get(id);
            return [
                id,
                found?.name,
                found?.description,
                [...(found?.permission_ids ?? [])].sort(),
            ];
        }),
    };
    return (0, crypto_1.createHash)('sha256').update(JSON.stringify(state)).digest('hex');
}
function role(data, id) {
    return data.roles.get(id) ?? fail('Ese rol no existe en tu empresa.');
}
function editable(data, id) {
    const found = role(data, id);
    if (found.locked)
        fail(`El rol «${found.name}» es de administrador: solo se cambia a mano, no desde el asistente.`);
    return found;
}
function person(data, callerId, id) {
    const found = data.users.get(id) ?? fail('Esa persona no existe en tu empresa.');
    if (id === callerId)
        fail('No puedes cambiar tu propio acceso desde el asistente.');
    if ((0, exports.isAdminUser)(data, found))
        fail(`${found.name} es administrador: su acceso solo se cambia a mano.`);
    return found;
}
function removable(data, user, roleId) {
    const found = editable(data, roleId);
    if (!user.role_ids.includes(roleId))
        fail(`${user.name} no tiene el rol «${found.name}».`);
}
function label(data, id) {
    return data.permissions.get(id)?.label ?? 'ese permiso';
}
function checkPermissions(data, ids, inherited = new Set()) {
    unique(ids);
    for (const id of ids) {
        if (!data.permissions.has(id))
            fail('Uno de los permisos no existe o su sección no está activa en tu empresa.');
        if (data.controlIds.has(id) && !inherited.has(id)) {
            fail(`«${label(data, id)}» permite cambiar el acceso de otras personas: se da a mano en Roles y permisos, no desde el asistente.`);
        }
    }
}
function checkName(data, name, ownId) {
    if (name.length < 2 || name.length > 50)
        fail('El nombre del rol debe tener entre 2 y 50 letras.');
    if ((0, exports.isReservedRoleName)(name))
        fail(`«${name}» está reservado para el rol administrador. Usa otro nombre.`);
    const repeated = [...data.roles.values()].find((item) => item.id !== ownId && (0, agent_input_util_1.normalizeText)(item.name) === (0, agent_input_util_1.normalizeText)(name));
    if (repeated)
        fail(`Ya existe el rol «${repeated.name}».`);
}
function checkDescription(description) {
    if (description.length > 200)
        fail('La descripción del rol debe tener máximo 200 letras.');
}
function unique(ids) {
    if (new Set(ids).size !== ids.length)
        fail('Hay datos repetidos en el cambio.');
}
//# sourceMappingURL=access-plan.util.js.map