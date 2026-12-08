import {
  getDatabase, sendJson, methodNotAllowed, readJsonBody, cleanString,
  isEmail, isDate, isPositiveInteger, CATEGORIES, PATHS, REQUIREMENT_CONDITIONS,
  createOwnerAccessKey, enforceRateLimit,
} from './_lib/backend.js'

const MAX_ITEMS = 20

export default async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST'])

  try {
    if (!(await enforceRateLimit(req, res, {
      scope: 'requirements:post', limit: 5, windowSeconds: 60,
    }))) return
    const body = readJsonBody(req)
    const title = cleanString(body.title, 120)
    const location = cleanString(body.location, 160)
    const currency = cleanString(body.currency || 'INR', 3).toUpperCase()
    const startDate = body.startDate
    const endDate = body.endDate
    const notes = cleanString(body.notes || '', 3000)
    const requesterName = cleanString(body.requesterName, 120)
    const requesterEmail = cleanString(body.requesterEmail, 254)

    const rawItems = Array.isArray(body.items) ? body.items : [{
      label: title,
      category: body.category,
      path: body.path,
      quantity: body.quantity,
      condition: body.condition || 'Any',
      budget: body.budget,
      currency,
    }]

    if (title.length < 3 || location.length < 2 || !/^[A-Z]{3}$/.test(currency) ||
        !isDate(startDate) || !isDate(endDate) || endDate < startDate ||
        requesterName.length < 2 || !isEmail(requesterEmail) ||
        rawItems.length < 1 || rawItems.length > MAX_ITEMS) {
      return sendJson(res, 400, { error: 'The requirement contains invalid or incomplete fields.' })
    }

    const items = rawItems.map((raw) => {
      const label = cleanString(raw?.label, 120)
      const category = cleanString(raw?.category, 80)
      const path = cleanString(raw?.path, 10)
      const quantity = Number(raw?.quantity)
      const condition = cleanString(raw?.condition || 'Any', 20)
      const budget = raw?.budget === null || raw?.budget === '' || raw?.budget === undefined ? null : Number(raw.budget)
      const itemCurrency = cleanString(raw?.currency || currency, 3).toUpperCase()
      return { label, category, path, quantity, condition, budget, currency: itemCurrency }
    })

    const invalidItem = items.some((item) =>
      item.label.length < 2 || !CATEGORIES.includes(item.category) ||
      !PATHS.includes(item.path) || !isPositiveInteger(item.quantity) ||
      !REQUIREMENT_CONDITIONS.includes(item.condition) ||
      (item.budget !== null && (!Number.isFinite(item.budget) || item.budget < 0)) ||
      !/^[A-Z]{3}$/.test(item.currency)
    )
    if (invalidItem) {
      return sendJson(res, 400, { error: 'Each item needs a valid name, category, utilization path, quantity, condition and budget.' })
    }

    const first = items[0]
    const requirementPayload = {
      title, category: first.category, path: first.path, quantity: first.quantity,
      condition: first.condition, location, budget: first.budget, currency: first.currency,
      startDate, endDate, notes, requesterName, requesterEmail,
    }

    const requesterAccess = createOwnerAccessKey()
    const db = getDatabase()
    let result = await db.rpc('create_requirement_with_items', {
      p_requirement: requirementPayload,
      p_items: items,
      p_requester_access_token_hash: requesterAccess.hash,
    })
    let requesterAccessKey = requesterAccess.token

    // Keep requirement submission available while the additive requester-history
    // migration is pending on a deployment. This fallback creates no access key.
    if (result.error?.code === 'PGRST202') {
      result = await db.rpc('create_requirement_with_items', {
        p_requirement: requirementPayload,
        p_items: items,
      })
      requesterAccessKey = null
    }

    if (result.error) throw result.error
    return sendJson(res, 201, { data: result.data, requesterAccessKey })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to submit the requirement.'
    const status = message.includes('Request body') || message.includes('JSON') ? 400 : 500
    return sendJson(res, status, { error: status === 400 ? message : 'The requirement could not be submitted.' })
  }
}
