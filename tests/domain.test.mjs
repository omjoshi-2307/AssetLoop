import test from 'node:test'
import assert from 'node:assert/strict'
import {
  getAvailableQuantity,
  matchRequirement,
  estimateAssetCost,
  rentalPeriodCount,
  overlaps,
  validateAsset,
  validateRequirement,
} from '../src/features/workspace/domain.ts'

const asset = {
  id: 'asset-1',
  title: 'Portable projector',
  description: 'HD projector',
  category: 'Computing equipment',
  path: 'RENT',
  quantity: 5,
  availableQuantity: 5,
  condition: 'Good',
  location: 'Pune',
  price: 500,
  currency: 'INR',
  availableFrom: '2026-12-01',
  availableTo: '2027-01-31',
  contactName: 'Demo Contact',
  contactEmail: 'owner@example.com',
  createdAt: '2026-12-01T00:00:00.000Z',
}

const requirement = {
  id: 'requirement-1',
  title: 'Projector for workshop',
  category: 'Computing equipment',
  path: 'RENT',
  quantity: 2,
  location: 'Pune',
  budget: 1200,
  currency: 'INR',
  startDate: '2026-12-15',
  endDate: '2026-12-17',
  notes: '',
  requesterName: 'Requester',
  requesterEmail: 'requester@example.com',
  createdAt: '2026-12-02T00:00:00.000Z',
}

test('date ranges overlap inclusively', () => {
  assert.equal(overlaps('2026-12-01', '2026-12-10', '2026-12-10', '2026-12-12'), true)
  assert.equal(overlaps('2026-12-01', '2026-12-09', '2026-12-10', '2026-12-12'), false)
})

test('asset validation rejects invalid quantities and email addresses', () => {
  const result = validateAsset({ ...asset, quantity: 0, contactEmail: 'not-an-email' })
  assert.equal(result.valid, false)
  assert.ok(result.errors.quantity)
  assert.ok(result.errors.contactEmail)
})

test('requirement validation rejects reversed date ranges', () => {
  const result = validateRequirement({ ...requirement, startDate: '2026-12-20', endDate: '2026-12-10' })
  assert.equal(result.valid, false)
  assert.ok(result.errors.endDate)
})

test('available quantity subtracts overlapping confirmed reservations', () => {
  const bookings = [{
    id: 'booking-1',
    requestId: 'request-1',
    assetId: asset.id,
    requirementId: requirement.id,
    quantity: 3,
    startDate: '2026-12-16',
    endDate: '2026-12-18',
    status: 'Upcoming',
    createdAt: '2026-12-02T00:00:00.000Z',
  }]
  assert.equal(getAvailableQuantity(asset, bookings, requirement.startDate, requirement.endDate), 2)
  assert.equal(getAvailableQuantity(asset, bookings, requirement.startDate, '2027-02-01'), 0)
})

test('shared listing availability uses the server-calculated date-range quantity', () => {
  const sharedAsset = { ...asset, storageScope: 'shared', availableQuantity: 1 }
  assert.equal(getAvailableQuantity(sharedAsset, [], requirement.startDate, requirement.endDate), 1)
})

test('SmartMatch ranks a listing that satisfies the full requirement', () => {
  const results = matchRequirement(requirement, { assets: [asset], requirements: [requirement], requests: [], bookings: [] })
  assert.equal(results.length, 1)
  assert.equal(results[0].score, 100)
  assert.ok(results[0].reasons.includes('Full requested quantity is available for these dates'))
})

test('SmartMatch keeps a supplier with partial stock eligible', () => {
  const partialSupplier = { ...asset, quantity: 4, availableQuantity: 4 }
  const largerRequirement = { ...requirement, quantity: 10, budget: null }
  const results = matchRequirement(largerRequirement, {
    assets: [partialSupplier],
    requirements: [largerRequirement],
    requests: [],
    bookings: [],
  })

  assert.equal(results.length, 1)
  assert.equal(results[0].availableQuantity, 4)
  assert.ok(results[0].warnings.some((warning) => warning.startsWith('Partial supply: 4 of 10')))
})

test('multi-item requirements can be matched independently by category and quantity', () => {
  const projector = { ...asset, id: 'asset-projector', category: 'Audio-visual equipment', title: 'HD projector' }
  const laptop = { ...asset, id: 'asset-laptop', category: 'Computing equipment', title: 'Business laptop' }
  const items = [
    { id: 'item-projector', label: 'Projector', category: 'Audio-visual equipment', path: 'RENT', quantity: 1, condition: 'Any', budget: 700, currency: 'INR' },
    { id: 'item-laptop', label: 'Laptop', category: 'Computing equipment', path: 'RENT', quantity: 2, condition: 'Good', budget: 1200, currency: 'INR' },
  ]
  const state = { assets: [projector, laptop], requirements: [], requests: [], bookings: [] }
  const projectorMatches = matchRequirement({ ...requirement, ...items[0] }, state)
  const laptopMatches = matchRequirement({ ...requirement, ...items[1] }, state)
  assert.equal(projectorMatches[0].asset.id, 'asset-projector')
  assert.equal(laptopMatches[0].asset.id, 'asset-laptop')
  assert.ok(projectorMatches.every((match) => match.asset.category === 'Audio-visual equipment'))
  assert.ok(laptopMatches.every((match) => match.asset.category === 'Computing equipment'))
  assert.ok(projectorMatches[0].reasons.includes('Category and utilization path match'))
  assert.ok(laptopMatches[0].reasons.includes('Category and utilization path match'))
  assert.equal(projectorMatches[0].availableQuantity, 5)
  assert.equal(laptopMatches[0].availableQuantity, 5)
})

test('SmartMatch flags a total budget shortfall', () => {
  const results = matchRequirement({ ...requirement, budget: 500 }, { assets: [asset], requirements: [], requests: [], bookings: [] })
  assert.ok(results[0].warnings.some((warning) => warning.startsWith('Estimated total')))
})

test('SmartMatch warns when asset condition is below the requested minimum', () => {
  const results = matchRequirement({ ...requirement, condition: 'New' }, { assets: [asset], requirements: [], requests: [], bookings: [] })
  assert.ok(results[0].warnings.includes('Condition is below the requested minimum'))
})

test('SmartMatch rejects currency mismatches before request submission', () => {
  const results = matchRequirement({ ...requirement, budget: null, currency: 'USD' }, { assets: [asset], requirements: [], requests: [], bookings: [] })
  assert.ok(results[0].warnings.some((warning) => warning.startsWith('Currency differs')))
})

test('rental pricing counts inclusive days and rounds weekly and 30-day periods up', () => {
  assert.equal(rentalPeriodCount('per_day', '2026-12-15', '2026-12-17'), 3)
  assert.equal(rentalPeriodCount('per_week', '2026-12-15', '2026-12-21'), 1)
  assert.equal(rentalPeriodCount('per_week', '2026-12-15', '2026-12-22'), 2)
  assert.equal(rentalPeriodCount('per_30_days', '2026-12-01', '2026-12-30'), 1)
  assert.equal(rentalPeriodCount('per_30_days', '2026-12-01', '2026-12-31'), 2)
})

test('SmartMatch calculates rental budget against the full inclusive rental period', () => {
  const daily = { ...asset, price: 500, priceUnit: 'per_day' }
  assert.equal(estimateAssetCost(daily, 2, '2026-12-15', '2026-12-17'), 3000)
  const weekly = { ...asset, price: 900, priceUnit: 'per_week' }
  assert.equal(estimateAssetCost(weekly, 2, '2026-12-15', '2026-12-22'), 3600)
})

test('SmartMatch retains ineligible suppliers and explains zero availability or budget mismatch', () => {
  const unavailable = { ...asset, availableFrom: '2027-01-01', availableTo: '2027-01-31', priceUnit: 'per_day' }
  const results = matchRequirement(requirement, {
    assets: [unavailable], requirements: [], requests: [], bookings: [],
  })
  assert.equal(results.length, 1)
  assert.equal(results[0].eligibility, 'ineligible')
  assert.ok(results[0].warnings.some((warning) => warning.includes('dates')))
})

test('zero-cost REUSE listings remain affordable when a budget is specified', () => {
  const freeReuse = { ...asset, path: 'REUSE', price: 0, priceUnit: 'per_unit' }
  const reuseRequirement = { ...requirement, path: 'REUSE', budget: 1000, quantity: 3 }
  const results = matchRequirement(reuseRequirement, {
    assets: [freeReuse], requirements: [], requests: [], bookings: [],
  })
  assert.equal(results[0].eligibility, 'eligible')
  assert.equal(results[0].maxAffordableQuantity, 3)
})
