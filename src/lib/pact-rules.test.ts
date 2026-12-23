import { expect, test } from 'vitest'
import { getPactState } from './pact-rules'

const day = (n: number) => new Date(Date.UTC(2027, 0, n)).toISOString().slice(0, 10)

// Each row starts on day 1: 'x' is a check-in, '.' is none.
const pact = (rows: Record<string, string>, today: number) =>
  getPactState({
    startDate: day(1),
    today: day(today),
    memberIds: Object.keys(rows),
    checkIns: Object.entries(rows).flatMap(([memberId, row]) =>
      [...row].flatMap((mark, i) => (mark === 'x' ? [{ memberId, day: day(i + 1) }] : [])),
    ),
  })

test('the board from the design brief', () => {
  const state = pact(
    { aung: 'xxxxxxxxxxxx', su: 'xxxxxxxxxxx', may: '.xxxxx.xxxx', koko: 'xxx...' },
    12,
  )
  expect(state).toEqual({
    status: 'active',
    day: 12,
    members: [
      { id: 'aung', checkIns: 12, misses: 0, outOnDay: null, doneToday: true },
      { id: 'su', checkIns: 11, misses: 0, outOnDay: null, doneToday: false },
      { id: 'may', checkIns: 9, misses: 2, outOnDay: null, doneToday: false },
      { id: 'koko', checkIns: 3, misses: 3, outOnDay: 6, doneToday: false },
    ],
    winnerIds: [],
    dareIds: ['koko'],
  })
})

test('before the start', () => {
  const state = pact({ a: '', b: '' }, 0)
  expect(state).toMatchObject({ status: 'upcoming', day: null })
  expect(state.members.map((m) => m.misses)).toEqual([0, 0])
})

test('one member at the start', () => {
  expect(pact({ a: '' }, 1)).toMatchObject({
    status: 'did-not-start',
    day: null,
    winnerIds: [],
    dareIds: [],
  })
})

test('first day', () => {
  const state = pact({ a: '', b: '' }, 1)
  expect(state).toMatchObject({ status: 'active', day: 1 })
  expect(state.members.map((m) => m.misses)).toEqual([0, 0])
})

test('the third miss is not final until the day ends', () => {
  const rows = { a: 'xxx', b: '...', c: 'xxx' }
  expect(pact(rows, 3).members[1]).toMatchObject({ misses: 2, outOnDay: null })
  expect(pact(rows, 4).members[1]).toMatchObject({ misses: 3, outOnDay: 3 })
})

test('misses need not be in a row', () => {
  const state = pact({ a: 'xxxxxx', b: '.x.x.x', c: 'xxxxxx' }, 7)
  expect(state.members[1]).toMatchObject({ outOnDay: 5, checkIns: 2 })
})

test('check-ins after going out do not count', () => {
  const state = pact({ a: 'xxxxx', b: '...xx', c: 'xxxxx' }, 5)
  expect(state.members[1]).toEqual({
    id: 'b',
    checkIns: 0,
    misses: 3,
    outOnDay: 3,
    doneToday: false,
  })
})

test('duplicates and dates outside the pact are ignored', () => {
  const state = getPactState({
    startDate: day(1),
    today: day(2),
    memberIds: ['a', 'b'],
    checkIns: [1, 1, 0, 5].map((n) => ({ memberId: 'a', day: day(n) })),
  })
  expect(state.members[0].checkIns).toBe(1)
})

test('days count correctly across a new year', () => {
  const state = getPactState({
    startDate: '2026-12-30',
    today: '2027-01-02',
    memberIds: ['a', 'b'],
    checkIns: [],
  })
  expect(state.day).toBe(4)
})
