/**
 * Scheduling permissions for different operations
 */

// Time Tables

export const TIME_TABLES_PERMISSIONS = {
  VIEW_ANY: 'scheduling.timeTables.viewAny',
  VIEW: 'scheduling.timeTables.view',
  CREATE: 'scheduling.timeTables.create',
  EDIT: 'scheduling.timeTables.edit',
  DELETE: 'scheduling.timeTables.delete'
} as const;

// Attendance Records

export const ATTENDANCE_RECORDS_PERMISSIONS = {
  VIEW_ANY: 'scheduling.attendanceRecords.viewAny',
  VIEW: 'scheduling.attendanceRecords.view',
  CREATE: 'scheduling.attendanceRecords.create',
  EDIT: 'scheduling.attendanceRecords.edit',
  DELETE: 'scheduling.attendanceRecords.delete'
} as const;

// Calendar Events

export const CALENDAR_EVENTS_PERMISSIONS = {
  VIEW_ANY: 'scheduling.calendarEvents.viewAny',
  VIEW: 'scheduling.calendarEvents.view',
  CREATE: 'scheduling.calendarEvents.create',
  EDIT: 'scheduling.calendarEvents.edit',
  DELETE: 'scheduling.calendarEvents.delete',
  OVERRIDE: 'scheduling.calendarEvents.override'
} as const;

// Absence Justifications

export const ABSENCE_JUSTIFICATIONS_PERMISSIONS = {
  VIEW_ANY: 'scheduling.absence-justifications.viewAny',
  VIEW: 'scheduling.absence-justifications.view',
  CREATE: 'scheduling.absence-justifications.create',
  EDIT: 'scheduling.absence-justifications.edit',
  DELETE: 'scheduling.absence-justifications.delete',
  /** Staff decision: approve or reject a guardian's justification. */
  REVIEW: 'scheduling.absence-justifications.review'
} as const;
