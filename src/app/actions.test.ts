// The real actions, against the fake Supabase and the real migration. Only what Next.js gives them is replaced.
import { once } from 'node:events'
import { createServer, type AddressInfo } from 'node:net'
import { refresh } from 'next/cache'
import { afterAll, afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest'
import { createDb, KEY, people, startFakeSupabase, type FakeSupabase } from '../../e2e/fake-supabase'
import { getMyPacts, getPact, getUser } from '../lib/pacts'
import { checkIn, createPact, joinPact, leavePact } from './actions'
import { signOut } from './auth/actions'

const cookies = new Map<string, string>() // the cookies of the person using the app

vi.mock('server-only', () => ({}))
vi.mock('next/cache', () => ({ refresh: vi.fn() }))
vi.mock('next/headers', () => ({
  cookies: async () => ({
    getAll: () => [...cookies].map(([name, value]) => ({ name, value })),
    set: (name: string, value: string, { maxAge }: { maxAge: number }) =>
      maxAge === 0 ? cookies.delete(name) : cookies.set(name, value),
  }),
}))

const { aung, may } = people
const COOKIE = 'sb-localhost-auth-token'
const input = { goal: 'No sugar', dare: 'sing karaoke', startDate: '2027-01-01', nickname: 'Ko Aung' }
const no = (...errors: string[]) => ({ ok: false, errors })

let supabase: FakeSupabase
const log = vi.spyOn(console, 'error')

beforeAll(async () => {
  supabase = await startFakeSupabase(0, await createDb())
  vi.stubEnv('SUPABASE_URL', `http://localhost:${supabase.port}`)
  vi.stubEnv('SUPABASE_PUBLISHABLE_KEY', KEY)
}, 30_000)
afterAll(() => supabase.stop())

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-25T05:00:00Z') })
  await supabase.setToday('2026-12-25')
  log.mockReset()
  vi.mocked(refresh).mockClear()
  signInAs(aung)
})
afterEach(() => {
  supabase.failing = null
  vi.useRealTimers()
})

function setSession(session: unknown) {
  cookies.set(COOKIE, `base64-${Buffer.from(JSON.stringify(session)).toString('base64url')}`)
}
function signInAs(person: typeof aung | null, seconds?: number) {
  cookies.clear()
  if (person) setSession(supabase.newSession(person, seconds).body)
}

async function newPact() {
  const result = await createPact(input)
  if (!result.ok) throw new Error(result.errors.join())
  return result.slug
}
async function startedPact() {
  const slug = await newPact()
  await supabase.as(may, 'join_pact', { slug, nickname: 'May' })
  await supabase.setToday('2027-01-01')
  return slug
}

test('create, join, leave and check in', async () => {
  const slug = await newPact()
  expect(await getPact(slug)).toMatchObject({ goal: 'No sugar', dare: 'sing karaoke', startDate: '2027-01-01' })

  signInAs(may)
  expect(await getMyPacts()).toEqual([])
  expect(await joinPact(slug, 'May')).toEqual({ ok: true, slug })
  expect(await joinPact(slug, 'May')).toEqual({ ok: true, slug })
  expect(await getMyPacts()).toEqual([await getPact(slug)])
  expect(await leavePact(slug)).toEqual({ ok: true, slug })
  expect(await leavePact(slug)).toEqual({ ok: true, slug })
  expect(await getMyPacts()).toEqual([])
  await joinPact(slug, 'May')

  await supabase.setToday('2027-01-01')
  expect(await checkIn(slug, '2027-01-01')).toEqual({ ok: true, slug })
  expect(await checkIn(slug, '2027-01-01')).toEqual({ ok: true, slug })
  expect((await getPact(slug))?.checkIns).toEqual([{ memberId: '2', day: '2027-01-01' }])
  expect(refresh).toHaveBeenCalledTimes(8) // once for each successful change
  expect(log).not.toHaveBeenCalled()
})

test('createPact reports every wrong field, and the database has the last word', async () => {
  expect(await createPact({ goal: '', dare: '', startDate: '', nickname: '' })).toEqual(
    no('bad_goal', 'bad_dare', 'bad_start_date', 'bad_nickname'),
  )
  expect(await createPact({ ...input, goal: 'a\u202Eb' })).toEqual(no('bad_goal'))
  expect(await createPact({ ...input, nickname: '\u3164' })).toEqual(no('bad_nickname'))
  expect(await createPact({ ...input, startDate: '2027-01-1x' })).toEqual(no('bad_start_date'))
  expect(refresh).not.toHaveBeenCalled()
  expect(log).not.toHaveBeenCalled()
})

test('a bad nickname, joining a started pact, and leaving a started one', async () => {
  const slug = await startedPact()
  expect(await leavePact(slug)).toEqual(no('closed'))
  await supabase.setToday('2026-12-25')
  signInAs(may)
  await leavePact(slug)
  expect(await joinPact(slug, '  ')).toEqual(no('bad_nickname'))
  await supabase.setToday('2027-01-01')
  expect(await joinPact(slug, 'May')).toEqual(no('closed'))
})

// Anyone can call a server action with anything.
test('strange values give a normal error, and nothing about the person is logged', async () => {
  const slug = await startedPact()
  const trap = new Proxy({}, { get: () => { throw new Error('a trap') } })
  const strange = [undefined, null, 7, {}, [], '\0', '\uD800', trap] as never[]
  for (const value of strange) {
    for (const result of [
      await createPact(value),
      await createPact({ ...input, goal: value }),
      await joinPact(value, 'secret'),
      await joinPact(slug, value),
      await leavePact(value),
      await checkIn(value, '2027-01-01'),
      await checkIn(slug, value),
    ]) {
      // Aung is a member already, so joining again is harmless, whatever the nickname is.
      if (!result.ok) expect(result.errors.every((error) => /^[a-z_]+$/.test(error))).toBe(true)
      else expect(result.slug).toBe(slug)
    }
  }
  expect((await getPact(slug))?.checkIns).toEqual([])
  expect(JSON.stringify(log.mock.calls)).not.toMatch(/secret|Aung|person1|00000000-/)
})

test('signed out, expired, forged or rejected sessions are all "not_signed_in"', async () => {
  const slug = await startedPact()
  const everyAction = async () => [
    await createPact(input),
    await joinPact(slug, 'Aung'),
    await leavePact(slug),
    await checkIn(slug, '2027-01-01'),
  ]
  const all = Array(4).fill(no('not_signed_in'))

  signInAs(null)
  expect(await everyAction()).toEqual(all)

  // The refresh token no longer works, as after "sign out everywhere".
  setSession({ ...(supabase.newSession(aung, -1).body as object), refresh_token: 'gone' })
  expect(await everyAction()).toEqual(all)

  // The token looks right to us, but the database refuses it.
  signInAs(aung)
  supabase.refuseTokens()
  expect(await everyAction()).toEqual(all)
  expect(log).not.toHaveBeenCalled()
})

test.each(['ES256', 'HS256'])('a changed token does not sign anyone in: %s', async (alg) => {
  const session = supabase.newSession(aung).body as { access_token: string }
  const [header, content, signature] = session.access_token.split('.')
  const decode = (part: string) => JSON.parse(Buffer.from(part, 'base64url').toString())
  const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url')
  const changed = [
    encode({ ...decode(header), alg }),
    encode({ ...decode(content), sub: may.id, user_metadata: { name: 'May' } }),
    signature,
  ]
  setSession({ ...session, access_token: changed.join('.') })
  expect(await getUser()).toBeNull()
  expect(await createPact(input)).toEqual(no('not_signed_in'))

  setSession(session) // the same session without the change works
  expect(await getUser()).toEqual({ firstName: 'Aung' })
})

test('signing out leaves other devices signed in, and really ends this session', async () => {
  const phone = supabase.newSession(aung, -1).body // expired, so it works only if it can be refreshed
  const laptop = supabase.newSession(aung).body as { refresh_token: string }
  setSession(laptop)
  await signOut()
  expect(cookies.size).toBe(0)
  expect(await getUser()).toBeNull()

  setSession(phone)
  expect(await getUser()).toEqual({ firstName: 'Aung' })
  setSession({ ...(supabase.newSession(aung, -1).body as object), refresh_token: laptop.refresh_token })
  expect(await getUser()).toBeNull()
})

test('a tab left open since yesterday cannot check in for today', async () => {
  const slug = await startedPact()
  await supabase.setToday('2027-01-02')
  expect(await checkIn(slug, '2027-01-01')).toEqual(no('new_day'))
  expect((await getPact(slug))?.checkIns).toEqual([])
  expect(refresh).toHaveBeenCalledTimes(2) // creating the pact, and showing the new day
})

test('midnight falls while checking in', async () => {
  const realFetch = fetch
  const atMidnight = (when: 'before' | 'after') =>
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, init) => {
      const isCheckIn = String(url).endsWith('/check_in')
      if (isCheckIn && when === 'before') await supabase.setToday('2027-01-02')
      const response = await realFetch(url, init)
      if (isCheckIn && when === 'after') await supabase.setToday('2027-01-02')
      return response
    })

  // Saved for Jan 2, but the person was told it is Jan 1. Saying "done" would hide a miss.
  const late = await startedPact()
  const before = atMidnight('before')
  expect(await checkIn(late, '2027-01-01')).toEqual(no('new_day'))
  before.mockRestore()

  await supabase.setToday('2026-12-25')
  const inTime = await startedPact()
  const after = atMidnight('after')
  expect(await checkIn(inTime, '2027-01-01')).toEqual({ ok: true, slug: inTime })
  after.mockRestore()
})

test('Supabase is down or does not answer', async () => {
  const slug = await startedPact()
  supabase.failing = /rpc/
  expect(await checkIn(slug, '2027-01-01')).toEqual(no('failed'))
  expect(await createPact(input)).toEqual(no('failed'))
  await expect(getMyPacts()).rejects.toThrow()
  expect(log).toHaveBeenCalledTimes(2)

  const silent = createServer(() => {}).listen(0) // takes the call and never says anything
  await once(silent, 'listening')
  vi.stubEnv('SUPABASE_URL', `http://localhost:${(silent.address() as AddressInfo).port}`)
  const timeout = AbortSignal.timeout.bind(AbortSignal)
  const limit = vi.spyOn(AbortSignal, 'timeout').mockImplementation((ms) => timeout(ms / 100))
  try {
    expect(await checkIn(slug, '2027-01-01')).toEqual(no('failed'))
    await expect(getMyPacts()).rejects.toThrow()
    expect(limit.mock.calls).toEqual([[8000], [8000]])
  } finally {
    limit.mockRestore()
    vi.stubEnv('SUPABASE_URL', `http://localhost:${supabase.port}`)
    silent.close()
  }
})
