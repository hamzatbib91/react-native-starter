import SUPER_ADMIN_PERMISSIONS from './super-admin';
import ADMIN_PERMISSIONS from './admin';
import TEACHER_PERMISSIONS from './teacher';
import STUDENT_PERMISSIONS from './student';
import PARENT_PERMISSIONS from './parent';
import STAFF_PERMISSIONS from './staff';

/** Map role names to their permission arrays — mirrors the web exactly. */
export const PERMISSIONS = {
  super_admin: SUPER_ADMIN_PERMISSIONS,
  admin: ADMIN_PERMISSIONS,
  teacher: TEACHER_PERMISSIONS,
  student: STUDENT_PERMISSIONS,
  parent: PARENT_PERMISSIONS,
  staff: STAFF_PERMISSIONS
} as const;

export default PERMISSIONS;
