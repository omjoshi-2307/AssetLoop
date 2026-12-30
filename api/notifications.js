import {
  getDatabase, sendJson, methodNotAllowed, readJsonBody, cleanString, enforceRateLimit,
  verifyOwnerAccessKey, hashOwnerAccessKey,
} from './_lib/backend.js'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function bearerToken(req) {
  const authorization = req.headers?.authorization || req.headers?.Authorization || ''
  const match = /^Bearer ([A-Za-z0-9_-]{40,})$/.exec(authorization)
  return match?.[1] || ''
}

async function authorizeNotificationScope(db, token) {
  if (!token) return null
  const hash = hashOwnerAccessKey(token)
  const [ownerResult, requesterResult] = await Promise.all([
    db.from('asset_listings').select('id,owner_access_token_hash')
      .eq('owner_access_token_hash', hash).maybeSingle(),
    db.from('requirements').select('id,requester_access_token_hash')
      .eq('requester_access_token_hash', hash).maybeSingle(),
  ])
  if (ownerResult.error || requesterResult.error) throw ownerResult.error || requesterResult.error

  if (ownerResult.data?.owner_access_token_hash &&
      verifyOwnerAccessKey(token, ownerResult.data.owner_access_token_hash)) {
    return { type: 'owner', id: ownerResult.data.id }
  }
  if (requesterResult.data?.requester_access_token_hash &&
      verifyOwnerAccessKey(token, requesterResult.data.requester_access_token_hash)) {
    return { type: 'requester', id: requesterResult.data.id }
  }
  return null
}

function serialize(row) {
  return {
    id: row.id,
    type: row.event_type,
    title: row.title,
    message: row.message,
    createdAt: row.created_at,
    readAt: row.read_at,
    requestId: row.request_id,
    bookingId: row.booking_id,
  }
}

export default async function handler(req, res) {
  if (!['GET', 'PATCH'].includes(req.method)) return methodNotAllowed(res, ['GET', 'PATCH'])

  try {
    const db = getDatabase()
    if (!(await enforceRateLimit(req, res, {
      scope: req.method === 'GET' ? 'notifications:get' : 'notifications:patch',
      limit: req.method === 'GET' ? 30 : 30,
      windowSeconds: 60,
    }, db))) return

    const scope = await authorizeNotificationScope(db, bearerToken(req))
    if (!scope) return sendJson(res, 401, { error: 'A valid listing owner or requester access key is required.' })

    if (req.method === 'GET') {
      let query = db.from('notification_events')
        .select('id,event_type,title,message,created_at,read_at,request_id,booking_id')
        .eq('recipient_type', scope.type)
        .order('created_at', { ascending: false })
        .limit(100)
      query = scope.type === 'owner'
        ? query.eq('asset_id', scope.id)
        : query.eq('requirement_id', scope.id)
      const { data, error } = await query
      if (error) throw error
      return sendJson(res, 200, { data: (data || []).map(serialize) })
    }

    const body = readJsonBody(req)
    const notificationId = cleanString(body.notificationId, 64)
    if (!UUID_PATTERN.test(notificationId)) {
      return sendJson(res, 400, { error: 'A valid notification ID is required.' })
    }

    let query = db.from('notification_events')
      .update({ read_at: new Date().toISOString() })
      .eq('id', notificationId)
      .eq('recipient_type', scope.type)
    query = scope.type === 'owner'
      ? query.eq('asset_id', scope.id)
      : query.eq('requirement_id', scope.id)
    const { data, error } = await query
      .select('id,event_type,title,message,created_at,read_at,request_id,booking_id')
      .maybeSingle()
    if (error) throw error
    if (!data) return sendJson(res, 404, { error: 'The notification was not found in this access scope.' })
    return sendJson(res, 200, { data: serialize(data) })
  } catch {
    return sendJson(res, 500, { error: 'Notifications could not be loaded or updated.' })
  }
}
