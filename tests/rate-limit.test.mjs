import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createRateLimitKey,
  enforceRateLimit,
  getClientAddress,
} from '../api/_lib/backend.js'

function createResponse() {
  return {
    headers: {},
    statusCode: 200,
    body: null,
    setHeader(name, value) {
      this.headers[name] = value
      return this
    },
    status(code) {
      this.statusCode = code
      return this
    },
    end(body) {
      this.body = JSON.parse(body)
    },
  }
}

test('client address uses the platform address and first forwarded address', () => {
  assert.equal(getClientAddress({ headers: { 'x-real-ip': '203.0.113.8' } }), '203.0.113.8')
  assert.equal(getClientAddress({ headers: { 'x-forwarded-for': '203.0.113.9, 10.0.0.1' } }), '203.0.113.9')
  assert.equal(getClientAddress({ headers: {} }), 'unknown')
})

test('rate-limit keys are stable, scoped and do not expose the source address', () => {
  const key = createRateLimitKey('assets:post', '203.0.113.10')
  assert.match(key, /^[a-f0-9]{64}$/)
  assert.equal(key, createRateLimitKey('assets:post', '203.0.113.10'))
  assert.notEqual(key, createRateLimitKey('requests:post', '203.0.113.10'))
  assert.notEqual(key, createRateLimitKey('assets:post', '203.0.113.11'))
  assert.equal(key.includes('203.0.113.10'), false)
})

test('rate limiter allows requests and emits standard limit headers', async () => {
  const res = createResponse()
  let rpcName
  let rpcArgs
  const db = {
    async rpc(name, args) {
      rpcName = name
      rpcArgs = args
      return { data: [{ allowed: true, remaining: 4, reset_at: new Date(Date.now() + 60_000).toISOString() }], error: null }
    },
  }

  const allowed = await enforceRateLimit(
    { headers: { 'x-real-ip': '203.0.113.12' } },
    res,
    { scope: 'assets:post', limit: 5, windowSeconds: 60 },
    db,
  )

  assert.equal(allowed, true)
  assert.equal(rpcName, 'consume_api_rate_limit')
  assert.equal(rpcArgs.p_limit, 5)
  assert.equal(rpcArgs.p_window_seconds, 60)
  assert.match(rpcArgs.p_key_hash, /^[a-f0-9]{64}$/)
  assert.equal(res.headers['RateLimit-Limit'], '5')
  assert.equal(res.headers['RateLimit-Remaining'], '4')
  assert.equal(res.statusCode, 200)
})

test('rate limiter returns 429 and Retry-After when the limit is exceeded', async () => {
  const res = createResponse()
  const db = {
    async rpc() {
      return { data: [{ allowed: false, remaining: 0, reset_at: new Date(Date.now() + 25_000).toISOString() }], error: null }
    },
  }

  const allowed = await enforceRateLimit(
    { headers: { 'x-real-ip': '203.0.113.13' } },
    res,
    { scope: 'requests:post', limit: 15, windowSeconds: 60 },
    db,
  )

  assert.equal(allowed, false)
  assert.equal(res.statusCode, 429)
  assert.equal(res.headers['Retry-After'], '25')
  assert.match(res.body.error, /Too many requests/)
})

test('rate limiter fails closed when the database counter is unavailable', async () => {
  const res = createResponse()
  const db = { async rpc() { return { data: null, error: new Error('database unavailable') } } }

  const allowed = await enforceRateLimit(
    { headers: { 'x-real-ip': '203.0.113.14' } },
    res,
    { scope: 'request-history:get', limit: 20, windowSeconds: 60 },
    db,
  )

  assert.equal(allowed, false)
  assert.equal(res.statusCode, 503)
  assert.match(res.body.error, /temporarily unavailable/)
})
