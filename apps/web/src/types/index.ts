export type PlanModule = {
  id: string
  planId: string
  moduleKey: string
  enabled: boolean
}

export type Methodology = 'NAME_ONLY' | 'PRODUCT_RECORDS'

export type Plan = {
  id: string
  key: string
  label: string
  tierOrder: number
  description: string | null
  isActive: boolean
  methodology: Methodology
  monthlyPrice: number | null
  yearlyPrice: number | null
  modules: PlanModule[]
}

/** Full org shape (from org detail page). List pages use a subset. */
export type Org = {
  id: string
  name: string
  slug: string
  plan: string
  status: string
  mode: string
  billingCycle: 'MONTHLY' | 'YEARLY' | null
  industry: string | null
  subIndustry: string | null
  registrationNumber: string | null
  address: string | null
  contactNumber: string | null
  contactEmail: string | null
  website: string | null
  memberCount?: number
  trialEndsAt: string | null
  deletedAt: string | null
  createdAt: string
  updatedAt: string
}

export type PortalUser = {
  id: string
  name: string
  email: string
  role: 'ADMIN' | 'SUPERADMIN'
  isActive: boolean
  createdAt: string
}

export type FeatureRow = {
  key: string
  moduleKey: string
  label: string
  defaultMinTier: string
  enabled: boolean
}
