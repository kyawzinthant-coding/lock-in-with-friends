// Acceptance tests written from the "Rules" section of the version 1 design spec.
import { expect, test } from 'vitest'
import { getPactState, MAX_MISSES, PACT_DAYS } from './pact-rules'

const START = '2027-01-01'

/** Day 1 is the start date, so day 0 is the day before it. */
function dateOf(day: number, startDate = START) {
  const date = new Date(`${startDate}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + day - 1)
  return date.toISOString().slice(0, 10)
}

/**
 * The pact as seen on the morning of day `on`. Members have checked in every day
 * except the ones listed for them, and stopped once they had missed three.
 */
function pactOn(on: number, missed: Record<string, number[]>) {
  const checkIns = Object.entries(missed).flatMap(([memberId, days]) => {
    return Array.from({ length: Math.min(on - 1, days[2] ?? Infinity) }, (_, i) => i + 1)
      .filter((day) => !days.includes(day))
      .map((day) => ({ memberId, day: dateOf(day) }))
  })
  return getPactState({ startDate: START, today: dateOf(on), memberIds: Object.keys(missed), checkIns })
}

test('a pact with one member is still upcoming the day before the start', () => {
  const state = getPactState({ startDate: START, today: '2026-12-31', memberIds: ['ann'], checkIns: [] })
  expect(state).toMatchObject({ status: 'upcoming', day: null, winnerIds: [], dareIds: [] })
})

test.each([
  ['nobody, on the start date', [], 1],
  ['one member, long after day 30', ['ann'], 60],
])("a pact that didn't start has no misses, winner or dare: %s", (_name, memberIds, on) => {
  const state = getPactState({ startDate: START, today: dateOf(on), memberIds, checkIns: [] })
  expect(state).toMatchObject({ status: 'did-not-start', day: null, winnerIds: [], dareIds: [] })
  expect(state.members.every((m) => m.misses === 0 && m.outOnDay === null)).toBe(true)
})

// The clock-change case only proves something in a time zone that has one:
// TZ=America/New_York pnpm test
test.each([
  ['February', '2027-02-15', '2027-03-01', 15],
  ['a leap day', '2028-02-15', '2028-03-01', 16],
  ['a clock change', '2027-03-01', '2027-03-30', 30],
])('days count correctly across %s', (_name, startDate, today, day) => {
  const memberIds = ['ann', 'ben']
  const checkIns = memberIds.flatMap((memberId) =>
    Array.from({ length: day - 1 }, (_, i) => ({ memberId, day: dateOf(i + 1, startDate) })),
  )
  const state = getPactState({ startDate, today, memberIds, checkIns })
  expect(state).toMatchObject({ status: 'active', day })
  expect(state.members.map((m) => m.misses)).toEqual([0, 0])
})

test('someone with two misses, the second on day 30, still wins', () => {
  const state = pactOn(31, { ann: [5, 30], ben: [] })
  expect(state).toMatchObject({ status: 'finished', day: 30, winnerIds: ['ann', 'ben'], dareIds: [] })
  expect(state.members[0]).toMatchObject({ checkIns: 28, misses: 2, outOnDay: null })
})

test('later eliminations do not change who does the dare', () => {
  const missed = { ann: [1, 2, 3], ben: [1, 2, 3], cat: [4, 5, 6], dan: [], eve: [] }
  for (const on of [4, 7]) {
    expect(pactOn(on, missed)).toMatchObject({ status: 'active', winnerIds: [], dareIds: ['ann', 'ben'] })
  }
  expect(pactOn(31, missed)).toMatchObject({ winnerIds: ['dan', 'eve'], dareIds: ['ann', 'ben'] })
})

test('if the last members all go out on day 30, they win together', () => {
  const state = pactOn(31, { ann: [1, 2, 3], ben: [8, 9, 30], cat: [28, 29, 30] })
  expect(state).toMatchObject({ status: 'finished', day: 30, winnerIds: ['ben', 'cat'], dareIds: ['ann'] })
})

test('if everyone goes out on day 30, everyone does the dare and nobody wins', () => {
  const state = pactOn(31, { ann: [1, 2, 30], ben: [28, 29, 30] })
  expect(state).toMatchObject({ status: 'finished', day: 30, winnerIds: [], dareIds: ['ann', 'ben'] })
})

/** Small seeded generator (mulberry32), so a failing pact can be replayed. */
function seededRandom(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

test('the rules hold on every day of 100 random pacts', () => {
  const outcomes = { survivors: 0, lastOutWin: 0, nobodyWins: 0 }

  for (let seed = 1; seed <= 100; seed++) {
    const random = seededRandom(seed)
    const memberIds = Array.from({ length: 2 + Math.floor(random() * 19) }, (_, i) => `m${i}`)
    const checkInRate = random()
    const checkIns: { memberId: string; day: string }[] = []
    let before: ReturnType<typeof getPactState> | undefined

    // Two extra days show that a finished pact stays the same.
    for (let day = 1; day <= PACT_DAYS + 2; day++) {
      const today = dateOf(day)
      const look = () => getPactState({ startDate: START, today, memberIds, checkIns })
      const hint = `seed ${seed}, day ${day}`

      // Like the app, let only members who are still in check in, and only while it runs.
      const morning = look()
      if (morning.status === 'active') {
        for (const m of morning.members) {
          if (m.outOnDay === null && random() < checkInRate) checkIns.push({ memberId: m.id, day: today })
        }
      }
      const state = look()
      const { members, winnerIds, dareIds } = state
      const outDays = members.flatMap((m) => m.outOnDay ?? [])
      const remaining = members.filter((m) => m.outOnDay === null).map((m) => m.id)
      const outOn = (d: number) => members.filter((m) => m.outOnDay === d).map((m) => m.id)

      // Every day a member plays ends up as a check-in or a miss. Today is a miss only once it ends.
      const expected = members.map(({ outOnDay }, i) => {
        const own = checkIns.filter((c) => c.memberId === memberIds[i])
        const doneToday = own.some((c) => c.day === today)
        const daysPlayed = outOnDay ?? (state.status === 'active' && !doneToday ? day - 1 : state.day!)
        return { id: memberIds[i], checkIns: own.length, misses: daysPlayed - own.length, outOnDay, doneToday }
      })
      expect(members, hint).toEqual(expected)

      // Three misses and you are out, so nobody has more than three.
      const consistent = (m: (typeof members)[number]) =>
        m.outOnDay === null ? m.misses < MAX_MISSES : m.misses === MAX_MISSES
      expect(members.every(consistent), hint).toBe(true)

      // The first ones out do the dare, from the moment they are out.
      expect(dareIds, hint).toEqual(outDays.length ? outOn(Math.min(...outDays)) : [])

      if (state.status === 'active') {
        expect(state.day, hint).toBe(day)
        expect(day, hint).toBeLessThanOrEqual(PACT_DAYS)
        expect(remaining.length, hint).toBeGreaterThanOrEqual(2)
        expect(winnerIds, hint).toEqual([])
      } else {
        expect(state.status, hint).toBe('finished')
        const lastDay = remaining.length >= 2 ? PACT_DAYS : Math.max(...outDays)
        expect(state.day, hint).toBe(lastDay)
        // A winner is never out unless nobody is left, and never also does the dare.
        const lastOut = outOn(Math.max(...outDays))
        const nobodyWins = lastOut.length === memberIds.length
        expect(winnerIds, hint).toEqual(remaining.length ? remaining : nobodyWins ? [] : lastOut)
        expect(winnerIds.filter((id) => dareIds.includes(id)), hint).toEqual([])
        if (before?.status === 'finished') expect(state, hint).toEqual(before)
      }

      // Nobody comes back in, and the dare never moves to someone else.
      before?.members.forEach((m, i) => {
        if (m.outOnDay !== null) expect(members[i], hint).toEqual(m)
      })
      if (before?.dareIds.length) expect(dareIds, hint).toEqual(before.dareIds)
      before = state
    }

    expect(before?.status, `seed ${seed}`).toBe('finished')
    const someoneLeft = before!.members.some((m) => m.outOnDay === null)
    outcomes[someoneLeft ? 'survivors' : before!.winnerIds.length ? 'lastOutWin' : 'nobodyWins']++
  }

  // Guards the test itself: the random pacts must reach every kind of ending.
  expect(Math.min(...Object.values(outcomes)), JSON.stringify(outcomes)).toBeGreaterThan(0)
})
