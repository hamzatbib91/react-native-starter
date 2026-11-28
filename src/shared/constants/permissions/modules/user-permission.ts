/**
 * User permissions for different operations
 */
const USER_PERMISSION = {
  VIEW_ANY: 'user.users.viewAny',
  VIEW: 'user.users.view',
  CREATE: 'user.users.create',
  EDIT: 'user.users.edit',
  DELETE: 'user.users.delete',
  ATTACH_SCHOOLS: 'user.users.attach_schools',
  DETACH_SCHOOLS: 'user.users.detach_schools',
  IMPERSONATE: 'user.users.impersonate'
} as const;

export default USER_PERMISSION;
