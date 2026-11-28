/**
 * Academic permissions for different operations
 */
// Academic Sessions

export const ACADEMIC_SESSIONS_PERMISSIONS = {
  VIEW_ANY: 'academic.academic_sessions.viewAny',
  VIEW: 'academic.academic_sessions.view',
  CREATE: 'academic.academic_sessions.create',
  EDIT: 'academic.academic_sessions.edit',
  DELETE: 'academic.academic_sessions.delete'
} as const;

// Cycles (Maternelle, Primaire, Collège, Lycée or a custom grouping of levels)

export const CYCLES_PERMISSIONS = {
  VIEW_ANY: 'academic.cycles.viewAny',
  VIEW: 'academic.cycles.view',
  CREATE: 'academic.cycles.create',
  EDIT: 'academic.cycles.edit',
  DELETE: 'academic.cycles.delete'
} as const;

// Levels

export const LEVELS_PERMISSIONS = {
  VIEW_ANY: 'academic.levels.viewAny',
  VIEW: 'academic.levels.view',
  CREATE: 'academic.levels.create',
  EDIT: 'academic.levels.edit',
  DELETE: 'academic.levels.delete'
} as const;

// Classes

export const CLASSES_PERMISSIONS = {
  VIEW_ANY: 'academic.classes.viewAny',
  VIEW: 'academic.classes.view',
  CREATE: 'academic.classes.create',
  EDIT: 'academic.classes.edit',
  DELETE: 'academic.classes.delete'
} as const;

// Subjects

export const SUBJECTS_PERMISSIONS = {
  VIEW_ANY: 'academic.subjects.viewAny',
  VIEW: 'academic.subjects.view',
  CREATE: 'academic.subjects.create',
  EDIT: 'academic.subjects.edit',
  DELETE: 'academic.subjects.delete'
} as const;

// Student Class Enrollments

export const STUDENT_CLASS_ENROLLMENTS_PERMISSIONS = {
  VIEW_ANY: 'academic.student-class-enrollments.viewAny',
  VIEW: 'academic.student-class-enrollments.view',
  CREATE: 'academic.student-class-enrollments.create',
  EDIT: 'academic.student-class-enrollments.edit',
  DELETE: 'academic.student-class-enrollments.delete'
} as const;

// Devoirs

export const DEVOIRS_PERMISSIONS = {
  VIEW_ANY: 'academic.devoirs.viewAny',
  VIEW: 'academic.devoirs.view',
  CREATE: 'academic.devoirs.create',
  EDIT: 'academic.devoirs.edit',
  DELETE: 'academic.devoirs.delete'
} as const;

// Streams

export const STREAMS_PERMISSIONS = {
  VIEW_ANY: 'academic.streams.viewAny',
  VIEW: 'academic.streams.view',
  CREATE: 'academic.streams.create',
  EDIT: 'academic.streams.edit',
  DELETE: 'academic.streams.delete'
} as const;

// Periods (semesters / trimesters)

export const PERIODS_PERMISSIONS = {
  VIEW_ANY: 'academic.periods.viewAny',
  VIEW: 'academic.periods.view',
  CREATE: 'academic.periods.create',
  EDIT: 'academic.periods.edit',
  DELETE: 'academic.periods.delete'
} as const;

// Grades (continuous assessment)

export const GRADES_PERMISSIONS = {
  VIEW_ANY: 'academic.grades.viewAny',
  VIEW: 'academic.grades.view',
  CREATE: 'academic.grades.create',
  EDIT: 'academic.grades.edit',
  DELETE: 'academic.grades.delete',
  BULK_STORE: 'academic.grades.bulkStore',
  VALIDATE: 'academic.grades.validate'
} as const;

// Report cards (bulletins)

export const REPORT_CARDS_PERMISSIONS = {
  VIEW_ANY: 'academic.report_cards.viewAny',
  VIEW: 'academic.report_cards.view',
  GENERATE: 'academic.report_cards.generate',
  VALIDATE: 'academic.report_cards.validate',
  PUBLISH: 'academic.report_cards.publish',
  DOWNLOAD_PDF: 'academic.report_cards.downloadPdf',
  DELETE: 'academic.report_cards.delete'
} as const;
