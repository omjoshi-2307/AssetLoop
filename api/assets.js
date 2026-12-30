import {
  getDatabase, sendJson, methodNotAllowed, readJsonBody, cleanString, enforceRateLimit,
  isEmail, isDate, isPositiveInteger, CATEGORIES, PATHS, CONDITIONS, toPublicAsset, createOwnerAccessKey,
} from './_lib/backend.js'

const PUBLIC_COLUMNS = 'id,title,description,category,path,quantity,available_quantity,condition,location,price,currency,price_unit,available_from,available_to,status,created_at'

export default async function handler(req, res) {
  try {
    if (req.method !== 'GET' && req.method !== 'POST') return methodNotAllowed(res, ['GET', 'POST'])
    const db = getDatabase()
    const rateLimit = req.method === 'GET'
      ? { scope: 'assets:get', limit: 120, windowSeconds: 60 }
      : { scope: 'assets:post', limit: 5, windowSeconds: 60 }
    if (!(await enforceRateLimit(req, res, rateLimit, db))) return

    if (req.method === 'GET') {
      const rawStartDate = req.query?.startDate
      const rawEndDate = req.query?.endDate
      const startDate = typeof rawStartDate === 'string' ? cleanString(rawStartDate, 10) : ''
      const endDate = typeof rawEndDate === 'string' ? cleanString(rawEndDate, 10) : ''

      if ((startDate && !isDate(startDate)) || (endDate && !isDate(endDate)) ||
          Boolean(startDate) !== Boolean(endDate) || (startDate && endDate < startDate)) {
        return sendJson(res, 400, { error: 'Provide a valid startDate and endDate range.' })
      }

      const { data, error } = await db.rpc('get_public_asset_listings', {
        p_start_date: startDate || null,
        p_end_date: endDate || null,
      })

      if (error) throw error
      return sendJson(res, 200, { data: (data || []).map(toPublicAsset) })
    }

    const body = readJsonBody(req)
    const title = cleanString(body.title, 120)
    const description = cleanString(body.description, 3000)
    const category = cleanString(body.category, 80)
    const path = cleanString(body.path, 10)
    const quantity = Number(body.quantity)
    const condition = cleanString(body.condition, 20)
    const location = cleanString(body.location, 160)
    const price = Number(body.price)
    const priceUnit = cleanString(body.priceUnit, 20) || (path === 'RENT' ? 'per_booking' : 'per_unit')
    const currency = cleanString(body.currency || 'INR', 3).toUpperCase()
    const availableFrom = body.availableFrom
    const availableTo = body.availableTo
    const contactName = cleanString(body.contactName, 120)
    const contactEmail = cleanString(body.contactEmail, 254)

    const validPriceUnit = path === 'RENT'
      ? ['per_day', 'per_week', 'per_30_days', 'per_booking'].includes(priceUnit)
      : priceUnit === 'per_unit'

    if (title.length < 3 || description.length < 1 || !CATEGORIES.includes(category) ||
        !PATHS.includes(path) || !isPositiveInteger(quantity) || !CONDITIONS.includes(condition) ||
        location.length < 2 || !Number.isFinite(price) || price < 0 ||
        (path === 'RENT' && price <= 0) || !validPriceUnit || !/^[A-Z]{3}$/.test(currency) ||
        !isDate(availableFrom) || !isDate(availableTo) || availableTo < availableFrom ||
        contactName.length < 2 || !isEmail(contactEmail)) {
      return sendJson(res, 400, { error: 'The asset listing contains invalid or incomplete fields.' })
    }

    const ownerAccess = createOwnerAccessKey()
    const { data, error } = await db
      .from('asset_listings')
      .insert({
        title, description, category, path, quantity, available_quantity: quantity,
        condition, location, price, currency, price_unit: priceUnit, available_from: availableFrom,
        available_to: availableTo, contact_name: contactName, contact_email: contactEmail,
        owner_access_token_hash: ownerAccess.hash,
      })
      .select(PUBLIC_COLUMNS)
      .single()

    if (error) throw error
    return sendJson(res, 201, {
      data: toPublicAsset(data),
      ownerAccessKey: ownerAccess.token,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to process the asset listing.'
    const status = message.includes('Request body') || message.includes('JSON') ? 400 : 500
    return sendJson(res, status, { error: status === 400 ? message : 'The asset listing could not be processed.' })
  }
}
