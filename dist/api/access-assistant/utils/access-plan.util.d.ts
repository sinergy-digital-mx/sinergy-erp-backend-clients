import type { AccessPlan, AccessSnapshot, AccessUser } from '../access-assistant.types';
export declare const isReservedRoleName: (name: string) => boolean;
export declare const isAdminUser: (data: AccessSnapshot, user: AccessUser) => boolean;
export declare const usersWithRole: (data: AccessSnapshot, roleId: string) => AccessUser[];
export declare function permissionsOf(data: AccessSnapshot, roleIds: string[]): Set<string>;
export declare function rolesAfter(user: AccessUser, add: string[], remove: string[]): string[];
export declare function checkPlan(data: AccessSnapshot, callerId: string, plan: AccessPlan): void;
export declare function planSignature(data: AccessSnapshot, plan: AccessPlan): string;
