import test from 'node:test'
import assert from 'node:assert/strict'
import {
  cleanString,
  createOwnerAccessKey,
  hashOwnerAccessKey,
  verifyOwnerAccessKey,
  isDate,
  isEmail,
  isPositiveInteger,
  readJsonBody,
  toPublicAsset,
} from '../api/_lib/backend.js'

test('date validation rejects impossible calendar dates', () => {
  assert.equal(isDate('2028-02-29'), true)
  assert.equal(isDate('2027-02-29'), false)
  assert.equal(isDate('2027-13-01'), false)
  assert.equal(isDate('01-02-2027'), false)
})

test('positive integer validation rejects fractions and unsafe values', () => {
  assert.equal(isPositiveInteger(1), true)
  assert.equal(isPositiveInteger(0), false)
  assert.equal(isPositiveInteger(-2), false)
  assert.equal(isPositiveInteger(1.5), false)
  assert.equal(isPositiveInteger(Number.MAX_SAFE_INTEGER + 1), false)
})

test('email validation rejects malformed and overlong values', () => {
  assert.equal(isEmail('owner@example.com'), true)
  assert.equal(isEmail('not-an-email'), false)
  assert.equal(isEmail('owner @example.com'), false)
  assert.equal(isEmail(`a${'x'.repeat(250)}@example.com`), false)
})

test('public asset serialization never exposes owner contact fields', () => {
  const asset = toPublicAsset({
    id: 'asset-id',
    title: 'Projector',
    description: 'Portable projector',
    category: 'Audio-visual equipment',
    path: 'RENT',
    quantity: 3,
    available_quantity: 2,
    condition: 'Good',
    location: 'Pune',
    price: '1200.00',
    currency: 'INR',
    available_from: '2027-01-01',
    available_to: '2027-12-31',
    contact_name: 'Private Owner',
    contact_email: 'private@example.com',
    created_at: '2026-12-08T00:00:00.000Z',
  })

  assert.equal(asset.availableQuantity, 2)
  assert.equal(asset.price, 1200)
  assert.equal(asset.contactName, '')
  assert.equal(asset.contactEmail, '')
  assert.equal(asset.storageScope, 'shared')
})

test('JSON body parser rejects missing, malformed and oversized bodies', () => {
  assert.throws(() => readJsonBody({}), /valid JSON/)
  assert.throws(() => readJsonBody({ body: '{broken' }), /valid JSON/)
  assert.throws(() => readJsonBody({ body: 'x'.repeat(20_001) }), /too large/)
  assert.deepEqual(readJsonBody({ body: { ok: true } }), { ok: true })
})

test('string cleaning trims and bounds untrusted input', () => {
  assert.equal(cleanString('  AssetLoop  ', 20), 'AssetLoop')
  assert.equal(cleanString('abcdef', 3), 'abc')
  assert.equal(cleanString(42, 10), '')
})

test('owner access keys are high-entropy, one-way verifiable capabilities', () => {
  const first = createOwnerAccessKey()
  const second = createOwnerAccessKey()

  assert.match(first.token, /^[A-Za-z0-9_-]{43}$/)
  assert.match(first.hash, /^[a-f0-9]{64}$/)
  assert.notEqual(first.token, second.token)
  assert.notEqual(first.hash, first.token)
  assert.equal(hashOwnerAccessKey(first.token), first.hash)
  assert.equal(verifyOwnerAccessKey(first.token, first.hash), true)
  assert.equal(verifyOwnerAccessKey('incorrect-owner-key', first.hash), false)
  assert.equal(verifyOwnerAccessKey(first.token, 'invalid-hash'), false)
})
