/**
 * School permissions for different operations
 */
const SCHOOL_PERMISSION = {
  VIEW_ANY: 'school.schools.viewAny',
  VIEW: 'school.schools.view',
  CREATE: 'school.schools.create',
  EDIT: 'school.schools.edit',
  DELETE: 'school.schools.delete',
  ATTACH_USERS: 'school.schools.attachUsers',
  DETACH_USERS: 'school.schools.detachUsers'
} as const;

export default SCHOOL_PERMISSION;
