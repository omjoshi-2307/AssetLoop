import test from 'node:test'
import assert from 'node:assert/strict'
import { isValidDateRange, localDateString } from '../src/lib/dates.ts'

test('date range validation accepts ordered ISO calendar dates', () => {
  assert.equal(isValidDateRange('2026-12-30', '2027-01-02'), true)
})

test('date range validation rejects reversed, malformed and impossible dates', () => {
  assert.equal(isValidDateRange('2027-01-02', '2026-12-30'), false)
  assert.equal(isValidDateRange('2026/12/30', '2027-01-02'), false)
  assert.equal(isValidDateRange('2026-02-30', '2026-03-01'), false)
})

test('local date formatting uses the supplied local calendar date', () => {
  const date = new Date(2026, 11, 30, 23, 30)
  assert.equal(localDateString(date), '2026-12-30')
})
