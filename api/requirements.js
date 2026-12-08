import {
  getDatabase, sendJson, methodNotAllowed, readJsonBody, cleanString,
  isEmail, isDate, isPositiveInteger, CATEGORIES, PATHS, REQUIREMENT_CONDITIONS,
} from './_lib/backend.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST'])

  try {
    const body = readJsonBody(req)
    const title = cleanString(body.title, 120)
    const category = cleanString(body.category, 80)
    const path = cleanString(body.path, 10)
    const quantity = Number(body.quantity)
    const condition = cleanString(body.condition || 'Any', 20)
    const location = cleanString(body.location, 160)
    const budget = body.budget === null || body.budget === '' || body.budget === undefined ? null : Number(body.budget)
    const currency = cleanString(body.currency || 'INR', 3).toUpperCase()
    const startDate = body.startDate
    const endDate = body.endDate
    const notes = cleanString(body.notes || '', 3000)
    const requesterName = cleanString(body.requesterName, 120)
    const requesterEmail = cleanString(body.requesterEmail, 254)

    if (title.length < 3 || !CATEGORIES.includes(category) || !PATHS.includes(path) ||
        !isPositiveInteger(quantity) || !REQUIREMENT_CONDITIONS.includes(condition) ||
        location.length < 2 || (budget !== null && (!Number.isFinite(budget) || budget < 0)) ||
        !/^[A-Z]{3}$/.test(currency) || !isDate(startDate) || !isDate(endDate) ||
        endDate < startDate || requesterName.length < 2 || !isEmail(requesterEmail)) {
      return sendJson(res, 400, { error: 'The requirement contains invalid or incomplete fields.' })
    }

    const db = getDatabase()
    const { data, error } = await db
      .from('requirements')
      .insert({
        title, category, path, quantity, condition, location, budget, currency,
        start_date: startDate, end_date: endDate, notes,
        requester_name: requesterName, requester_email: requesterEmail,
      })
      .select('id,title,category,path,quantity,condition,location,budget,currency,start_date,end_date,notes,created_at')
      .single()

    if (error) throw error
    return sendJson(res, 201, { data: {
      id: data.id, title: data.title, category: data.category, path: data.path,
      quantity: data.quantity, condition: data.condition, location: data.location,
      budget: data.budget === null ? null : Number(data.budget), currency: data.currency.trim(),
      startDate: data.start_date, endDate: data.end_date, notes: data.notes,
      createdAt: data.created_at,
    } })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to submit the requirement.'
    const status = message.includes('Request body') || message.includes('JSON') ? 400 : 500
    return sendJson(res, status, { error: status === 400 ? message : 'The requirement could not be submitted.' })
  }
}
