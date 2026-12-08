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
    condition: row.condition,
    location: row.location,
    price: Number(row.price),
    currency: row.currency.trim(),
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
