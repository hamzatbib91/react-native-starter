/**
 * Staff permissions for different operations
 */
const STAFF_PERMISSION = {
  VIEW_ANY: 'staff.staffs.viewAny',
  VIEW: 'staff.staffs.view',
  CREATE: 'staff.staffs.create',
  EDIT: 'staff.staffs.edit',
  DELETE: 'staff.staffs.delete'
} as const;

export default STAFF_PERMISSION;
