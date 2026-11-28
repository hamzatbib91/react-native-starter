/**
 * Student permissions for different operations
 */
const STUDENT_PERMISSION = {
  VIEW_ANY: 'student.students.viewAny',
  VIEW: 'student.students.view',
  CREATE: 'student.students.create',
  EDIT: 'student.students.edit',
  DELETE: 'student.students.delete',
  UPDATE_EMAIL: 'student.students.updateEmail',
  RESET_PASSWORD: 'student.students.resetPassword'
} as const;

export default STUDENT_PERMISSION;

/**
 * Guardian permissions for different operations
 */
export const GUARDIANS_PERMISSIONS = {
  VIEW_ANY: 'student.guardians.viewAny',
  VIEW: 'student.guardians.view',
  CREATE: 'student.guardians.create',
  EDIT: 'student.guardians.edit',
  DELETE: 'student.guardians.delete'
} as const;

/**
 * Discipline (vie scolaire) permissions: staff and teachers report incidents,
 * the direction decides sanctions, parents read their children's.
 */
export const DISCIPLINE_INCIDENTS_PERMISSIONS = {
  VIEW_ANY: 'student.discipline-incidents.viewAny',
  VIEW: 'student.discipline-incidents.view',
  CREATE: 'student.discipline-incidents.create',
  EDIT: 'student.discipline-incidents.edit',
  DELETE: 'student.discipline-incidents.delete'
} as const;

export const DISCIPLINE_SANCTIONS_PERMISSIONS = {
  VIEW_ANY: 'student.discipline-sanctions.viewAny',
  VIEW: 'student.discipline-sanctions.view',
  CREATE: 'student.discipline-sanctions.create',
  EDIT: 'student.discipline-sanctions.edit',
  DELETE: 'student.discipline-sanctions.delete'
} as const;
