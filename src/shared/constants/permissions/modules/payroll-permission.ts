/**
 * Payroll permissions for different operations.
 *
 * Key strings follow the `payroll.<resource>.<action>` convention used by the
 * finance module (`finance.<resource>.<action>`). Only keys the backend
 * defines belong here: running a period is gated by `PAYROLLS_PERMISSIONS.CREATE`,
 * printing a period by `PAYROLL_PERIODS_PERMISSIONS.EXPORT` and a single payslip
 * by `PAYROLLS_PERMISSIONS.VIEW`.
 */

// Payroll Periods (per-school)

export const PAYROLL_PERIODS_PERMISSIONS = {
  VIEW_ANY: 'payroll.payroll-periods.viewAny',
  VIEW: 'payroll.payroll-periods.view',
  CREATE: 'payroll.payroll-periods.create',
  EDIT: 'payroll.payroll-periods.edit',
  DELETE: 'payroll.payroll-periods.delete',
  EXPORT: 'payroll.payroll-periods.export'
} as const;

// Payroll Components (global config)

export const PAYROLL_COMPONENTS_PERMISSIONS = {
  VIEW_ANY: 'payroll.payroll-components.viewAny',
  VIEW: 'payroll.payroll-components.view',
  CREATE: 'payroll.payroll-components.create',
  EDIT: 'payroll.payroll-components.edit',
  DELETE: 'payroll.payroll-components.delete'
} as const;

// Payroll Rules (global config)

export const PAYROLL_RULES_PERMISSIONS = {
  VIEW_ANY: 'payroll.payroll-rules.viewAny',
  VIEW: 'payroll.payroll-rules.view',
  CREATE: 'payroll.payroll-rules.create',
  EDIT: 'payroll.payroll-rules.edit',
  DELETE: 'payroll.payroll-rules.delete'
} as const;

// Payrolls / payslips (per-school)

export const PAYROLLS_PERMISSIONS = {
  VIEW_ANY: 'payroll.payrolls.viewAny',
  VIEW: 'payroll.payrolls.view',
  CREATE: 'payroll.payrolls.create',
  EDIT: 'payroll.payrolls.edit',
  DELETE: 'payroll.payrolls.delete',
  VIEW_SALARIES: 'payroll.salaries.view'
} as const;

// Income Tax Brackets (global legal config)

export const INCOME_TAX_BRACKETS_PERMISSIONS = {
  VIEW_ANY: 'payroll.income-tax-brackets.viewAny',
  VIEW: 'payroll.income-tax-brackets.view',
  CREATE: 'payroll.income-tax-brackets.create',
  EDIT: 'payroll.income-tax-brackets.edit',
  DELETE: 'payroll.income-tax-brackets.delete'
} as const;

// Social Contribution Rates (global legal config)

export const SOCIAL_CONTRIBUTION_RATES_PERMISSIONS = {
  VIEW_ANY: 'payroll.social-contribution-rates.viewAny',
  VIEW: 'payroll.social-contribution-rates.view',
  CREATE: 'payroll.social-contribution-rates.create',
  EDIT: 'payroll.social-contribution-rates.edit',
  DELETE: 'payroll.social-contribution-rates.delete'
} as const;

// Family Charge Rules (global legal config)

export const FAMILY_CHARGE_RULES_PERMISSIONS = {
  VIEW_ANY: 'payroll.family-charge-rules.viewAny',
  VIEW: 'payroll.family-charge-rules.view',
  CREATE: 'payroll.family-charge-rules.create',
  EDIT: 'payroll.family-charge-rules.edit',
  DELETE: 'payroll.family-charge-rules.delete'
} as const;

// Professional Expense Rules (global legal config)

export const PROFESSIONAL_EXPENSE_RULES_PERMISSIONS = {
  VIEW_ANY: 'payroll.professional-expense-rules.viewAny',
  VIEW: 'payroll.professional-expense-rules.view',
  CREATE: 'payroll.professional-expense-rules.create',
  EDIT: 'payroll.professional-expense-rules.edit',
  DELETE: 'payroll.professional-expense-rules.delete'
} as const;
