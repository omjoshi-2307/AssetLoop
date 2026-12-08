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
  condition: AssetCondition
  location: string
  price: number
  currency: string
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

export interface MatchResult {
  asset: AssetListing
  availableQuantity: number
  score: number
  reasons: string[]
  warnings: string[]
}

export function matchRequirement(
  requirement: Requirement,
  state: AssetLoopState,
): MatchResult[] {
  return state.assets
    .filter((asset) => asset.path === requirement.path)
    .map((asset): MatchResult => {
      const availableQuantity = getAvailableQuantity(asset, state.bookings, requirement.startDate, requirement.endDate)
      const reasons: string[] = []
      const warnings: string[] = []
      let score = 0

      if (asset.category === requirement.category) { score += 30; reasons.push('Category matches') }
      else warnings.push('Different category')
      if (asset.location.trim().toLowerCase() === requirement.location.trim().toLowerCase()) { score += 20; reasons.push('Same location') }
      else warnings.push('Location differs')
      if (availableQuantity >= requirement.quantity) { score += 25; reasons.push('Quantity available') }
      else warnings.push(`Only ${availableQuantity} of ${requirement.quantity} requested units available`)
      if (asset.availableFrom <= requirement.startDate && asset.availableTo >= requirement.endDate) { score += 15; reasons.push('Dates covered') }
      else warnings.push('Listing dates do not fully cover the requirement')
      if (asset.currency !== requirement.currency) warnings.push('Currency differs')
      else if (requirement.budget !== null && asset.price * requirement.quantity > requirement.budget) warnings.push('Total cost exceeds the budget')
      else { score += 5; reasons.push(requirement.budget === null ? 'Currency matches' : 'Within budget') }
      const conditionRank: Record<AssetCondition, number> = { New: 4, Good: 3, Fair: 2, 'Needs repair': 1 }
      const minimumCondition = requirement.condition ?? 'Any'
      if (minimumCondition === 'Any' || conditionRank[asset.condition] >= conditionRank[minimumCondition]) { score += 5; reasons.push('Condition is suitable') }
      else warnings.push('Condition is below the requested minimum')

      return { asset, availableQuantity, score, reasons, warnings }
    })
    .filter((result) => result.availableQuantity > 0)
    .sort((a, b) => b.score - a.score || a.asset.title.localeCompare(b.asset.title))
}

export function createId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `assetloop-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}
