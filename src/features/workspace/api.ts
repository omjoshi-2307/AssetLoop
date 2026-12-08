import type {
  AssetListing,
  AssetRequest,
  Booking,
  Requirement,
  RequirementItem,
} from './domain'

type ApiError = { error?: string }

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
  })

  const payload = await response.json() as T & ApiError
  if (!response.ok) {
    throw new Error(payload.error || 'The server could not complete this request.')
  }
  return payload
}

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

export async function createRequirementRecord(input: NewRequirement): Promise<Requirement> {
  const result = await request<{ data: Omit<Requirement, 'requesterName' | 'requesterEmail'> }>('/api/requirements', {
    method: 'POST',
    body: JSON.stringify(input),
  })
  return {
    ...result.data,
    requesterName: input.requesterName,
    requesterEmail: input.requesterEmail,
  }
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
