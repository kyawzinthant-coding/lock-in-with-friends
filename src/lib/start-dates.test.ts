import { expect, test } from 'vitest'
import { startDates } from './start-dates'

// Midnight in Bangkok is 17:00 UTC.
test.each([
  ['before midnight', '2026-12-23T16:59:59.999Z', '2026-12-24', '2027-01-22', '2027-01-01'],
  ['after midnight', '2026-12-23T17:00:00Z', '2026-12-25', '2027-01-23', '2027-01-01'],
  ['Jan 1 is one day too far', '2026-12-01T16:59:59Z', '2026-12-02', '2026-12-31', '2026-12-02'],
  ['Jan 1 is the last day allowed', '2026-12-01T17:00:00Z', '2026-12-03', '2027-01-01', '2027-01-01'],
  ['Jan 1 is tomorrow', '2026-12-31T16:59:59Z', '2027-01-01', '2027-01-30', '2027-01-01'],
  ['Jan 1 has begun', '2026-12-31T17:00:00Z', '2027-01-02', '2027-01-31', '2027-01-02'],
  ['across a leap day', '2028-02-28T05:00:00Z', '2028-02-29', '2028-03-29', '2028-02-29'],
])('%s', (_name, now, first, last, preset) => {
  expect(startDates(new Date(now))).toEqual({ first, last, preset })
})
