import test from 'node:test'
import assert from 'node:assert/strict'
import { requesterToken, serializeRequest } from '../api/request-history.js'

test('requester token parser accepts bearer capability keys', () => {
  const token = 'A'.repeat(43)
  assert.equal(requesterToken({ headers: { authorization: `Bearer ${token}` } }), token)
  assert.equal(requesterToken({ headers: { authorization: 'Bearer invalid' } }), '')
  assert.equal(requesterToken({ headers: {} }), '')
})

test('request history serializer exposes supplier status and booking reference only', () => {
  const request = serializeRequest({
    id: 'request-1',
    quantity: 2,
    start_date: '2027-01-10',
    end_date: '2027-01-11',
    message: 'Please confirm availability.',
    status: 'approved',
    created_at: '2026-12-08T10:01:00.000Z',
    asset_listings: {
      title: 'Projector',
      path: 'RENT',
      price: '1200.00',
      currency: 'INR',
      contact_email: 'private@example.com',
    },
    bookings: [{ id: 'booking-1' }],
  })

  assert.equal(request.status, 'Approved')
  assert.equal(request.asset.title, 'Projector')
  assert.equal(request.asset.price, 1200)
  assert.equal(request.bookingId, 'booking-1')
  assert.equal(Object.hasOwn(request, 'contact_email'), false)
  assert.equal(Object.hasOwn(request.asset, 'contact_email'), false)
})
