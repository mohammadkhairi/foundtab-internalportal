export const PLANS = ['TRIAL', 'STARTER', 'GROWTH', 'ADVANCE', 'PRO'] as const
export type Plan = typeof PLANS[number]

/** Human-readable label for each plan key */
export const PLAN_LABELS: Record<Plan, string> = {
  TRIAL:   'Trial',
  STARTER: 'Starter',
  GROWTH:  'Growth',
  ADVANCE: 'Advance',
  PRO:     'Pro',
}

/** Pill badge with border — used on plan list cards */
export const PLAN_BADGE_COLORS: Record<string, string> = {
  TRIAL:   'bg-gray-100 text-gray-600 border-gray-200',
  STARTER: 'bg-brand-50 text-brand-700 border-brand-200',
  GROWTH:  'bg-emerald-50 text-emerald-700 border-emerald-200',
  ADVANCE: 'bg-violet-50 text-violet-700 border-violet-200',
  PRO:     'bg-amber-50 text-amber-700 border-amber-200',
}

/** Soft bg badge without border — used in org / plan detail rows */
export const PLAN_COLORS: Record<string, string> = {
  TRIAL:   'bg-gray-100 text-gray-600',
  STARTER: 'bg-brand-100 text-brand-700',
  GROWTH:  'bg-emerald-100 text-emerald-700',
  ADVANCE: 'bg-violet-100 text-violet-700',
  PRO:     'bg-amber-100 text-amber-700',
}

/** Text-only — used in table column headers */
export const PLAN_TEXT_COLORS: Record<string, string> = {
  TRIAL:   'text-gray-600',
  STARTER: 'text-brand-700',
  GROWTH:  'text-emerald-700',
  ADVANCE: 'text-violet-700',
  PRO:     'text-amber-700',
}

export const STATUS_COLORS: Record<string, string> = {
  ACTIVE:    'bg-green-100 text-green-700',
  SUSPENDED: 'bg-red-100 text-red-600',
  DELETED:   'bg-gray-100 text-gray-500',
}

export const MODE_COLORS: Record<string, string> = {
  TRIAL: 'bg-amber-100 text-amber-700',
  PAID:  'bg-emerald-100 text-emerald-700',
}
