export const SUPPORT_TICKETS_PERMISSIONS = {
  VIEW_ANY: 'support.tickets.viewAny',
  VIEW: 'support.tickets.view',
  CREATE: 'support.tickets.create',
  EDIT: 'support.tickets.edit',
  DELETE: 'support.tickets.delete',
  /** Platform support staff: sees every ticket, can triage, assign, reply internally and delete. */
  MANAGE: 'support.tickets.manage'
} as const;
