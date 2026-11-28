/**
 * HR permissions.
 *
 * Mirrors the backend `HrPermission` enum. Each resource only has
 * `viewAny`, `view` and `manage`; create/edit/delete/approve/reject actions
 * in the UI are all gated on `MANAGE`.
 */

export const HR_STAFF_PERMISSIONS = {
  VIEW_ANY: 'hr.staff.viewAny',
  VIEW: 'hr.staff.view',
  MANAGE: 'hr.staff.manage'
} as const;

export const HR_CONTRACTS_PERMISSIONS = {
  VIEW_ANY: 'hr.contracts.viewAny',
  VIEW: 'hr.contracts.view',
  MANAGE: 'hr.contracts.manage'
} as const;

export const HR_LOANS_PERMISSIONS = {
  VIEW_ANY: 'hr.loans.viewAny',
  VIEW: 'hr.loans.view',
  MANAGE: 'hr.loans.manage'
} as const;

export const HR_ADVANCES_PERMISSIONS = {
  VIEW_ANY: 'hr.advances.viewAny',
  VIEW: 'hr.advances.view',
  MANAGE: 'hr.advances.manage'
} as const;

export const HR_OVERTIMES_PERMISSIONS = {
  VIEW_ANY: 'hr.overtimes.viewAny',
  VIEW: 'hr.overtimes.view',
  MANAGE: 'hr.overtimes.manage'
} as const;

export const HR_BENEFITS_PERMISSIONS = {
  VIEW_ANY: 'hr.benefits.viewAny',
  VIEW: 'hr.benefits.view',
  MANAGE: 'hr.benefits.manage'
} as const;

export const HR_ATTENDANCES_PERMISSIONS = {
  VIEW_ANY: 'hr.attendances.viewAny',
  VIEW: 'hr.attendances.view',
  MANAGE: 'hr.attendances.manage'
} as const;

// Self-service: list and download the authenticated staff's own payslips
export const HR_PAYSLIPS_PERMISSIONS = {
  ME: 'hr.payslips.me'
} as const;

export const ALL_HR_PERMISSIONS = [
  ...Object.values(HR_STAFF_PERMISSIONS),
  ...Object.values(HR_CONTRACTS_PERMISSIONS),
  ...Object.values(HR_LOANS_PERMISSIONS),
  ...Object.values(HR_ADVANCES_PERMISSIONS),
  ...Object.values(HR_OVERTIMES_PERMISSIONS),
  ...Object.values(HR_BENEFITS_PERMISSIONS),
  ...Object.values(HR_ATTENDANCES_PERMISSIONS),
  HR_PAYSLIPS_PERMISSIONS.ME
] as const;
