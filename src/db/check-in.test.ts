import { beforeAll, expect, test } from 'vitest'
import { getPactState, type PactInput } from '../lib/pact-rules'
import { createTestDb, type TestDb } from './test-db'

type Pact = Omit<PactInput, 'memberIds'> & { members: { id: string }[] }

const users = Array.from({ length: 7 }, (_, i) => `00000000-0000-4000-8000-00000000000${i + 1}`)
const [aung, may, koko] = users
const stranger = users[6] // never joins a pact

// Every pact starts on 2027-01-01, which is day 1.
const day = (n: number) => new Date(Date.UTC(2027, 0, n)).toISOString().slice(0, 10)

let db: TestDb

beforeAll(async () => {
  db = await createTestDb(users)
}, 30_000) // starting Postgres can be slow on a busy machine

// The first users become the members, in order. Leaves the clock on the day before the start.
async function createPact(memberCount: number) {
  await db.setToday(day(0))
  await db.as(users[0])
  const [{ slug }] = await db.call<{ slug: string }>(
    `select public.create_pact('No sugar', 'sing karaoke', $1, 'Friend') as slug`,
    [day(1)],
  )
  for (const user of users.slice(1, memberCount)) {
    await db.as(user)
    await db.call(`select public.join_pact($1, 'Friend')`, [slug])
  }
  return slug
}

async function checkIn(user: string | null, slug: string) {
  await db.as(user)
  await db.call('select public.check_in(slug => $1)', [slug])
}

async function read(slug: string) {
  const [{ pact }] = await db.call<{ pact: Pact }>('select public.get_pact($1) as pact', [slug])
  return pact
}

// One row per member, starting on day 1: 'x' is a check-in, '.' is none.
async function play(rows: string[]) {
  const slug = await createPact(rows.length)
  for (let i = 0; i < rows[0].length; i++) {
    await db.setToday(day(i + 1))
    for (const [member, row] of rows.entries()) {
      if (row[i] === 'x') await checkIn(users[member], slug)
    }
  }
  return slug
}

// The whole message must match, because the app picks its words from it.
const expectError = (action: Promise<unknown>, message: string) =>
  expect(action).rejects.toMatchObject({ message })

test('checking in twice on the same day saves one check-in', async () => {
  const slug = await createPact(2)
  await db.setToday(day(1))
  await checkIn(aung, slug)
  await checkIn(aung, slug)
  expect((await read(slug)).checkIns).toEqual([{ memberId: '1', day: day(1) }])
})

test('check-ins are open from day 1 to day 30', async () => {
  const slug = await createPact(2)
  await expectError(checkIn(aung, slug), 'not_active')

  const played = await play(['x'.repeat(30), 'x'.repeat(30)])
  expect((await read(played)).checkIns).toHaveLength(60)
  await db.setToday(day(31))
  await expectError(checkIn(aung, played), 'not_active')
})

test('a pact with one member does not start', async () => {
  const slug = await createPact(1)
  await db.setToday(day(1))
  await expectError(checkIn(aung, slug), 'not_active')
})

test('only signed-in members can check in', async () => {
  const slug = await createPact(2)
  await expectError(checkIn(stranger, slug), 'not_member') // even before the start
  await db.setToday(day(1))
  await expectError(checkIn(stranger, slug), 'not_member')
  await expectError(checkIn(null, slug), 'permission denied for function check_in')
  expect((await read(slug)).checkIns).toEqual([])
})

test('a link that does not exist', async () => {
  await expectError(checkIn(aung, 'nope'), 'not_found')
})

test('two misses are fine, and the third one knocks you out', async () => {
  const slug = await play(['xx', 'xx', '..'])
  await db.setToday(day(3))
  await checkIn(koko, slug)
  expect((await read(slug)).checkIns).toContainEqual({ memberId: '3', day: day(3) })

  const outSlug = await play(['xxx', 'xxx', '...'])
  await db.setToday(day(4))
  await expectError(checkIn(koko, outSlug), 'out')
  await checkIn(aung, outSlug)
})

test('nobody can check in once one member is left', async () => {
  const slug = await play(['xxx', '...'])
  await db.setToday(day(4))
  await expectError(checkIn(aung, slug), 'not_active')
  await expectError(checkIn(may, slug), 'not_active') // out too, but the pact being over comes first
})

// A small random number generator (mulberry32), so that a seed always plays the same pact.
function randomFrom(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
  }
}

// Tries a check-in for each person and undoes it. Returns 'ok' or the error message for each.
// This runs inside the database, because a round trip for every step made the test slow.
async function tryCheckIns(people: string[], slug: string) {
  await db.as(people[0]) // try_check_in then switches to each person
  const rows = await db.call<{ result: string }>(
    'select public.try_check_in(person, $2) as result from unnest($1::text[]) as person',
    [people, slug],
  )
  return rows.map((row) => row.result)
}

const TRY_CHECK_IN = `
  create function public.try_check_in(person text, slug text) returns text language plpgsql as $$
  begin
    perform set_config('request.jwt.claim.sub', person, true);
    perform public.check_in(slug);
    raise exception 'ok'; -- an error undoes everything since "begin", so the check-in is not saved
  exception when others then
    return sqlerrm;
  end
  $$
`

test('the database and getPactState always agree on who can check in', { timeout: 60_000 }, async () => {
  await db.call('reset role')
  await db.call(TRY_CHECK_IN)
  const seen = { out: 0, finishedEarly: 0, reachedDay30: 0 }

  const pacts = []
  for (let seed = 1; seed <= 40; seed++) {
    const random = randomFrom(seed)
    const members = users.slice(0, 2 + Math.floor(random() * 5))
    // How often each member checks in. Mixed, so that some pacts end early and some last.
    const habits = members.map(() => [1, 0.97, 0.85, 0.6][Math.floor(random() * 4)])
    pacts.push({ seed, random, members, habits, slug: await createPact(members.length) })
  }

  // All pacts share each day, because changing the day makes Postgres plan every query again.
  for (let today = 0; today <= 32; today++) {
    await db.setToday(day(today))

    for (const { seed, random, members, habits, slug } of pacts) {
      const pact = await read(slug)
      const state = getPactState({ ...pact, memberIds: pact.members.map((member) => member.id) })

      const expected = state.members.map((member) => {
        if (state.status !== 'active') return 'not_active'
        return member.outOnDay === null ? 'ok' : 'out'
      })
      const actual = await tryCheckIns(members, slug)
      expect(actual, `seed ${seed}, day ${today}`).toEqual(expected)

      if (expected.includes('out')) seen.out++
      if (today === 32 && state.day === 30) seen.reachedDay30++
      if (today === 32 && state.day !== 30) seen.finishedEarly++

      for (const [i, user] of members.entries()) {
        if (actual[i] === 'ok' && random() < habits[i]) await checkIn(user, slug)
      }
    }
  }

  // Otherwise the random pacts were too tame to prove anything.
  expect(seen.out).toBeGreaterThan(0)
  expect(seen.finishedEarly).toBeGreaterThan(0)
  expect(seen.reachedDay30).toBeGreaterThan(0)
})
