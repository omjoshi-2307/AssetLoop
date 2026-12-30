import {
  getDatabase, sendJson, methodNotAllowed, readJsonBody, cleanString, enforceRateLimit,
  isDate, isPositiveInteger, toPublicRequest,
} from './_lib/backend.js'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export default async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST'])

  try {
    if (!(await enforceRateLimit(req, res, {
      scope: 'requests:post', limit: 15, windowSeconds: 60,
    }))) return
    const body = readJsonBody(req)
    const assetId = body.assetId
    const requirementId = body.requirementId
    const requirementItemId = body.requirementItemId ?? null
    const quantity = Number(body.quantity)
    const startDate = body.startDate
    const endDate = body.endDate
    const message = cleanString(body.message || '', 3000)

    if (typeof assetId !== 'string' || !UUID_PATTERN.test(assetId) ||
        typeof requirementId !== 'string' || !UUID_PATTERN.test(requirementId) ||
        (requirementItemId !== null && (typeof requirementItemId !== 'string' || !UUID_PATTERN.test(requirementItemId))) ||
        !isPositiveInteger(quantity) || !isDate(startDate) || !isDate(endDate) ||
        endDate < startDate) {
      return sendJson(res, 400, { error: 'The request contains invalid or incomplete fields.' })
    }

    const db = getDatabase()
    const [assetResult, requirementResult, itemResult] = await Promise.all([
      db.from('asset_listings')
        .select('id,path,category,quantity,available_quantity,condition,price,currency,price_unit,status,available_from,available_to')
        .eq('id', assetId).maybeSingle(),
      db.from('requirements')
        .select('id,title,path,category,quantity,condition,location,budget,currency,start_date,end_date')
        .eq('id', requirementId).maybeSingle(),
      requirementItemId
        ? db.from('requirement_items')
          .select('id,requirement_id,label,category,path,quantity,condition,budget,currency')
          .eq('id', requirementItemId).maybeSingle()
        : Promise.resolve({ data: null, error: null }),
    ])

    if (assetResult.error || requirementResult.error || itemResult.error) {
      throw assetResult.error || requirementResult.error || itemResult.error
    }

    const asset = assetResult.data
    const requirement = requirementResult.data
    const item = itemResult.data

    if (!asset || !requirement) return sendJson(res, 404, { error: 'The selected listing or requirement was not found.' })
    if (requirementItemId && (!item || item.requirement_id !== requirementId)) {
      return sendJson(res, 404, { error: 'The selected requirement item was not found.' })
    }

    const target = item || requirement
    const conditionRank = { 'Needs repair': 0, Fair: 1, Good: 2, New: 3 }
    const meetsCondition = target.condition === 'Any' ||
      conditionRank[asset.condition] >= conditionRank[target.condition]
    const durationDays = (Date.parse(`${endDate}T00:00:00Z`) - Date.parse(`${startDate}T00:00:00Z`)) / 86_400_000 + 1
    const pricePeriods = asset.path !== 'RENT' || asset.price_unit === 'per_unit'
      ? 1
      : asset.price_unit === 'per_day' ? durationDays
        : asset.price_unit === 'per_week' ? Math.ceil(durationDays / 7)
          : asset.price_unit === 'per_30_days' ? Math.ceil(durationDays / 30) : 1
    const totalCost = Number(asset.price) * quantity * pricePeriods
    const withinBudget = target.budget === null ||
      (asset.currency.trim() === target.currency.trim() && totalCost <= Number(target.budget))

    let availableQuantity = asset.available_quantity
    if (asset.path === 'RENT') {
      const { data, error } = await db.rpc('calculate_asset_available_quantity', {
        p_asset_id: assetId,
        p_start_date: startDate,
        p_end_date: endDate,
      })
      if (error) throw error
      availableQuantity = Number(data) || 0
    }

    if (asset.status !== 'active' || asset.path !== target.path ||
        asset.category !== target.category || quantity > target.quantity ||
        quantity > availableQuantity || !meetsCondition || !withinBudget ||
        asset.currency.trim() !== target.currency.trim() ||
        startDate !== requirement.start_date || endDate !== requirement.end_date ||
        startDate < asset.available_from || endDate > asset.available_to) {
      return sendJson(res, 409, { error: 'The listing no longer satisfies this requirement item for the selected dates.' })
    }

    const { data, error } = await db
      .from('asset_requests')
      .insert({
        asset_id: assetId, requirement_id: requirementId,
        requirement_item_id: requirementItemId,
        quantity, start_date: startDate, end_date: endDate, message, status: 'pending',
      })
      .select('id,asset_id,requirement_id,requirement_item_id,quantity,start_date,end_date,message,status,created_at')
      .single()

    if (error) {
      if (error.code === '23505') return sendJson(res, 409, { error: 'A request for this listing and requirement item already exists.' })
      throw error
    }

    return sendJson(res, 201, { data: toPublicRequest(data) })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to submit the request.'
    const status = message.includes('Request body') || message.includes('JSON') ? 400 : 500
    return sendJson(res, status, { error: status === 400 ? message : 'The request could not be submitted.' })
  }
}
