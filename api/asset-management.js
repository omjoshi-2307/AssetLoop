import {
  getDatabase, sendJson, methodNotAllowed, readJsonBody, cleanString, enforceRateLimit,
  verifyOwnerAccessKey, hashOwnerAccessKey, createOwnerAccessKey,
  isDate, CATEGORIES, CONDITIONS,
} from './_lib/backend.js'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const STATUS = ['active', 'paused', 'closed']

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

function serializeEvent(row) {
  return {
    id: row.id,
    type: row.event_type,
    changedFields: row.changed_fields,
    createdAt: row.created_at,
  }
}

export default async function handler(req, res) {
  if (!['GET', 'PATCH'].includes(req.method)) return methodNotAllowed(res, ['GET', 'PATCH'])

  try {
    const db = getDatabase()
    const rateLimit = req.method === 'GET'
      ? { scope: 'asset-management:get', limit: 60, windowSeconds: 60 }
      : { scope: 'asset-management:patch', limit: 10, windowSeconds: 60 }
    if (!(await enforceRateLimit(req, res, rateLimit, db))) return

    const owner = await authorizeOwner(db, req)
    if (!owner) return sendJson(res, 401, { error: 'A valid owner access key is required.' })

    if (req.method === 'GET') {
      const [{ data: asset, error: assetError }, { data: events, error: eventsError }] = await Promise.all([
        db.from('asset_listings')
          .select('id,title,description,category,path,quantity,available_quantity,condition,location,price,currency,price_unit,available_from,available_to,status,created_at')
          .eq('id', owner.id).single(),
        db.from('asset_listing_events')
          .select('id,event_type,changed_fields,created_at')
          .eq('asset_id', owner.id)
          .order('created_at', { ascending: false })
          .limit(100),
      ])
      if (assetError) throw assetError
      if (eventsError) throw eventsError
      return sendJson(res, 200, {
        data: {
          id: asset.id,
          title: asset.title,
          description: asset.description,
          category: asset.category,
          path: asset.path,
          quantity: asset.quantity,
          availableQuantity: asset.available_quantity,
          condition: asset.condition,
          location: asset.location,
          price: Number(asset.price),
          currency: asset.currency.trim(),
          priceUnit: asset.price_unit || (asset.path === 'RENT' ? 'per_booking' : 'per_unit'),
          availableFrom: asset.available_from,
          availableTo: asset.available_to,
          status: asset.status,
          createdAt: asset.created_at,
        },
        history: (events || []).map(serializeEvent),
      })
    }

    const body = readJsonBody(req)
    const action = cleanString(body.action, 20)
    if (action === 'rotate-key') {
      const nextKey = createOwnerAccessKey()
      const { error } = await db.rpc('rotate_owner_asset_key', {
        p_asset_id: owner.id,
        p_expected_token_hash: owner.owner_access_token_hash,
        p_new_token_hash: nextKey.hash,
      })
      if (error) {
        if (error.code === 'P0001') return sendJson(res, 409, { error: error.message })
        throw error
      }
      return sendJson(res, 200, { ownerAccessKey: nextKey.token })
    }

    if (action !== 'update') {
      return sendJson(res, 400, { error: 'A supported listing-management action is required.' })
    }

    const title = cleanString(body.title, 120)
    const description = cleanString(body.description, 3000)
    const category = cleanString(body.category, 80)
    const condition = cleanString(body.condition, 20)
    const location = cleanString(body.location, 160)
    const price = Number(body.price)
    const currency = cleanString(body.currency, 3).toUpperCase()
    const priceUnit = cleanString(body.priceUnit, 20)
    const availableFrom = cleanString(body.availableFrom, 10)
    const availableTo = cleanString(body.availableTo, 10)
    const status = cleanString(body.status, 10)

    if (title.length < 3 || !description || !CATEGORIES.includes(category) ||
        !CONDITIONS.includes(condition) || location.length < 2 ||
        !Number.isFinite(price) || price < 0 || !/^[A-Z]{3}$/.test(currency) ||
        !isDate(availableFrom) || !isDate(availableTo) || availableTo < availableFrom ||
        !STATUS.includes(status) ||
        (owner.path === 'RENT' && !['per_day', 'per_week', 'per_30_days', 'per_booking'].includes(priceUnit)) ||
        (owner.path !== 'RENT' && priceUnit !== 'per_unit')) {
      return sendJson(res, 400, { error: 'The listing update contains invalid or incomplete fields.' })
    }

    const { data, error } = await db.rpc('update_owner_asset_listing', {
      p_asset_id: owner.id,
      p_expected_token_hash: owner.owner_access_token_hash,
      p_title: title,
      p_description: description,
      p_category: category,
      p_condition: condition,
      p_location: location,
      p_price: price,
      p_currency: currency,
      p_price_unit: priceUnit,
      p_available_from: availableFrom,
      p_available_to: availableTo,
      p_status: status,
    })
    if (error) {
      if (error.code === 'P0001') return sendJson(res, 409, { error: error.message })
      throw error
    }

    const row = Array.isArray(data) ? data[0] : data
    if (!row) return sendJson(res, 500, { error: 'The listing update returned no record.' })
    return sendJson(res, 200, {
      data: {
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
        priceUnit: row.price_unit || (row.path === 'RENT' ? 'per_booking' : 'per_unit'),
        availableFrom: row.available_from,
        availableTo: row.available_to,
        status: row.status,
        createdAt: row.created_at,
      },
    })
  } catch {
    return sendJson(res, 500, { error: 'The asset-management operation could not be completed.' })
  }
}
