// Acceptance tests written from the "Rules", "Google login", "Data" and "Errors" sections of the
// design spec. They cover what pacts.test.ts and check-in.test.ts do not.
import { beforeAll, expect, test } from 'vitest'
import { getPactState } from '../lib/pact-rules'
import { createTestDb, type TestDb } from './test-db'

type Pact = {
  startDate: string
  today: string
  members: { id: string }[]
  checkIns: { memberId: string; day: string }[]
}

const users = Array.from(
  { length: 22 },
  (_, i) => `a1b2c3d4-0000-4000-8000-${String(i).padStart(12, '0')}`,
)
const [aung, may, koko] = users

// Every pact starts on 2027-01-01, which is day 1.
const dateOf = (day: number) => new Date(Date.UTC(2027, 0, day)).toISOString().slice(0, 10)

let db: TestDb

beforeAll(async () => {
  db = await createTestDb(users)
}, 30_000) // starting Postgres can be slow on a busy machine

async function create(user: string, changes = {}) {
  const input = { goal: 'No sugar', dare: 'Karaoke', start: dateOf(1), nickname: 'Aung' }
  const { goal, dare, start, nickname } = { ...input, ...changes }
  await db.as(user)
  const [{ slug }] = await db.call<{ slug: string }>(
    'select public.create_pact($1, $2, $3, $4) as slug',
    [goal, dare, start, nickname],
  )
  return slug
}

// Calls join_pact, leave_pact or check_in as this person.
async function act(user: string, name: 'join_pact' | 'leave_pact' | 'check_in', slug: string | null) {
  await db.as(user)
  await db.call(`select public.${name}(${name === 'join_pact' ? `$1, 'Friend'` : '$1'})`, [slug])
}

async function read(user: string | null, slug: string | null) {
  await db.as(user)
  const [{ pact }] = await db.call<{ pact: Pact }>('select public.get_pact($1) as pact', [slug])
  return pact
}

// A pact on the day before it starts, joined by these people in this order.
async function pactWith([creator, ...friends]: string[]) {
  await db.setToday(dateOf(0))
  const slug = await create(creator)
  for (const user of friends) await act(user, 'join_pact', slug)
  return slug
}

const expectError = (action: Promise<unknown>, message: string) =>
  expect(action).rejects.toMatchObject({ message })

test('a start date must be a real day', async () => {
  await db.setToday(dateOf(0))
  for (const start of ['infinity', '-infinity']) {
    await expectError(create(aung, { start }), 'bad_start_date')
  }
})

test.each([
  { field: 'goal', limit: 60 },
  { field: 'dare', limit: 80 },
  { field: 'nickname', limit: 24 },
])('$field takes $limit Burmese, Thai or emoji characters, and no more', async ({ field, limit }) => {
  await db.setToday(dateOf(0))
  for (const char of ['က', 'ก', '🔥']) {
    const longest = char.repeat(limit)
    const pact = await read(null, await create(aung, { [field]: longest }))
    expect(JSON.stringify(pact)).toContain(`"${longest}"`)
    await expectError(create(aung, { [field]: longest + char }), `bad_${field}`)
  }
  await expectError(create(aung, { [field]: 'x'.repeat(1_000_000) }), `bad_${field}`)
})

test('SQL, HTML and mixed scripts are kept as plain text', async () => {
  await db.setToday(dateOf(0))
  const text = {
    goal: 'သကြားမစား ไม่กินน้ำตาล 👨‍👩‍👧',
    dare: '<script>alert("1")</script> \\ $1 %s',
    nickname: `'); drop table pacts;--`,
  }
  const { nickname, ...rest } = text
  expect(await read(null, await create(aung, text))).toMatchObject({ ...rest, members: [{ nickname }] })
})

test('odd links find nothing', async () => {
  await pactWith([aung])
  for (const slug of [null, '', '%', `' or true --`, 'x'.repeat(100_000)]) {
    expect(await read(null, slug)).toBeNull()
    for (const name of ['join_pact', 'leave_pact', 'check_in'] as const) {
      await expectError(act(may, name, slug), 'not_found')
    }
  }
})

test('leaving a full pact frees one place', async () => {
  const slug = await pactWith(users.slice(0, 20))
  await act(users[5], 'leave_pact', slug)
  await act(users[20], 'join_pact', slug)
  await expectError(act(users[21], 'join_pact', slug), 'full')
})

test('someone who is out can watch, but cannot come back by leaving and joining', async () => {
  const slug = await pactWith([aung, may, koko])
  for (const day of [1, 2, 3]) {
    await db.setToday(dateOf(day))
    await act(aung, 'check_in', slug)
    await act(may, 'check_in', slug)
  }
  await db.setToday(dateOf(4))
  await expectError(act(koko, 'leave_pact', slug), 'closed')
  await act(koko, 'join_pact', slug) // still a member, so nothing happens
  await expectError(act(koko, 'check_in', slug), 'out')
  expect((await read(koko, slug)).members).toHaveLength(3)
})

// Each number is the last day that member checks in. Members are aung, may and koko.
test.each([
  { story: 'the last one in wins', lastDays: [30, 3, 0], day: 6, winners: ['1'], dares: ['3'] },
  { story: 'everyone reaches day 30', lastDays: [30, 30, 30], day: 30, winners: ['1', '2', '3'], dares: [] },
  { story: 'the last two go out together', lastDays: [5, 5, 0], day: 8, winners: ['1', '2'], dares: ['3'] },
  { story: 'nobody ever checks in', lastDays: [0, 0, 0], day: 3, winners: [], dares: ['1', '2', '3'] },
])('a whole pact: $story', async ({ lastDays, day: lastDay, winners, dares }) => {
  const members = [aung, may, koko]
  const slug = await pactWith(members)
  for (let day = 1; day <= lastDay; day++) {
    await db.setToday(dateOf(day))
    for (const [i, user] of members.entries()) {
      if (day <= lastDays[i]) await act(user, 'check_in', slug)
    }
  }

  await db.setToday(dateOf(lastDay + 1))
  for (const user of members) await expectError(act(user, 'check_in', slug), 'not_active')
  const pact = await read(null, slug)
  const state = getPactState({ ...pact, memberIds: pact.members.map((member) => member.id) })
  expect(state).toMatchObject({ status: 'finished', day: lastDay, winnerIds: winners, dareIds: dares })
})

test('check-ins do not reveal user IDs', async () => {
  const slug = await pactWith([aung, may])
  await db.setToday(dateOf(1))
  await act(may, 'check_in', slug)
  const pact = await read(null, slug)
  expect(pact.checkIns).toEqual([{ memberId: '2', day: dateOf(1) }])
  for (const user of users) expect(JSON.stringify(pact)).not.toContain(user)
})

test('functions that run as the owner have a fixed search path', async () => {
  // Without one, a caller could make the function use their own tables instead of ours.
  await db.call('reset role')
  const functions = await db.call<{ name: string; config: string[] | null }>(`
    select proname as name, proconfig as config from pg_proc
    where prosecdef and pronamespace in ('public'::regnamespace, 'private'::regnamespace)
  `)
  expect(functions.length).toBeGreaterThan(0)
  for (const { name, config } of functions) expect(config, name).toContain('search_path=""')
})
