import type {
  AssetListing,
  AssetRequest,
  Booking,
  Requirement,
  RequirementItem,
} from './domain'

export async function parseApiResponse<T>(response: Response): Promise<T> {
  const raw = await response.text()
  let payload: unknown = null

  if (raw.trim()) {
    try {
      payload = JSON.parse(raw) as unknown
    } catch {
      if (response.ok) throw new Error('The server returned an unreadable response.')
    }
  }

  if (!response.ok) {
    const message = typeof payload === 'object' && payload !== null && 'error' in payload &&
      typeof payload.error === 'string'
      ? payload.error
      : 'The server could not complete this request.'
    throw new Error(message)
  }

  if (payload === null) throw new Error('The server returned an empty response.')
  return payload as T
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, {
      ...init,
      headers: {
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...init?.headers,
      },
    })
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('The request was cancelled before the server responded.', { cause: error })
    }
    throw new Error('The server could not be reached. Check your connection and try again.', { cause: error })
  }

  return parseApiResponse<T>(response)
}

export type AssetPriceUnit = 'per_day' | 'per_week' | 'per_30_days' | 'per_booking' | 'per_unit'

export type NewAsset = Omit<AssetListing, 'id' | 'availableQuantity' | 'createdAt' | 'storageScope'>
export interface OwnerRequest extends AssetRequest {
  requester: { requirementTitle: string; itemLabel: string | null; location: string; name: string; email: string; notes: string } | null
  bookingId: string | null
  bookingEligible: boolean
  requiredQuantity: number
  approvedQuantity: number
  remainingQuantity: number
}
export interface OwnerBooking extends Booking { requester: { requirementTitle: string; location: string; name: string; email: string } | null }
export type NewRequirement = Omit<Requirement, 'id' | 'createdAt' | 'items'> & { items: Array<Omit<RequirementItem, 'id'>> }
export type NewAssetRequest = Omit<AssetRequest, 'id' | 'status' | 'createdAt'>

export interface RequesterHistoryRequest {
  id: string
  assetId: string
  requirementItemId: string | null
  quantity: number
  startDate: string
  endDate: string
  message: string
  status: string
  createdAt: string
  asset: { title: string; path: string; price: number; currency: string; priceUnit: AssetPriceUnit } | null
  bookingId: string | null
}
export interface RequesterHistoryItem {
  id: string
  label: string
  category: string
  path: string
  requiredQuantity: number
  approvedQuantity: number
  remainingQuantity: number
  requests: RequesterHistoryRequest[]
}
export interface RequesterHistory {
  id: string
  title: string
  location: string
  startDate: string
  endDate: string
  notes: string
  createdAt: string
  items: RequesterHistoryItem[]
  legacy: { requiredQuantity: number; approvedQuantity: number; remainingQuantity: number; requests: RequesterHistoryRequest[] } | null
}

export async function fetchSharedAssets(startDate?: string, endDate?: string): Promise<AssetListing[]> {
  const params = new URLSearchParams()
  if (startDate && endDate) {
    params.set('startDate', startDate)
    params.set('endDate', endDate)
  }
  const query = params.size ? `?${params.toString()}` : ''
  const result = await request<{ data: AssetListing[] }>(`/api/assets${query}`)
  return result.data
}

export async function createAssetListing(input: NewAsset): Promise<{ asset: AssetListing; ownerAccessKey: string }> {
  const result = await request<{ data: AssetListing; ownerAccessKey: string }>('/api/assets', {
    method: 'POST',
    body: JSON.stringify(input),
  })
  return {
    asset: { ...result.data, contactName: input.contactName, contactEmail: input.contactEmail, storageScope: 'shared' },
    ownerAccessKey: result.ownerAccessKey,
  }
}

export async function createRequirementRecord(input: NewRequirement): Promise<{ requirement: Requirement; requesterAccessKey: string | null }> {
  const result = await request<{
    data: Omit<Requirement, 'requesterName' | 'requesterEmail'>
    requesterAccessKey?: string | null
  }>('/api/requirements', {
    method: 'POST',
    body: JSON.stringify(input),
  })
  return {
    requirement: {
      ...result.data,
      requesterName: input.requesterName,
      requesterEmail: input.requesterEmail,
    },
    requesterAccessKey: result.requesterAccessKey ?? null,
  }
}

export async function fetchRequesterHistory(requesterAccessKey: string): Promise<RequesterHistory[]> {
  const result = await request<{ data: RequesterHistory[] }>('/api/request-history', {
    headers: { Authorization: `Bearer ${requesterAccessKey}` },
  })
  return result.data
}

export async function createAssetRequest(input: NewAssetRequest): Promise<AssetRequest> {
  const result = await request<{ data: AssetRequest }>('/api/requests', {
    method: 'POST',
    body: JSON.stringify(input),
  })
  return result.data
}

export async function fetchOwnerRequests(ownerAccessKey: string): Promise<OwnerRequest[]> {
  const result = await request<{ data: OwnerRequest[] }>('/api/owner-requests', {
    headers: { Authorization: `Bearer ${ownerAccessKey}` },
  })
  return result.data
}

export async function decideOwnerRequest(ownerAccessKey: string, requestId: string, decision: 'approve' | 'decline'): Promise<AssetRequest> {
  const result = await request<{ data: AssetRequest }>('/api/owner-requests', {
    method: 'POST',
    headers: { Authorization: `Bearer ${ownerAccessKey}` },
    body: JSON.stringify({ requestId, decision }),
  })
  return result.data
}

export async function createOwnerBooking(ownerAccessKey: string, requestId: string): Promise<OwnerBooking> {
  const result = await request<{ data: OwnerBooking }>('/api/bookings', {
    method: 'POST',
    headers: { Authorization: `Bearer ${ownerAccessKey}` },
    body: JSON.stringify({ requestId }),
  })
  return result.data
}

export async function fetchOwnerBookings(ownerAccessKey: string): Promise<OwnerBooking[]> {
  const result = await request<{ data: OwnerBooking[] }>('/api/bookings', {
    headers: { Authorization: `Bearer ${ownerAccessKey}` },
  })
  return result.data
}

export async function updateOwnerBooking(ownerAccessKey: string, bookingId: string, status: 'active' | 'completed' | 'cancelled'): Promise<OwnerBooking> {
  const result = await request<{ data: OwnerBooking }>('/api/bookings', {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${ownerAccessKey}` },
    body: JSON.stringify({ bookingId, status }),
  })
  return result.data
}

export interface ManagedAsset {
  id: string
  title: string
  description: string
  category: string
  path: string
  quantity: number
  availableQuantity: number
  condition: string
  location: string
  price: number
  currency: string
  priceUnit: AssetPriceUnit
  availableFrom: string
  availableTo: string
  status: 'active' | 'paused' | 'closed'
  createdAt: string
}

export interface AssetListingEvent {
  id: string
  type: string
  changedFields: string[]
  createdAt: string
}

export async function fetchManagedAsset(ownerAccessKey: string): Promise<{ asset: ManagedAsset; history: AssetListingEvent[] }> {
  const result = await request<{ data: ManagedAsset; history: AssetListingEvent[] }>('/api/asset-management', {
    headers: { Authorization: `Bearer ${ownerAccessKey}` },
  })
  return { asset: result.data, history: result.history }
}

export type UpdateManagedAsset = Pick<ManagedAsset,
  'title' | 'description' | 'category' | 'condition' | 'location' |
  'price' | 'currency' | 'priceUnit' | 'availableFrom' | 'availableTo' | 'status'
>

export async function updateManagedAsset(ownerAccessKey: string, input: UpdateManagedAsset): Promise<ManagedAsset> {
  const result = await request<{ data: ManagedAsset }>('/api/asset-management', {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${ownerAccessKey}` },
    body: JSON.stringify({ action: 'update', ...input }),
  })
  return result.data
}

export async function rotateManagedAssetKey(ownerAccessKey: string): Promise<string> {
  const result = await request<{ ownerAccessKey: string }>('/api/asset-management', {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${ownerAccessKey}` },
    body: JSON.stringify({ action: 'rotate-key' }),
  })
  return result.ownerAccessKey
}

export interface NotificationRecord {
  id: string
  type: string
  title: string
  message: string
  createdAt: string
  readAt: string | null
  requestId: string | null
  bookingId: string | null
}

export async function fetchNotifications(accessKey: string): Promise<NotificationRecord[]> {
  const result = await request<{ data: NotificationRecord[] }>('/api/notifications', {
    headers: { Authorization: `Bearer ${accessKey}` },
  })
  return result.data
}

export async function markNotificationRead(accessKey: string, notificationId: string): Promise<NotificationRecord> {
  const result = await request<{ data: NotificationRecord }>('/api/notifications', {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${accessKey}` },
    body: JSON.stringify({ notificationId }),
  })
  return result.data
}
