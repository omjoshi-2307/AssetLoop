export const ASSET_CATEGORIES = [
  'Computing equipment',
  'Event equipment',
  'Office infrastructure',
  'Audio-visual equipment',
  'Tools and machinery',
  'Furniture',
  'Other',
] as const

export const UTILIZATION_PATHS = ['RENT', 'SELL', 'REUSE'] as const
export type UtilizationPath = (typeof UTILIZATION_PATHS)[number]
export type AssetCategory = (typeof ASSET_CATEGORIES)[number]
export type AssetPriceUnit = 'per_day' | 'per_week' | 'per_30_days' | 'per_booking' | 'per_unit'
export type AssetCondition = 'New' | 'Good' | 'Fair' | 'Needs repair'
export type RequestStatus = 'Pending' | 'Approved' | 'Declined' | 'Cancelled'
export type BookingStatus = 'Upcoming' | 'Active' | 'Completed' | 'Cancelled'

export interface AssetListing {
  id: string
  title: string
  description: string
  category: AssetCategory
  path: UtilizationPath
  quantity: number
  availableQuantity: number
  availableNowQuantity?: number
  condition: AssetCondition
  location: string
  price: number
  currency: string
  priceUnit: AssetPriceUnit
  availableFrom: string
  availableTo: string
  contactName: string
  contactEmail: string
  createdAt: string
  storageScope?: 'shared' | 'local'
}

export interface RequirementItem {
  id: string
  label: string
  category: AssetCategory
  path: UtilizationPath
  quantity: number
  condition: AssetCondition | 'Any'
  budget: number | null
  currency: string
}

export interface Requirement {
  id: string
  title: string
  category: AssetCategory
  path: UtilizationPath
  quantity: number
  condition?: AssetCondition | 'Any'
  location: string
  budget: number | null
  currency: string
  startDate: string
  endDate: string
  notes: string
  requesterName: string
  requesterEmail: string
  createdAt: string
  items?: RequirementItem[]
}

export interface AssetRequest {
  id: string
  assetId: string
  requirementId: string
  requirementItemId?: string
  quantity: number
  startDate: string
  endDate: string
  message: string
  status: RequestStatus
  createdAt: string
}

export interface Booking {
  id: string
  requestId: string
  assetId: string
  requirementId: string
  quantity: number
  startDate: string
  endDate: string
  status: BookingStatus
  createdAt: string
}

export interface AssetLoopState {
  assets: AssetListing[]
  requirements: Requirement[]
  requests: AssetRequest[]
  bookings: Booking[]
}

export const EMPTY_STATE: AssetLoopState = {
  assets: [],
  requirements: [],
  requests: [],
  bookings: [],
}

export interface ValidationResult {
  valid: boolean
  errors: Record<string, string>
}

export function validateAsset(input: Omit<AssetListing, 'id' | 'availableQuantity' | 'createdAt'>): ValidationResult {
  const errors: Record<string, string> = {}
  if (input.title.trim().length < 3) errors.title = 'Enter an asset name with at least 3 characters.'
  if (!input.description.trim()) errors.description = 'Add a short description.'
  if (!Number.isInteger(input.quantity) || input.quantity < 1) errors.quantity = 'Quantity must be a whole number greater than zero.'
  if (!Number.isFinite(input.price) || input.price < 0) errors.price = 'Enter a valid non-negative price.'
  if (!input.location.trim()) errors.location = 'Enter a city or service location.'
  if (!input.contactName.trim()) errors.contactName = 'Enter a contact name.'
  if (!/^\S+@\S+\.\S+$/.test(input.contactEmail.trim())) errors.contactEmail = 'Enter a valid contact email.'
  if (!input.availableFrom || !input.availableTo || input.availableFrom > input.availableTo) errors.availableTo = 'The availability end date must be on or after the start date.'
  if (input.path === 'RENT' && input.price <= 0) errors.price = 'Enter a rental rate greater than zero.'
  if (input.path === 'RENT' && !['per_day', 'per_week', 'per_30_days', 'per_booking'].includes(input.priceUnit)) errors.priceUnit = 'Choose a valid rental billing period.'
  if (input.path !== 'RENT' && input.priceUnit !== 'per_unit') errors.priceUnit = 'Sales and reuse prices must be defined per unit.'
  return { valid: Object.keys(errors).length === 0, errors }
}

export function validateRequirement(input: Omit<Requirement, 'id' | 'createdAt'>): ValidationResult {
  const errors: Record<string, string> = {}
  if (input.title.trim().length < 3) errors.title = 'Describe the requirement in at least 3 characters.'
  if (!Number.isInteger(input.quantity) || input.quantity < 1) errors.quantity = 'Quantity must be a whole number greater than zero.'
  if (!input.location.trim()) errors.location = 'Enter the required location.'
  if (!input.requesterName.trim()) errors.requesterName = 'Enter a contact name.'
  if (!/^\S+@\S+\.\S+$/.test(input.requesterEmail.trim())) errors.requesterEmail = 'Enter a valid contact email.'
  if (!input.startDate || !input.endDate || input.startDate > input.endDate) errors.endDate = 'The end date must be on or after the start date.'
  if (input.budget !== null && (!Number.isFinite(input.budget) || input.budget < 0)) errors.budget = 'Enter a valid budget.'
  return { valid: Object.keys(errors).length === 0, errors }
}

export function overlaps(startA: string, endA: string, startB: string, endB: string): boolean {
  return startA <= endB && startB <= endA
}

export function getAvailableQuantity(
  asset: AssetListing,
  bookings: Booking[],
  startDate: string,
  endDate: string,
): number {
  if (startDate < asset.availableFrom || endDate > asset.availableTo) return 0
  if (asset.storageScope === 'shared') return Math.max(0, asset.availableQuantity)
  const reserved = bookings
    .filter((booking) => booking.assetId === asset.id)
    .filter((booking) => booking.status !== 'Cancelled' && booking.status !== 'Completed')
    .filter((booking) => overlaps(startDate, endDate, booking.startDate, booking.endDate))
    .reduce((total, booking) => total + booking.quantity, 0)
  return Math.max(0, asset.quantity - reserved)
}

export type MatchEligibility = 'eligible' | 'partial' | 'ineligible'

export interface MatchResult {
  asset: AssetListing
  availableQuantity: number
  maxAffordableQuantity: number
  estimatedTotal: number
  eligibility: MatchEligibility
  score: number
  reasons: string[]
  warnings: string[]
}

export function rentalPeriodCount(priceUnit: AssetPriceUnit, startDate: string, endDate: string): number {
  if (priceUnit === 'per_booking' || priceUnit === 'per_unit') return 1
  const start = Date.parse(`${startDate}T00:00:00Z`)
  const end = Date.parse(`${endDate}T00:00:00Z`)
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return 0
  const days = Math.floor((end - start) / 86_400_000) + 1
  if (priceUnit === 'per_day') return days
  if (priceUnit === 'per_week') return Math.ceil(days / 7)
  return Math.ceil(days / 30)
}

export function estimateAssetCost(asset: AssetListing, quantity: number, startDate: string, endDate: string): number {
  const unit = asset.priceUnit ?? (asset.path === 'RENT' ? 'per_booking' : 'per_unit')
  return asset.price * quantity * rentalPeriodCount(unit, startDate, endDate)
}

export function priceUnitLabel(priceUnit: AssetPriceUnit): string {
  const labels: Record<AssetPriceUnit, string> = {
    per_day: 'per unit / day',
    per_week: 'per unit / week',
    per_30_days: 'per unit / 30 days',
    per_booking: 'per unit / booking',
    per_unit: 'per unit',
  }
  return labels[priceUnit]
}

export function matchRequirement(
  requirement: Requirement,
  state: AssetLoopState,
): MatchResult[] {
  return state.assets
    .filter((asset) => asset.path === requirement.path && asset.category === requirement.category)
    .map((asset): MatchResult => {
      const availableQuantity = getAvailableQuantity(asset, state.bookings, requirement.startDate, requirement.endDate)
      const reasons: string[] = []
      const warnings: string[] = []
      let score = 30
      const dateCovered = asset.availableFrom <= requirement.startDate && asset.availableTo >= requirement.endDate
      const currencyMatches = asset.currency.trim() === requirement.currency.trim()
      const minimumCondition = requirement.condition ?? 'Any'
      const conditionRank: Record<AssetCondition, number> = { New: 4, Good: 3, Fair: 2, 'Needs repair': 1 }
      const conditionMatches = minimumCondition === 'Any' || conditionRank[asset.condition] >= conditionRank[minimumCondition]
      const estimatedTotal = estimateAssetCost(asset, requirement.quantity, requirement.startDate, requirement.endDate)
      const unitPeriodCost = estimateAssetCost(asset, 1, requirement.startDate, requirement.endDate)
      const maxAffordableQuantity = requirement.budget === null
        ? requirement.quantity
        : !currencyMatches
          ? 0
          : unitPeriodCost === 0
            ? requirement.quantity
            : unitPeriodCost < 0
              ? 0
              : Math.max(0, Math.floor(requirement.budget / unitPeriodCost))
      const budgetMatches = requirement.budget === null || (currencyMatches && estimatedTotal <= requirement.budget)

      reasons.push('Category and utilization path match')
      if (asset.location.trim().toLowerCase() === requirement.location.trim().toLowerCase()) {
        score += 20
        reasons.push('Same location')
      } else {
        warnings.push('Location differs from the requested area')
      }
      if (dateCovered) {
        score += 15
        reasons.push('Listing covers the full requested date range')
      } else {
        warnings.push('Listing dates do not cover the full requested period')
      }
      if (availableQuantity >= requirement.quantity) {
        score += 20
        reasons.push('Full requested quantity is available for these dates')
      } else if (availableQuantity > 0) {
        score += 10
        warnings.push(`Partial supply: ${availableQuantity} of ${requirement.quantity} units currently available`)
      } else {
        warnings.push('No units are available for the selected dates')
      }
      if (currencyMatches) {
        score += 5
        reasons.push('Currency matches')
      } else {
        warnings.push('Currency differs; budget comparison is not valid')
      }
      if (budgetMatches) {
        score += 5
        reasons.push(requirement.budget === null ? 'No budget cap specified' : 'Estimated total is within budget')
      } else {
        warnings.push(`Estimated total ${estimatedTotal.toFixed(2)} ${asset.currency} exceeds the budget or uses a different currency`)
      }
      if (conditionMatches) {
        score += 5
        reasons.push('Condition meets the requested minimum')
      } else {
        warnings.push('Condition is below the requested minimum')
      }

      const otherConstraintsPass = dateCovered && currencyMatches && conditionMatches && budgetMatches
      const eligibility: MatchEligibility = otherConstraintsPass && availableQuantity >= requirement.quantity
        ? 'eligible'
        : otherConstraintsPass && availableQuantity > 0
          ? 'partial'
          : 'ineligible'

      return {
        asset,
        availableQuantity,
        maxAffordableQuantity,
        estimatedTotal,
        eligibility,
        score,
        reasons,
        warnings,
      }
    })
    .sort((a, b) => {
      const priority = { eligible: 0, partial: 1, ineligible: 2 }
      return priority[a.eligibility] - priority[b.eligibility] ||
        b.score - a.score || a.asset.title.localeCompare(b.asset.title)
    })
}
