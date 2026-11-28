const perms = (resource: string) =>
  ({
    VIEW_ANY: `transport.${resource}.viewAny`,
    VIEW: `transport.${resource}.view`,
    CREATE: `transport.${resource}.create`,
    EDIT: `transport.${resource}.edit`,
    DELETE: `transport.${resource}.delete`
  }) as const;

export const BUSES_PERMISSIONS = perms('buses');
export const DEVICES_PERMISSIONS = perms('devices');
export const TRIPS_PERMISSIONS = perms('trips');

/** `transport.circuits.{view,edit}`: `edit` covers ordering, recalculate and order suggestion. */
export const CIRCUITS_PERMISSIONS = {
  VIEW: 'transport.circuits.view',
  EDIT: 'transport.circuits.edit'
} as const;

/** Home addresses are personal data: teachers never hold these. */
export const STUDENT_PROFILES_PERMISSIONS = {
  VIEW_ANY: 'transport.student-profiles.viewAny',
  VIEW: 'transport.student-profiles.view',
  EDIT: 'transport.student-profiles.edit'
} as const;

export const ADDRESS_REQUESTS_PERMISSIONS = {
  VIEW_ANY: 'transport.address-requests.viewAny',
  VIEW: 'transport.address-requests.view',
  REVIEW: 'transport.address-requests.review'
} as const;

/** Same set the backend seeds for admin, super_admin and staff. */
export const ALL_TRANSPORT_PERMISSIONS: string[] = [
  BUSES_PERMISSIONS,
  DEVICES_PERMISSIONS,
  TRIPS_PERMISSIONS,
  CIRCUITS_PERMISSIONS,
  STUDENT_PROFILES_PERMISSIONS,
  ADDRESS_REQUESTS_PERMISSIONS
].flatMap((p) => Object.values(p));
