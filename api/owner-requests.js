import {
  getDatabase, sendJson, methodNotAllowed, readJsonBody, cleanString, enforceRateLimit,
  verifyOwnerAccessKey, hashOwnerAccessKey,
} from './_lib/backend.js'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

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

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') return methodNotAllowed(res, ['GET', 'POST'])

  try {
    const db = getDatabase()
    const rateLimit = req.method === 'GET'
      ? { scope: 'owner-requests:get', limit: 60, windowSeconds: 60 }
      : { scope: 'owner-requests:post', limit: 15, windowSeconds: 60 }
    if (!(await enforceRateLimit(req, res, rateLimit, db))) return

    if (req.method === 'GET') {
      const owner = await authorizeOwner(db, req)
      if (!owner) return sendJson(res, 401, { error: 'A valid owner access key is required.' })

      const { data, error } = await db
        .from('asset_requests')
        .select('id,asset_id,requirement_id,requirement_item_id,quantity,start_date,end_date,message,status,created_at,requirements(title,quantity,location,requester_name,requester_email,notes),requirement_items(label,quantity),bookings(id)')
        .eq('asset_id', owner.id)
        .order('created_at', { ascending: false })
        .limit(100)

      if (error) throw error

      const itemIds = [...new Set(data.map((row) => row.requirement_item_id).filter(Boolean))]
      const legacyRequirementIds = [...new Set(data.filter((row) => !row.requirement_item_id).map((row) => row.requirement_id))]
      const aggregateQueries = []
      if (itemIds.length) aggregateQueries.push(db.from('asset_requests')
        .select('requirement_item_id,quantity')
        .eq('status', 'approved')
        .in('requirement_item_id', itemIds))
      if (legacyRequirementIds.length) aggregateQueries.push(db.from('asset_requests')
        .select('requirement_id,quantity')
        .eq('status', 'approved')
        .is('requirement_item_id', null)
        .in('requirement_id', legacyRequirementIds))
      const aggregateResults = await Promise.all(aggregateQueries)
      const itemApproved = new Map()
      const legacyApproved = new Map()
      for (const result of aggregateResults) {
        if (result.error) throw result.error
        for (const approved of result.data || []) {
          if (approved.requirement_item_id) {
            itemApproved.set(approved.requirement_item_id, (itemApproved.get(approved.requirement_item_id) || 0) + approved.quantity)
          } else {
            legacyApproved.set(approved.requirement_id, (legacyApproved.get(approved.requirement_id) || 0) + approved.quantity)
          }
        }
      }

      return sendJson(res, 200, { data: data.map((row) => ({
        requiredQuantity: row.requirement_items?.quantity ?? row.requirements?.quantity ?? row.quantity,
        approvedQuantity: row.requirement_item_id
          ? (itemApproved.get(row.requirement_item_id) || 0)
          : (legacyApproved.get(row.requirement_id) || 0),
        remainingQuantity: Math.max(0, (row.requirement_items?.quantity ?? row.requirements?.quantity ?? row.quantity) -
          (row.requirement_item_id ? (itemApproved.get(row.requirement_item_id) || 0) : (legacyApproved.get(row.requirement_id) || 0))),
        id: row.id,
        assetId: row.asset_id,
        requirementId: row.requirement_id,
        ...(row.requirement_item_id ? { requirementItemId: row.requirement_item_id } : {}),
        quantity: row.quantity,
        startDate: row.start_date,
        endDate: row.end_date,
        message: row.message,
        status: row.status[0].toUpperCase() + row.status.slice(1),
        createdAt: row.created_at,
        bookingId: Array.isArray(row.bookings) ? row.bookings[0]?.id ?? null : row.bookings?.id ?? null,
        bookingEligible: owner.path === 'RENT' && !(Array.isArray(row.bookings) ? row.bookings[0]?.id : row.bookings?.id),
        requester: row.requirements ? {
          requirementTitle: row.requirements.title,
          itemLabel: row.requirement_items?.label ?? null,
          location: row.requirements.location,
          name: row.requirements.requester_name,
          email: row.requirements.requester_email,
          notes: row.requirements.notes,
        } : null,
      })) })
    }

    const body = readJsonBody(req)
    const requestId = cleanString(body.requestId, 64)
    const decision = cleanString(body.decision, 16)

    if (!UUID_PATTERN.test(requestId) || !['approve', 'decline'].includes(decision)) {
      return sendJson(res, 400, { error: 'A valid request ID and decision are required.' })
    }

    const owner = await authorizeOwner(db, req)
    if (!owner) return sendJson(res, 401, { error: 'A valid owner access key is required.' })

    let data
    let error
    if (decision === 'approve') {
      const result = await db.rpc('approve_asset_request', {
        p_asset_id: owner.id,
        p_request_id: requestId,
      })
      data = Array.isArray(result.data) ? result.data[0] : result.data
      error = result.error
    } else {
      const result = await db
        .from('asset_requests')
        .update({ status: 'declined' })
        .eq('id', requestId)
        .eq('asset_id', owner.id)
        .eq('status', 'pending')
        .select('id,asset_id,requirement_id,requirement_item_id,quantity,start_date,end_date,message,status,created_at')
        .maybeSingle()
      data = result.data
      error = result.error
    }

    if (error) {
      if (error.code === 'P0001') return sendJson(res, 409, { error: error.message })
      throw error
    }
    if (!data) {
      return sendJson(res, 409, { error: 'This request is no longer pending or does not belong to this listing.' })
    }

    return sendJson(res, 200, { data: {
      id: data.id,
      assetId: data.asset_id,
      requirementId: data.requirement_id,
      ...(data.requirement_item_id ? { requirementItemId: data.requirement_item_id } : {}),
      quantity: data.quantity,
      startDate: data.start_date,
      endDate: data.end_date,
      message: data.message,
      status: data.status[0].toUpperCase() + data.status.slice(1),
      createdAt: data.created_at,
    } })
  } catch {
    return sendJson(res, 500, { error: 'The owner request operation could not be completed.' })
  }
}
