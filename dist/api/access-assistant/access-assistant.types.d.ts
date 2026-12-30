export interface AccessPermission {
    id: string;
    key: string;
    module: string;
    module_code: string;
    label: string;
    is_menu: boolean;
}
export interface AccessRole {
    id: string;
    name: string;
    description: string;
    is_admin: boolean;
    locked: boolean;
    permission_ids: string[];
    guests: number;
}
export interface AccessUser {
    id: string;
    name: string;
    email: string;
    active: boolean;
    role_ids: string[];
}
export interface AccessSnapshot {
    roles: Map<string, AccessRole>;
    users: Map<string, AccessUser>;
    permissions: Map<string, AccessPermission>;
    controlIds: Set<string>;
}
export interface CreateRolePlan {
    kind: 'create_role';
    name: string;
    description: string;
    permission_ids: string[];
    copied_from?: string;
    assign: Array<{
        user_id: string;
        remove_role_ids: string[];
    }>;
}
export interface UpdateRolePlan {
    kind: 'update_role';
    role_id: string;
    name?: string;
    description?: string;
    add: string[];
    remove: string[];
}
export interface DeleteRolePlan {
    kind: 'delete_role';
    role_id: string;
}
export interface UserRolesPlan {
    kind: 'user_roles';
    user_ids: string[];
    add: string[];
    remove: string[];
}
export type AccessPlan = CreateRolePlan | UpdateRolePlan | DeleteRolePlan | UserRolesPlan;
