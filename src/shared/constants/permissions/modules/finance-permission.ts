/**
 * Finance permissions for different operations
 */

// Fee Items

export const FEE_ITEMS_PERMISSIONS = {
  VIEW_ANY: 'finance.fee-items.viewAny',
  VIEW: 'finance.fee-items.view',
  CREATE: 'finance.fee-items.create',
  EDIT: 'finance.fee-items.edit',
  DELETE: 'finance.fee-items.delete'
} as const;

// Payments

export const PAYMENTS_PERMISSIONS = {
  VIEW_ANY: 'finance.payments.viewAny',
  VIEW: 'finance.payments.view',
  CREATE: 'finance.payments.create',
  EDIT: 'finance.payments.edit',
  DELETE: 'finance.payments.delete'
} as const;

// Student Fees

export const STUDENT_FEES_PERMISSIONS = {
  VIEW_ANY: 'finance.student-fees.viewAny',
  VIEW: 'finance.student-fees.view',
  CREATE: 'finance.student-fees.create',
  EDIT: 'finance.student-fees.edit',
  DELETE: 'finance.student-fees.delete'
} as const;

// Student Services (subscriptions such as transport or canteen)

export const STUDENT_SERVICES_PERMISSIONS = {
  VIEW_ANY: 'finance.student-services.viewAny',
  VIEW: 'finance.student-services.view',
  CREATE: 'finance.student-services.create',
  EDIT: 'finance.student-services.edit',
  DELETE: 'finance.student-services.delete'
} as const;

// Payment Relances (payment reminders): the backend checks payment permissions.

export const RELANCE_PERMISSIONS = {
  /** Settings, unpaid guardians and logs. */
  VIEW: PAYMENTS_PERMISSIONS.VIEW,
  /** Sending reminders (one guardian or all). */
  DISPATCH: PAYMENTS_PERMISSIONS.CREATE,
  /** Updating reminder settings. */
  EDIT_SETTINGS: PAYMENTS_PERMISSIONS.EDIT
} as const;
