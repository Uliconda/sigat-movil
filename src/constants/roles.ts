import type { Perfil, Rol } from "../types";

export const ROLES = {
  ADMIN: "admin",
  SUPERADMIN: "superadmin",
} as const satisfies Record<string, Rol>;

const ROLES_ADMIN: readonly Rol[] = [ROLES.ADMIN, ROLES.SUPERADMIN];

type ConRol = Pick<Perfil, "rol"> | { rol?: string } | null | undefined;

export const canManage = (userData: ConRol): boolean =>
  ROLES_ADMIN.includes(userData?.rol as Rol);

export const isSuperadmin = (userData: ConRol): boolean => userData?.rol === ROLES.SUPERADMIN;
