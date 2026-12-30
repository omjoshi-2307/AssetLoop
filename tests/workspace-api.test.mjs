import test from 'node:test'
import assert from 'node:assert/strict'
import { parseApiResponse } from '../src/features/workspace/api.ts'

test('API response parser returns valid JSON payloads', async () => {
  const response = new Response(JSON.stringify({ data: [{ id: 'asset-1' }] }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })

  assert.deepEqual(await parseApiResponse(response), { data: [{ id: 'asset-1' }] })
})

test('API response parser surfaces server-provided error messages', async () => {
  const response = new Response(JSON.stringify({ error: 'Inventory conflict.' }), { status: 409 })

  await assert.rejects(parseApiResponse(response), /Inventory conflict/)
})

test('API response parser handles non-JSON server failures without a JSON parse crash', async () => {
  const response = new Response('<html>upstream unavailable</html>', { status: 502 })

  await assert.rejects(parseApiResponse(response), /server could not complete/i)
})

test('API response parser rejects empty successful responses', async () => {
  const response = new Response(null, { status: 204 })

  await assert.rejects(parseApiResponse(response), /empty response/i)
})
