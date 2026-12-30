import { useSyncExternalStore } from 'react'
import {
  ASSET_CATEGORIES,
  EMPTY_STATE,
  UTILIZATION_PATHS,
  type AssetCondition,
  type AssetLoopState,
  type AssetPriceUnit,
  type Booking,
  type Requirement,
  type RequirementItem,
  type AssetListing,
  type AssetRequest,
} from './domain.ts'
import { fetchSharedAssets } from './api.ts'

const STORAGE_KEY = 'assetloop.workspace.v2'
const LEGACY_STORAGE_KEY = 'assetloop.workspace.v1'
const SCHEMA_VERSION = 2
const CHANGE_EVENT = 'assetloop:workspace-change'

export type WorkspaceStorageStatus = 'ready' | 'migrated' | 'recovered' | 'corrupt' | 'unavailable'

type JsonRecord = Record<string, unknown>

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isText(value: unknown): value is string {
  return typeof value === 'string'
}

function isDate(value: unknown): value is string {
  return typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
}

function isCurrency(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Z]{3}$/.test(value)
}

function isPriceUnit(value: unknown): value is AssetPriceUnit {
  return value === 'per_day' || value === 'per_week' || value === 'per_30_days' ||
    value === 'per_booking' || value === 'per_unit'
}

function normalizeAsset(value: unknown): AssetListing | null {
  if (!isRecord(value)) return null
  const path = value.path
  const priceUnit = isPriceUnit(value.priceUnit)
    ? value.priceUnit
    : path === 'RENT' ? 'per_booking' : 'per_unit'

  if (!isText(value.id) || !value.id || !isText(value.title) ||
      !isText(value.description) || !ASSET_CATEGORIES.includes(value.category as typeof ASSET_CATEGORIES[number]) ||
      !UTILIZATION_PATHS.includes(path as typeof UTILIZATION_PATHS[number]) ||
      !Number.isSafeInteger(value.quantity) || Number(value.quantity) < 1 ||
      !Number.isSafeInteger(value.availableQuantity) || Number(value.availableQuantity) < 0 || Number(value.availableQuantity) > Number(value.quantity) ||
      !['New', 'Good', 'Fair', 'Needs repair'].includes(String(value.condition)) ||
      !isText(value.location) || !Number.isFinite(value.price) || Number(value.price) < 0 || (path === 'RENT' && Number(value.price) <= 0) ||
      !isCurrency(value.currency) || !isDate(value.availableFrom) ||
      !isDate(value.availableTo) || value.availableTo < value.availableFrom ||
      !isText(value.createdAt)) return null

  if (path === 'RENT' && !['per_day', 'per_week', 'per_30_days', 'per_booking'].includes(priceUnit)) return null
  if (path !== 'RENT' && priceUnit !== 'per_unit') return null

  return {
    id: value.id,
    title: value.title,
    description: value.description,
    category: value.category as AssetListing['category'],
    path: path as AssetListing['path'],
    quantity: Number(value.quantity),
    availableQuantity: Number(value.availableQuantity),
    ...(Number.isSafeInteger(value.availableNowQuantity) && Number(value.availableNowQuantity) >= 0
      ? { availableNowQuantity: Number(value.availableNowQuantity) } : {}),
    condition: value.condition as AssetCondition,
    location: value.location,
    price: Number(value.price),
    currency: value.currency,
    priceUnit,
    availableFrom: value.availableFrom,
    availableTo: value.availableTo,
    contactName: isText(value.contactName) ? value.contactName : '',
    contactEmail: isText(value.contactEmail) ? value.contactEmail : '',
    createdAt: value.createdAt,
    storageScope: value.storageScope === 'shared' ? 'shared' : 'local',
  }
}

function normalizeRequirementItem(value: unknown): RequirementItem | null {
  if (!isRecord(value) || !isText(value.id) || !value.id ||
      !isText(value.label) || value.label.trim().length < 2 ||
      !ASSET_CATEGORIES.includes(value.category as typeof ASSET_CATEGORIES[number]) ||
      !UTILIZATION_PATHS.includes(value.path as typeof UTILIZATION_PATHS[number]) ||
      !Number.isSafeInteger(value.quantity) || Number(value.quantity) < 1 ||
      !['Any', 'New', 'Good', 'Fair', 'Needs repair'].includes(String(value.condition)) ||
      !(value.budget === null || (typeof value.budget === 'number' && Number.isFinite(value.budget) && value.budget >= 0)) ||
      !isCurrency(value.currency)) return null

  return {
    id: value.id,
    label: value.label,
    category: value.category as RequirementItem['category'],
    path: value.path as RequirementItem['path'],
    quantity: Number(value.quantity),
    condition: value.condition as RequirementItem['condition'],
    budget: value.budget as number | null,
    currency: value.currency,
  }
}

function normalizeRequirement(value: unknown): Requirement | null {
  if (!isRecord(value) || !isText(value.id) || !value.id ||
      !isText(value.title) || value.title.trim().length < 3 ||
      !ASSET_CATEGORIES.includes(value.category as typeof ASSET_CATEGORIES[number]) ||
      !UTILIZATION_PATHS.includes(value.path as typeof UTILIZATION_PATHS[number]) ||
      !Number.isSafeInteger(value.quantity) || Number(value.quantity) < 1 ||
      !isText(value.location) || !(value.budget === null || (typeof value.budget === 'number' && Number.isFinite(value.budget) && value.budget >= 0)) ||
      !isCurrency(value.currency) || !isDate(value.startDate) || !isDate(value.endDate) ||
      value.endDate < value.startDate || !isText(value.notes) ||
      !isText(value.requesterName) || !isText(value.requesterEmail) || (!value.requesterEmail.includes('@') || !value.requesterEmail.split('@')[1]?.includes('.')) || !isText(value.createdAt)) return null

  if (Array.isArray(value.items) && (value.items.length < 1 || value.items.length > 20)) return null
  const items = Array.isArray(value.items)
    ? value.items.map(normalizeRequirementItem).filter((item): item is RequirementItem => item !== null)
    : undefined

  return {
    id: value.id,
    title: value.title,
    category: value.category as Requirement['category'],
    path: value.path as Requirement['path'],
    quantity: Number(value.quantity),
    ...(value.condition === undefined ? {} : { condition: value.condition as Requirement['condition'] }),
    location: value.location,
    budget: value.budget as number | null,
    currency: value.currency,
    startDate: value.startDate,
    endDate: value.endDate,
    notes: value.notes,
    requesterName: value.requesterName,
    requesterEmail: value.requesterEmail,
    createdAt: value.createdAt,
    ...(items ? { items } : {}),
  }
}

function normalizeRequest(value: unknown): AssetRequest | null {
  if (!isRecord(value) || !isText(value.id) || !isText(value.assetId) ||
      !isText(value.requirementId) || !Number.isSafeInteger(value.quantity) || Number(value.quantity) < 1 ||
      !isDate(value.startDate) || !isDate(value.endDate) || value.endDate < value.startDate ||
      !isText(value.message) || !['Pending', 'Approved', 'Declined', 'Cancelled'].includes(String(value.status)) ||
      !isText(value.createdAt)) return null

  return {
    id: value.id,
    assetId: value.assetId,
    requirementId: value.requirementId,
    ...(isText(value.requirementItemId) ? { requirementItemId: value.requirementItemId } : {}),
    quantity: Number(value.quantity),
    startDate: value.startDate,
    endDate: value.endDate,
    message: value.message,
    status: value.status as AssetRequest['status'],
    createdAt: value.createdAt,
  }
}

function normalizeBooking(value: unknown): Booking | null {
  if (!isRecord(value) || !isText(value.id) || !isText(value.requestId) ||
      !isText(value.assetId) || !isText(value.requirementId) ||
      !Number.isSafeInteger(value.quantity) || Number(value.quantity) < 1 ||
      !isDate(value.startDate) || !isDate(value.endDate) || value.endDate < value.startDate ||
      !['Upcoming', 'Active', 'Completed', 'Cancelled'].includes(String(value.status)) ||
      !isText(value.createdAt)) return null

  return {
    id: value.id,
    requestId: value.requestId,
    assetId: value.assetId,
    requirementId: value.requirementId,
    quantity: Number(value.quantity),
    startDate: value.startDate,
    endDate: value.endDate,
    status: value.status as Booking['status'],
    createdAt: value.createdAt,
  }
}

export function normalizeWorkspaceState(value: unknown): { state: AssetLoopState; discardedRecords: number } {
  const candidate = isRecord(value) && isRecord(value.state) ? value.state : value
  if (!isRecord(candidate)) return { state: EMPTY_STATE, discardedRecords: 0 }

  const arrays = ['assets', 'requirements', 'requests', 'bookings'] as const
  const rawCount = arrays.reduce((total, key) => total + (Array.isArray(candidate[key]) ? candidate[key].length : 0), 0)
  const assets = (Array.isArray(candidate.assets) ? candidate.assets : []).map(normalizeAsset).filter((item): item is AssetListing => item !== null)
  const requirements = (Array.isArray(candidate.requirements) ? candidate.requirements : []).map(normalizeRequirement).filter((item): item is Requirement => item !== null)
  const requests = (Array.isArray(candidate.requests) ? candidate.requests : []).map(normalizeRequest).filter((item): item is AssetRequest => item !== null)
  const bookings = (Array.isArray(candidate.bookings) ? candidate.bookings : []).map(normalizeBooking).filter((item): item is Booking => item !== null)
  const validCount = assets.length + requirements.length + requests.length + bookings.length

  return {
    state: { assets, requirements, requests, bookings },
    discardedRecords: Math.max(0, rawCount - validCount),
  }
}

let storageStatus: WorkspaceStorageStatus = 'ready'

function readState(): AssetLoopState {
  if (typeof window === 'undefined') return EMPTY_STATE

  try {
    const current = window.localStorage.getItem(STORAGE_KEY)
    if (current) {
      try {
        const parsed: unknown = JSON.parse(current)
        if (!isRecord(parsed) || parsed.schemaVersion !== SCHEMA_VERSION || !isRecord(parsed.state)) {
          storageStatus = 'corrupt'
          return EMPTY_STATE
        }
        const normalized = normalizeWorkspaceState(parsed.state)
        storageStatus = normalized.discardedRecords ? 'recovered' : 'ready'
        return normalized.state
      } catch {
        storageStatus = 'corrupt'
        return EMPTY_STATE
      }
    }

    const legacy = window.localStorage.getItem(LEGACY_STORAGE_KEY)
    if (!legacy) {
      storageStatus = 'ready'
      return EMPTY_STATE
    }

    let normalized: ReturnType<typeof normalizeWorkspaceState>
    try {
      normalized = normalizeWorkspaceState(JSON.parse(legacy))
    } catch {
      storageStatus = 'corrupt'
      return EMPTY_STATE
    }

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
        schemaVersion: SCHEMA_VERSION,
        migratedAt: new Date().toISOString(),
        state: normalized.state,
      }))
      window.localStorage.removeItem(LEGACY_STORAGE_KEY)
      storageStatus = normalized.discardedRecords ? 'recovered' : 'migrated'
    } catch {
      storageStatus = 'unavailable'
    }
    return normalized.state
  } catch {
    storageStatus = 'unavailable'
    return EMPTY_STATE
  }
}

let snapshot = readState()
let backendStatus: 'idle' | 'loading' | 'ready' | 'error' = 'idle'

function notify(): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(CHANGE_EVENT))
}

export function saveWorkspaceState(next: AssetLoopState): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
        schemaVersion: SCHEMA_VERSION,
        savedAt: new Date().toISOString(),
        state: next,
      }))
      storageStatus = 'ready'
    } catch {
      storageStatus = 'unavailable'
      notify()
      throw new Error('This browser could not save AssetLoop data. Export important records and check available browser storage.')
    }
  }
  snapshot = next
  notify()
}

export function updateWorkspaceState(updater: (current: AssetLoopState) => AssetLoopState): void {
  saveWorkspaceState(updater(snapshot))
}

export function exportWorkspaceData(): string {
  return JSON.stringify({
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    note: 'This export contains browser-cached workspace records only. It does not include server-only records or owner/requester access keys.',
    state: snapshot,
  }, null, 2)
}

export function clearWorkspaceData(): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(STORAGE_KEY)
      window.localStorage.removeItem(LEGACY_STORAGE_KEY)
      storageStatus = 'ready'
    } catch {
      storageStatus = 'unavailable'
      notify()
      throw new Error('Browser storage could not be cleared. Check browser storage permissions and try again.')
    }
  }
  snapshot = { ...EMPTY_STATE, assets: [] }
  notify()
}

function subscribe(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined
  const handleStorage = () => {
    snapshot = readState()
    callback()
  }
  window.addEventListener(CHANGE_EVENT, callback)
  window.addEventListener('storage', handleStorage)
  return () => {
    window.removeEventListener(CHANGE_EVENT, callback)
    window.removeEventListener('storage', handleStorage)
  }
}

export function useWorkspaceBackendStatus(): typeof backendStatus {
  return useSyncExternalStore(subscribe, () => backendStatus, () => 'idle')
}

export function useWorkspaceStorageStatus(): WorkspaceStorageStatus {
  return useSyncExternalStore(subscribe, () => storageStatus, () => 'ready')
}

export async function hydrateWorkspaceAssets(): Promise<void> {
  backendStatus = 'loading'
  notify()
  try {
    const sharedAssets = await fetchSharedAssets()
    const localDrafts = snapshot.assets.filter((asset) => asset.storageScope !== 'shared')
    saveWorkspaceState({ ...snapshot, assets: [...sharedAssets, ...localDrafts] })
    backendStatus = 'ready'
    notify()
  } catch (error) {
    backendStatus = 'error'
    notify()
    throw error
  }
}

export function useWorkspaceState(): AssetLoopState {
  return useSyncExternalStore(subscribe, () => snapshot, () => EMPTY_STATE)
}
