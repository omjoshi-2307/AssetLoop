import {
  getDatabase, sendJson, methodNotAllowed, readJsonBody, cleanString,
  isDate, isPositiveInteger, toPublicRequest,
} from './_lib/backend.js'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export default async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST'])

  try {
    const body = readJsonBody(req)
    const assetId = body.assetId
    const requirementId = body.requirementId
    const quantity = Number(body.quantity)
    const startDate = body.startDate
    const endDate = body.endDate
    const message = cleanString(body.message || '', 3000)

    if (typeof assetId !== 'string' || !UUID_PATTERN.test(assetId) ||
        typeof requirementId !== 'string' || !UUID_PATTERN.test(requirementId) ||
        !isPositiveInteger(quantity) || !isDate(startDate) || !isDate(endDate) ||
        endDate < startDate) {
      return sendJson(res, 400, { error: 'The request contains invalid or incomplete fields.' })
    }

    const db = getDatabase()
    const [assetResult, requirementResult] = await Promise.all([
      db.from('asset_listings')
        .select('id,path,category,quantity,available_quantity,condition,price,currency,status,available_from,available_to')
        .eq('id', assetId).maybeSingle(),
      db.from('requirements')
        .select('id,path,category,quantity,condition,budget,currency,start_date,end_date')
        .eq('id', requirementId).maybeSingle(),
    ])

    if (assetResult.error || requirementResult.error) throw assetResult.error || requirementResult.error
    const asset = assetResult.data
    const requirement = requirementResult.data

    if (!asset || !requirement) return sendJson(res, 404, { error: 'The selected listing or requirement was not found.' })

    const conditionRank = { 'Needs repair': 0, Fair: 1, Good: 2, New: 3 }
    const meetsCondition = requirement.condition === 'Any' ||
      conditionRank[asset.condition] >= conditionRank[requirement.condition]
    const totalCost = Number(asset.price) * quantity
    const withinBudget = requirement.budget === null ||
      (asset.currency.trim() === requirement.currency.trim() && totalCost <= Number(requirement.budget))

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

    if (asset.status !== 'active' || asset.path !== requirement.path ||
        asset.category !== requirement.category || quantity !== requirement.quantity ||
        quantity > availableQuantity || !meetsCondition || !withinBudget ||
        asset.currency.trim() !== requirement.currency.trim() ||
        startDate !== requirement.start_date || endDate !== requirement.end_date ||
        startDate < asset.available_from || endDate > asset.available_to) {
      return sendJson(res, 409, { error: 'The listing no longer satisfies this requirement for the selected dates.' })
    }

    const { data, error } = await db
      .from('asset_requests')
      .insert({
        asset_id: assetId, requirement_id: requirementId, quantity,
        start_date: startDate, end_date: endDate, message, status: 'pending',
      })
      .select('id,asset_id,requirement_id,quantity,start_date,end_date,message,status,created_at')
      .single()

    if (error) {
      if (error.code === '23505') return sendJson(res, 409, { error: 'A request already exists for this listing and requirement.' })
      throw error
    }

    return sendJson(res, 201, { data: toPublicRequest(data) })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to submit the request.'
    const status = message.includes('Request body') || message.includes('JSON') ? 400 : 500
    return sendJson(res, status, { error: status === 400 ? message : 'The request could not be submitted.' })
  }
}
