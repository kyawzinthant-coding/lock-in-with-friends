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
    // One check-in each keeps both in, so the pact is still running on day 4.
    checkIns: ['a', 'b'].map((memberId) => ({ memberId, day: '2026-12-31' })),
  })
  expect(state.day).toBe(4)
})

const X30 = 'x'.repeat(30)

test('day 30 is still open until it ends', () => {
  expect(pact({ a: X30, b: X30 }, 30)).toMatchObject({ status: 'active', day: 30, winnerIds: [] })
})

test('survivors win together and nobody owes the dare', () => {
  expect(pact({ a: X30, b: X30 }, 31)).toMatchObject({
    status: 'finished',
    day: 30,
    winnerIds: ['a', 'b'],
    dareIds: [],
  })
})

test('a third miss on day 30 still counts', () => {
  const state = pact({ a: X30, b: X30, c: 'x'.repeat(27) + '...' }, 31)
  expect(state).toMatchObject({
    status: 'finished',
    day: 30,
    winnerIds: ['a', 'b'],
    dareIds: ['c'],
  })
  expect(state.members[2].outOnDay).toBe(30)
})

test('the last one standing ends the pact early', () => {
  expect(pact({ a: 'xxx', b: '...' }, 4)).toMatchObject({
    status: 'finished',
    day: 3,
    winnerIds: ['a'],
    dareIds: ['b'],
  })
})

test('when nobody is left, the last ones out win', () => {
  expect(pact({ a: 'x...', b: '...', c: 'x...' }, 5)).toMatchObject({
    status: 'finished',
    day: 4,
    winnerIds: ['a', 'c'],
    dareIds: ['b'],
  })
})

test('when everyone goes out on the same day, all do the dare and nobody wins', () => {
  expect(pact({ a: '...', b: '...' }, 4)).toMatchObject({
    status: 'finished',
    day: 3,
    winnerIds: [],
    dareIds: ['a', 'b'],
  })
})

test('a tie for first out shares the dare', () => {
  expect(pact({ a: 'xxxx', b: '...x', c: '...x', d: 'xxxx' }, 5)).toMatchObject({
    status: 'active',
    winnerIds: [],
    dareIds: ['b', 'c'],
  })
})

test('check-ins after going out or after the end do not count', () => {
  const state = pact({ a: 'xxxxx', b: '...xx' }, 6)
  expect(state).toMatchObject({ status: 'finished', day: 3 })
  expect(state.members.map((m) => m.checkIns)).toEqual([3, 0])
})

test('a check-in today does not count once the pact has finished', () => {
  const state = pact({ a: 'xxxx', b: '...' }, 4)
  expect(state.members[0]).toMatchObject({ checkIns: 3, doneToday: false })
})

test('a pact that ended early looks the same months later', () => {
  const rows = { a: 'xxx', b: '...' }
  const months = pact(rows, 200)
  expect(months.status).toBe('finished')
  expect(months).toEqual(pact(rows, 4))
})

test('a full pact looks the same months later', () => {
  const rows = { a: X30, b: X30 }
  const months = pact(rows, 200)
  expect(months.status).toBe('finished')
  expect(months).toEqual(pact(rows, 31))
})
