export interface AccessPermission {
  id: string;
  /** `modulo:accion`, único entre los permisos con módulo. Es como la IA se refiere a él. */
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
  /** Administrador o de sistema: el asistente no lo toca. */
  locked: boolean;
  permission_ids: string[];
  /** Personas de otra organización con este rol. No se listan; solo impiden eliminarlo. */
  guests: number;
}

export interface AccessUser {
  id: string;
  name: string;
  email: string;
  active: boolean;
  role_ids: string[];
}

/** Roles, personas y permisos de UNA organización. Todo lo que propone el asistente se busca aquí adentro. */
export interface AccessSnapshot {
  roles: Map<string, AccessRole>;
  users: Map<string, AccessUser>;
  /** Solo de las secciones que la organización tiene prendidas. */
  permissions: Map<string, AccessPermission>;
  /** Permisos con los que se cambia el acceso de otros (usuarios, contraseñas, roles). */
  controlIds: Set<string>;
}

export interface CreateRolePlan {
  kind: 'create_role';
  name: string;
  description: string;
  permission_ids: string[];
  /** Rol del que se copió, si aplica. */
  copied_from?: string;
  assign: Array<{ user_id: string; remove_role_ids: string[] }>;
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

export type AccessPlan =
  | CreateRolePlan
  | UpdateRolePlan
  | DeleteRolePlan
  | UserRolesPlan;
