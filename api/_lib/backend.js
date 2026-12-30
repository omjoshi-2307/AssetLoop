import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'

let client

export function getDatabase() {
  if (client) return client

  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
  const secretKey = process.env.SUPABASE_SECRET_KEY

  if (!url || !secretKey) {
    throw new Error('Server database configuration is missing.')
  }

  client = createClient(url, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  })

  return client
}

export function createOwnerAccessKey() {
  const token = randomBytes(32).toString('base64url')
  return { token, hash: hashOwnerAccessKey(token) }
}

export function hashOwnerAccessKey(token) {
  return createHash('sha256').update(token, 'utf8').digest('hex')
}

export function verifyOwnerAccessKey(token, storedHash) {
  if (typeof token !== 'string' || token.length < 40 ||
      typeof storedHash !== 'string' || !/^[a-f0-9]{64}$/.test(storedHash)) return false
  const supplied = Buffer.from(hashOwnerAccessKey(token), 'hex')
  const expected = Buffer.from(storedHash, 'hex')
  return timingSafeEqual(supplied, expected)
}

export function sendJson(res, status, payload) {
  res.status(status).setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(payload))
}

export function methodNotAllowed(res, allowed) {
  res.setHeader('Allow', allowed.join(', '))
  sendJson(res, 405, { error: 'Method not allowed.' })
}

export function readJsonBody(req) {
  const body = req.body
  if (body && typeof body === 'object' && !Buffer.isBuffer(body)) {
    if (Buffer.byteLength(JSON.stringify(body), 'utf8') > 20_000) {
      throw new Error('Request body is too large.')
    }
    return body
  }

  if (typeof body === 'string') {
    if (Buffer.byteLength(body, 'utf8') > 20_000) throw new Error('Request body is too large.')
    try {
      return JSON.parse(body)
    } catch {
      throw new Error('A valid JSON request body is required.')
    }
  }

  throw new Error('A valid JSON request body is required.')
}

export function cleanString(value, maxLength) {
  if (typeof value !== 'string') return ''
  return value.trim().slice(0, maxLength)
}

export function isEmail(value) {
  return typeof value === 'string' &&
    value.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

export function isDate(value) {
  return typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
}

export function isPositiveInteger(value) {
  return Number.isSafeInteger(value) && value > 0
}

export const CATEGORIES = [
  'Computing equipment',
  'Event equipment',
  'Office infrastructure',
  'Audio-visual equipment',
  'Tools and machinery',
  'Furniture',
  'Other',
]
export const PATHS = ['RENT', 'SELL', 'REUSE']
export const CONDITIONS = ['New', 'Good', 'Fair', 'Needs repair']
export const REQUIREMENT_CONDITIONS = ['Any', ...CONDITIONS]

export function toPublicAsset(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    path: row.path,
    quantity: row.quantity,
    availableQuantity: row.available_quantity,
    availableNowQuantity: row.available_now_quantity ?? row.available_quantity,
    condition: row.condition,
    location: row.location,
    price: Number(row.price),
    currency: row.currency.trim(),
    priceUnit: row.price_unit || (row.path === 'RENT' ? 'per_booking' : 'per_unit'),
    availableFrom: row.available_from,
    availableTo: row.available_to,
    contactName: '',
    contactEmail: '',
    createdAt: row.created_at,
    storageScope: 'shared',
  }
}

export function toPublicRequirement(row) {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    path: row.path,
    quantity: row.quantity,
    condition: row.condition,
    location: row.location,
    budget: row.budget === null ? null : Number(row.budget),
    currency: row.currency.trim(),
    startDate: row.start_date,
    endDate: row.end_date,
    notes: row.notes,
    requesterName: '',
    requesterEmail: '',
    createdAt: row.created_at,
  }
}

export function toPublicRequest(row) {
  return {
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
  }
}

export function getClientAddress(req) {
  const headers = req?.headers || {}
  const realIp = headers['x-real-ip'] || headers['X-Real-IP']
  const forwarded = headers['x-forwarded-for'] || headers['X-Forwarded-For']
  const candidate = typeof realIp === 'string'
    ? realIp
    : typeof forwarded === 'string'
      ? forwarded.split(',')[0]
      : ''
  return candidate.trim().slice(0, 128) || 'unknown'
}

export function createRateLimitKey(scope, address) {
  if (typeof scope !== 'string' || !/^[a-z0-9:_-]{1,64}$/.test(scope)) {
    throw new Error('A valid rate-limit scope is required.')
  }
  const source = typeof address === 'string' && address.trim() ? address.trim() : 'unknown'
  return createHash('sha256').update(`${scope}:${source}`, 'utf8').digest('hex')
}

export async function enforceRateLimit(req, res, {
  scope,
  limit,
  windowSeconds = 60,
}, database = getDatabase()) {
  const keyHash = createRateLimitKey(scope, getClientAddress(req))
  let result
  try {
    const response = await database.rpc('consume_api_rate_limit', {
      p_key_hash: keyHash,
      p_limit: limit,
      p_window_seconds: windowSeconds,
    })
    if (response.error) throw response.error
    result = Array.isArray(response.data) ? response.data[0] : response.data
    if (!result || typeof result.allowed !== 'boolean') throw new Error('Invalid rate-limit response.')
  } catch {
    sendJson(res, 503, { error: 'Rate limiting is temporarily unavailable. Please try again shortly.' })
    return false
  }

  const resetAt = Date.parse(result.reset_at)
  const retryAfter = Number.isFinite(resetAt)
    ? Math.max(1, Math.ceil((resetAt - Date.now()) / 1000))
    : windowSeconds
  const remaining = Math.max(0, Number(result.remaining) || 0)

  res.setHeader('RateLimit-Limit', String(limit))
  res.setHeader('RateLimit-Remaining', String(remaining))
  res.setHeader('RateLimit-Reset', String(retryAfter))

  if (!result.allowed) {
    res.setHeader('Retry-After', String(retryAfter))
    sendJson(res, 429, { error: 'Too many requests. Please wait before trying again.' })
    return false
  }

  return true
}
