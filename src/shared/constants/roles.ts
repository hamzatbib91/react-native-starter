/**
 * Role constants for the application — ported verbatim from web.
 */

export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  ADMIN: 'admin',
  STUDENT: 'student',
  TEACHER: 'teacher',
  PARENT: 'parent',
  STAFF: 'staff'
} as const;

export type RoleName = (typeof ROLES)[keyof typeof ROLES];

/** Check if a role is valid */
export function isValidRole(role: string): role is RoleName {
  const validRoles = Object.values(ROLES);
  return validRoles.includes(role as RoleName);
}

export default ROLES;
