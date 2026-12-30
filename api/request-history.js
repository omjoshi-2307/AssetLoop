import {
  getDatabase, sendJson, methodNotAllowed, enforceRateLimit,
  verifyOwnerAccessKey, hashOwnerAccessKey,
} from './_lib/backend.js'

export function requesterToken(req) {
  const authorization = req.headers?.authorization || req.headers?.Authorization || ''
  const match = /^Bearer ([A-Za-z0-9_-]{40,})$/.exec(authorization)
  return match?.[1] || ''
}

export default async function handler(req, res) {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET'])

  try {
    if (!(await enforceRateLimit(req, res, {
      scope: 'request-history:get', limit: 20, windowSeconds: 60,
    }))) return
    const token = requesterToken(req)
    if (!token) return sendJson(res, 401, { error: 'A valid requester access key is required.' })

    const db = getDatabase()
    const tokenHash = hashOwnerAccessKey(token)
    const { data: requirements, error } = await db
      .from('requirements')
      .select('id,title,quantity,location,start_date,end_date,notes,created_at,requester_access_token_hash,requirement_items(id,label,category,path,quantity,condition,budget,currency),asset_requests(id,asset_id,requirement_item_id,quantity,start_date,end_date,message,status,created_at,asset_listings(title,path,price,currency,price_unit),bookings(id))')
      .eq('requester_access_token_hash', tokenHash)
      .limit(50)

    if (error) throw error
    const ownedRequirements = (requirements || []).filter((row) =>
      row.requester_access_token_hash &&
      verifyOwnerAccessKey(token, row.requester_access_token_hash)
    )
    if (!ownedRequirements.length) {
      return sendJson(res, 401, { error: 'The requester access key is invalid.' })
    }

    const data = ownedRequirements.map((row) => {
      const requests = row.asset_requests || []
      const items = (row.requirement_items || []).map((item) => {
        const itemRequests = requests.filter((request) => request.requirement_item_id === item.id)
        const approvedQuantity = itemRequests
          .filter((request) => request.status === 'approved')
          .reduce((sum, request) => sum + request.quantity, 0)
        return {
          id: item.id,
          label: item.label,
          category: item.category,
          path: item.path,
          requiredQuantity: item.quantity,
          approvedQuantity,
          remainingQuantity: Math.max(0, item.quantity - approvedQuantity),
          requests: itemRequests.map(serializeRequest),
        }
      })
      const legacyRequests = requests.filter((request) => !request.requirement_item_id)
      const legacyApproved = legacyRequests
        .filter((request) => request.status === 'approved')
        .reduce((sum, request) => sum + request.quantity, 0)

      return {
        id: row.id,
        title: row.title,
        location: row.location,
        startDate: row.start_date,
        endDate: row.end_date,
        notes: row.notes,
        createdAt: row.created_at,
        items,
        legacy: legacyRequests.length ? {
          requiredQuantity: row.quantity,
          approvedQuantity: legacyApproved,
          remainingQuantity: Math.max(0, row.quantity - legacyApproved),
          requests: legacyRequests.map(serializeRequest),
        } : null,
      }
    })

    return sendJson(res, 200, { data })
  } catch {
    return sendJson(res, 500, { error: 'Requester history could not be loaded.' })
  }
}

export function serializeRequest(row) {
  const booking = Array.isArray(row.bookings) ? row.bookings[0] : row.bookings
  return {
    id: row.id,
    assetId: row.asset_id,
    requirementItemId: row.requirement_item_id,
    quantity: row.quantity,
    startDate: row.start_date,
    endDate: row.end_date,
    message: row.message,
    status: row.status[0].toUpperCase() + row.status.slice(1),
    createdAt: row.created_at,
    asset: row.asset_listings ? {
      title: row.asset_listings.title,
      path: row.asset_listings.path,
      price: Number(row.asset_listings.price),
      currency: row.asset_listings.currency.trim(),
      priceUnit: row.asset_listings.price_unit || (row.asset_listings.path === 'RENT' ? 'per_booking' : 'per_unit'),
    } : null,
    bookingId: booking?.id ?? null,
  }
}
