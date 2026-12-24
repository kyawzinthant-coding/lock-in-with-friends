import { expect, test } from 'vitest'
import { createErrors, toActionError } from './action-errors'

const now = new Date('2026-12-25T05:00:00Z') // noon in Bangkok, so the start is Dec 26 to Jan 24
const good = { goal: 'No sugar', dare: 'sing karaoke', startDate: '2027-01-01', nickname: 'Aung' }

test.each([
  ['a normal pact', {}],
  ['the longest texts', { goal: 'a'.repeat(60), dare: 'a'.repeat(80), nickname: 'a'.repeat(24) }],
  ['an emoji counts once', { goal: '😀'.repeat(60), dare: '😀'.repeat(80), nickname: '😀'.repeat(24) }],
  ['spaces at the ends do not count', { goal: ` \u200B\u3000${'a'.repeat(60)}\u200B\n ` }],
  ['the first day', { startDate: '2026-12-26' }],
  ['the last day', { startDate: '2027-01-24' }],
])('fine: %s', (_name, changes) => expect(createErrors({ ...good, ...changes }, now)).toEqual([]))

test.each([
  ['bad_goal', { goal: '' }],
  ['bad_goal', { goal: ' \n\u200B ' }],
  ['bad_goal', { goal: 'a'.repeat(61) }],
  ['bad_goal', { goal: { length: 5 } }],
  ['bad_dare', { dare: 'a'.repeat(81) }],
  ['bad_dare', { dare: null }],
  ['bad_nickname', { nickname: 'a'.repeat(25) }],
  ['bad_nickname', { nickname: ['Aung'] }],
  ['bad_start_date', { startDate: '2026-12-25' }],
  ['bad_start_date', { startDate: '2027-01-25' }],
  ['bad_start_date', { startDate: '' }],
  ['bad_start_date', { startDate: 'infinity' }],
  ['bad_start_date', { startDate: 20270101 }],
])('%s: %j', (error, changes) => expect(createErrors({ ...good, ...changes }, now)).toEqual([error]))

// Trimming a long run of spaces takes minutes. Anyone can send one, even signed out.
test('huge text is refused straight away', () => {
  const start = performance.now()
  expect(createErrors({ ...good, goal: `a${' '.repeat(50_000)}b` }, now)).toEqual(['bad_goal'])
  expect(performance.now() - start).toBeLessThan(1000)
})

test.each([undefined, null, 'hello', 7, [], {}])('every field is wrong at once: %j', (input) => {
  expect(createErrors(input, now)).toEqual(['bad_goal', 'bad_dare', 'bad_start_date', 'bad_nickname'])
})

test.each([
  ['bad_goal', { code: 'P0001', message: 'bad_goal' }],
  ['closed', { code: 'P0001', message: 'closed' }],
  ['full', { code: 'P0001', message: 'full' }],
  ['not_active', { code: 'P0001', message: 'not_active' }],
  ['out', { code: 'P0001', message: 'out' }],
  ['not_signed_in', { code: 'P0001', message: 'not_signed_in' }],
  ['not_signed_in', { code: '42501', message: 'permission denied for function check_in' }],
  ['not_signed_in', { code: 'PGRST301', message: 'No suitable key was found to decode the JWT' }],
  ['not_signed_in', { code: 'PGRST303', message: 'JWT expired' }],
  ['bad_start_date', { code: '22008', message: 'date/time field value out of range: "2027-01-32"' }],
  ['bad_start_date', { code: '22007', message: 'invalid input syntax for type date: "2027-01-0x"' }],
  ['failed', { code: 'P0001', message: 'not_found' }],
  ['failed', { code: 'P0001', message: 'not_member' }],
  ['failed', { code: '', message: 'TypeError: fetch failed' }],
  ['failed', { message: 'Invalid API key' }], // our own mistake, so signing in again would not help
  ['failed', new Error('anything')],
  ['failed', 'full'],
  ['failed', null],
])('%s: %j', (expected, error) => expect(toActionError(error)).toBe(expected))
