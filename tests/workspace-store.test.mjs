import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeWorkspaceState } from '../src/features/workspace/store.ts'

const legacyAsset = {
  id: 'asset-legacy',
  title: 'Legacy projector',
  description: 'A cached listing',
  category: 'Computing equipment',
  path: 'RENT',
  quantity: 4,
  availableQuantity: 3,
  condition: 'Good',
  location: 'Pune',
  price: 450,
  currency: 'INR',
  availableFrom: '2026-12-01',
  availableTo: '2027-01-31',
  contactName: '',
  contactEmail: '',
  createdAt: '2026-12-01T00:00:00.000Z',
}

test('legacy cached rental listings receive a safe per-booking price-unit default', () => {
  const result = normalizeWorkspaceState({
    assets: [legacyAsset],
    requirements: [],
    requests: [],
    bookings: [],
  })

  assert.equal(result.state.assets.length, 1)
  assert.equal(result.state.assets[0].priceUnit, 'per_booking')
  assert.equal(result.state.assets[0].storageScope, 'local')
  assert.equal(result.discardedRecords, 0)
})

test('invalid cached records are skipped instead of being trusted', () => {
  const result = normalizeWorkspaceState({
    assets: [legacyAsset, { ...legacyAsset, id: '', quantity: -4 }],
    requirements: [{ id: 'broken', title: 'x' }],
    requests: [{ id: 'broken' }],
    bookings: [],
  })

  assert.equal(result.state.assets.length, 1)
  assert.equal(result.state.requirements.length, 0)
  assert.equal(result.state.requests.length, 0)
  assert.equal(result.discardedRecords, 3)
})

test('legacy SELL and REUSE records normalize to one-time per-unit pricing', () => {
  const result = normalizeWorkspaceState({
    assets: [{ ...legacyAsset, id: 'asset-sell', path: 'SELL' }],
    requirements: [],
    requests: [],
    bookings: [],
  })

  assert.equal(result.state.assets[0].priceUnit, 'per_unit')
})
