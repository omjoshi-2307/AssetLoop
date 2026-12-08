import {
  getDatabase, sendJson, methodNotAllowed, readJsonBody, cleanString, enforceRateLimit,
  verifyOwnerAccessKey, hashOwnerAccessKey,
} from './_lib/backend.js'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const STATUS_LABELS = { upcoming: 'Upcoming', active: 'Active', completed: 'Completed', cancelled: 'Cancelled' }

function ownerToken(req) {
  const authorization = req.headers?.authorization || req.headers?.Authorization || ''
  const match = /^Bearer ([A-Za-z0-9_-]{40,})$/.exec(authorization)
  return match?.[1] || ''
}

async function authorizeOwner(db, req) {
  const token = ownerToken(req)
  if (!token) return null

  const { data, error } = await db
    .from('asset_listings')
    .select('id,owner_access_token_hash,path')
    .eq('owner_access_token_hash', hashOwnerAccessKey(token))
    .maybeSingle()

  if (error) throw error
  if (!data?.owner_access_token_hash ||
      !verifyOwnerAccessKey(token, data.owner_access_token_hash)) return null
  return data
}

function serializeBooking(row) {
  return {
    id: row.id,
    requestId: row.request_id,
    assetId: row.asset_id,
    requirementId: row.requirement_id,
    quantity: row.quantity,
    startDate: row.start_date,
    endDate: row.end_date,
    status: STATUS_LABELS[row.status] || row.status,
    createdAt: row.created_at,
    requester: row.requirements ? {
      requirementTitle: row.requirements.title,
      location: row.requirements.location,
      name: row.requirements.requester_name,
      email: row.requirements.requester_email,
    } : null,
  }
}

function rpcRow(data) {
  return Array.isArray(data) ? data[0] : data
}

export default async function handler(req, res) {
  if (!['GET', 'POST', 'PATCH'].includes(req.method)) return methodNotAllowed(res, ['GET', 'POST', 'PATCH'])

  try {
    const db = getDatabase()
    const rateLimit = req.method === 'GET'
      ? { scope: 'bookings:get', limit: 60, windowSeconds: 60 }
      : { scope: 'bookings:write', limit: 10, windowSeconds: 60 }
    if (!(await enforceRateLimit(req, res, rateLimit, db))) return
    const owner = await authorizeOwner(db, req)
    if (!owner) return sendJson(res, 401, { error: 'A valid owner access key is required.' })

    if (req.method === 'GET') {
      const { data, error } = await db
        .from('bookings')
        .select('id,request_id,asset_id,requirement_id,quantity,start_date,end_date,status,created_at,requirements(title,location,requester_name,requester_email)')
        .eq('asset_id', owner.id)
        .order('start_date', { ascending: true })
        .limit(100)

      if (error) throw error
      return sendJson(res, 200, { data: data.map(serializeBooking) })
    }

    if (req.method === 'POST') {
      if (owner.path !== 'RENT') {
        return sendJson(res, 409, { error: 'Booking creation is available only for rental listings.' })
      }
      const body = readJsonBody(req)
      const requestId = cleanString(body.requestId, 64)
      if (!UUID_PATTERN.test(requestId)) {
        return sendJson(res, 400, { error: 'A valid request ID is required.' })
      }

      const { data, error } = await db.rpc('create_booking_for_approved_request', {
        p_asset_id: owner.id,
        p_request_id: requestId,
      })
      if (error) {
        if (error.code === 'P0001' || error.code === '23505') {
          return sendJson(res, 409, { error: error.message || 'The booking could not be created.' })
        }
        throw error
      }
      const booking = rpcRow(data)
      if (!booking) return sendJson(res, 500, { error: 'The booking operation returned no record.' })
      return sendJson(res, 201, { data: serializeBooking(booking) })
    }

    if (req.method === 'PATCH') {
      const body = readJsonBody(req)
      const bookingId = cleanString(body.bookingId, 64)
      const nextStatus = cleanString(body.status, 16)
      if (!UUID_PATTERN.test(bookingId) || !['active', 'completed', 'cancelled'].includes(nextStatus)) {
        return sendJson(res, 400, { error: 'A valid booking ID and status are required.' })
      }

      const { data, error } = await db.rpc('update_owner_booking_status', {
        p_asset_id: owner.id,
        p_booking_id: bookingId,
        p_next_status: nextStatus,
      })
      if (error) {
        if (error.code === 'P0001') return sendJson(res, 409, { error: error.message })
        throw error
      }
      const booking = rpcRow(data)
      if (!booking) return sendJson(res, 500, { error: 'The booking update returned no record.' })
      return sendJson(res, 200, { data: serializeBooking(booking) })
    }

  } catch (error) {
    const message = error instanceof Error ? error.message : ''
    const status = message.includes('Request body') || message.includes('JSON') ? 400 : 500
    return sendJson(res, status, { error: status === 400 ? message : 'The booking operation could not be completed.' })
  }
}
