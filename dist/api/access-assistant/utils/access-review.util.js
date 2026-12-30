"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reviewRoles = reviewRoles;
const access_plan_util_1 = require("./access-plan.util");
const SIMILAR = 0.85;
function reviewRoles(data) {
    const roles = [...data.roles.values()].map((role) => ({
        role,
        ids: role.permission_ids.filter((id) => data.permissions.has(id)),
        people: (0, access_plan_util_1.usersWithRole)(data, role.id),
    }));
    const normal = roles.filter(({ role }) => !role.locked);
    const users = [...data.users.values()].filter((user) => user.active);
    const similar = [];
    normal.forEach((a, index) => {
        for (const b of normal.slice(index + 1)) {
            if (!a.ids.length || !b.ids.length)
                continue;
            const other = new Set(b.ids);
            const shared = a.ids.filter((id) => other.has(id)).length;
            const ratio = shared / (a.ids.length + b.ids.length - shared);
            if (ratio >= SIMILAR)
                similar.push({
                    roles: [a.role.name, b.role.name],
                    shared_percent: Math.round(ratio * 100),
                });
        }
    });
    const menus = new Map([...data.permissions.values()]
        .filter((item) => item.is_menu)
        .map((item) => [item.module_code, item.id]));
    return {
        roles_without_people: normal
            .filter(({ people }) => !people.length)
            .map(({ role }) => role.name),
        roles_without_permissions: normal
            .filter(({ ids }) => !ids.length)
            .map(({ role }) => role.name),
        roles_without_description: normal
            .filter(({ role }) => !role.description.trim())
            .map(({ role }) => role.name),
        similar_roles: similar,
        active_people_without_role: users
            .filter((user) => !user.role_ids.length)
            .map((user) => user.name),
        people_with_several_roles: users
            .filter((user) => user.role_ids.length > 1)
            .map((user) => ({
            name: user.name,
            roles: user.role_ids.map((id) => data.roles.get(id)?.name),
        })),
        administrators: users
            .filter((user) => (0, access_plan_util_1.isAdminUser)(data, user))
            .map((user) => user.name),
        can_manage_users_or_passwords: normal
            .map(({ role, ids, people }) => ({
            role: role.name,
            people: people.length,
            permissions: ids
                .filter((id) => data.controlIds.has(id))
                .map((id) => data.permissions.get(id).label),
        }))
            .filter((item) => item.permissions.length),
        sections_hidden_from_menu: normal
            .map(({ role, ids }) => ({
            role: role.name,
            sections: [
                ...new Set(ids
                    .map((id) => data.permissions.get(id))
                    .filter((item) => menus.has(item.module_code) &&
                    !role.permission_ids.includes(menus.get(item.module_code)))
                    .map((item) => item.module)),
            ],
        }))
            .filter((item) => item.sections.length),
    };
}
//# sourceMappingURL=access-review.util.js.map