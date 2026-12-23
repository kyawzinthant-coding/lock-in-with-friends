import { beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { createTestDb, type TestDb } from './test-db'

type Pact = {
  slug: string
  goal: string
  dare: string
  startDate: string
  today: string
  createdBy: string | null
  members: { id: string; nickname: string; isYou: boolean }[]
  checkIns: { memberId: string; day: string }[]
}

const users = Array.from(
  { length: 30 },
  (_, i) => `00000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`,
)
const [aung, may, koko] = users
// Each of these is used by one test only, because the tests share a database.
const [leaver, listMaker, listFriend] = users.slice(-3)

const TODAY = '2026-12-25'
const START = '2027-01-01'

let db: TestDb

beforeAll(async () => {
  db = await createTestDb(users)
}, 30_000) // starting Postgres can be slow on a busy machine

beforeEach(async () => {
  await db.setToday(TODAY)
})

// Named arguments, because that is how the app calls these functions.
async function create(user: string | null, changes = {}) {
  const input = { goal: 'No sugar', dare: 'sing karaoke', startDate: START, nickname: 'Aung' }
  const { goal, dare, startDate, nickname } = { ...input, ...changes }
  await db.as(user)
  const [row] = await db.call<{ slug: string }>(
    `select public.create_pact(goal => $1, dare => $2, start_date => $3, nickname => $4) as slug`,
    [goal, dare, startDate, nickname],
  )
  return row.slug
}

async function join(user: string | null, slug: string, nickname: string | null = 'Friend') {
  await db.as(user)
  await db.call(`select public.join_pact(slug => $1, nickname => $2)`, [slug, nickname])
}

async function leave(user: string | null, slug: string) {
  await db.as(user)
  await db.call(`select public.leave_pact(slug => $1)`, [slug])
}

async function read(user: string | null, slug: string) {
  await db.as(user)
  const [row] = await db.call<{ pact: Pact }>(`select public.get_pact(slug => $1) as pact`, [slug])
  return row.pact
}

async function myPacts(user: string | null) {
  await db.as(user)
  const [row] = await db.call<{ pacts: Pact[] }>(`select public.my_pacts() as pacts`)
  return row.pacts
}

async function nicknames(slug: string) {
  return (await read(null, slug)).members.map((member) => member.nickname)
}

// The whole message must match, because the app picks its words from it.
const expectError = (action: Promise<unknown>, message: string) =>
  expect(action).rejects.toMatchObject({ message })

const expectDenied = (action: Promise<unknown>) =>
  expect(action).rejects.toThrow(/^permission denied for /)

describe('days in Bangkok', () => {
  test.each([
    ['2027-01-01T16:59:59Z', '2027-01-01'],
    ['2027-01-01T17:00:00Z', '2027-01-02'],
  ])('%s is %s', async (moment, day) => {
    await db.call('reset role')
    expect(await db.call('select private.bangkok_day($1)::text as day', [moment])).toEqual([{ day }])
  })

  test('today is the day in Bangkok, whatever the time zone of the connection', { timeout: 30_000 }, async () => {
    const untouched = await createTestDb([]) // setToday has replaced today() in the shared one
    // These zones are 26 hours apart, so at least one of them is on another day than Bangkok.
    for (const zone of ['Etc/GMT+12', 'Etc/GMT-14']) {
      await untouched.call(`select set_config('timezone', $1, false)`, [zone])
      expect(
        await untouched.call('select private.today() = private.bangkok_day(now()) as same'),
      ).toEqual([{ same: true }])
    }
  })
})

describe('creating and reading', () => {
  test('someone signed out can read a pact with its link', async () => {
    const slug = await create(aung)
    expect(slug).toMatch(/^[0-9a-f]{16}$/)
    expect(await read(null, slug)).toEqual({
      slug,
      goal: 'No sugar',
      dare: 'sing karaoke',
      startDate: START,
      today: TODAY,
      createdBy: '1',
      members: [{ id: '1', nickname: 'Aung', isYou: false }],
      checkIns: [],
    })
  })

  test('isYou marks only the person reading', async () => {
    const slug = await create(aung)
    await join(may, slug, 'May')
    const isYou = async (user: string) => (await read(user, slug)).members.map((m) => m.isYou)
    expect(await isYou(aung)).toEqual([true, false])
    expect(await isYou(may)).toEqual([false, true])
    expect(await isYou(koko)).toEqual([false, false])
  })

  test('createdBy is the member who created the pact, or null once they have left', async () => {
    const slug = await create(may)
    await join(aung, slug)
    await leave(may, slug)
    expect(await read(null, slug)).toMatchObject({ createdBy: null, members: [{ id: '1' }] })
    await join(may, slug, 'May') // now second in joining order
    expect(await read(null, slug)).toMatchObject({
      createdBy: '2',
      members: [{ id: '1' }, { id: '2', nickname: 'May' }],
    })
  })

  test('the response contains no user ID', async () => {
    const slug = await create(aung)
    await join(may, slug)
    const text = JSON.stringify([await read(null, slug), await read(may, slug), await myPacts(may)])
    for (const id of users) expect(text).not.toContain(id)
  })

  test('the start date is from tomorrow to 30 days ahead', async () => {
    await expectError(create(aung, { startDate: '2026-12-25' }), 'bad_start_date')
    await create(aung, { startDate: '2026-12-26' })
    await create(aung, { startDate: '2027-01-24' })
    await expectError(create(aung, { startDate: '2027-01-25' }), 'bad_start_date')
    await expectError(create(aung, { startDate: null }), 'bad_start_date')
  })

  test.each([
    { field: 'goal', error: 'bad_goal', limit: 60 },
    { field: 'dare', error: 'bad_dare', limit: 80 },
    { field: 'nickname', error: 'bad_nickname', limit: 24 },
  ])('$field has 1 to $limit characters after trimming', async ({ field, error, limit }) => {
    const longest = 'é'.repeat(limit)
    await expectError(create(aung, { [field]: '   ' }), error)
    await expectError(create(aung, { [field]: null }), error)
    await expectError(create(aung, { [field]: longest + 'é' }), error)

    const pact = await read(null, await create(aung, { [field]: `  ${longest}  ` }))
    expect({ ...pact, nickname: pact.members[0].nickname }).toMatchObject({ [field]: longest })
  })

  test.each([
    { field: 'goal', error: 'bad_goal' },
    { field: 'dare', error: 'bad_dare' },
    { field: 'nickname', error: 'bad_nickname' },
  ])('$field must show something and stay on its own line', async ({ field, error }) => {
    const blank = [...'\u3164\u200C\u200D\u2060\u00AD\u200E\u2003\u2028\u2800', '\u3164 \u200D']
    const unsafe = [...'\n\r\t\u0007\u007F\u0085\u2028\u2029\u202A\u202E\u2066\u2069']
    for (const text of [...blank, ...unsafe.map((char) => `Au${char}ng`)]) {
      await expectError(create(aung, { [field]: text }), error)
    }
  })

  test('every invisible or control character in Unicode is covered', async () => {
    const chars = Array.from({ length: 0x10ffff }, (_, i) => i + 1) // Postgres cannot store U+0000
      .filter((code) => code < 0xd800 || code > 0xdfff) // halves of a character, not real ones
      .map((code) => String.fromCodePoint(code))
    const unsafe = chars.filter((char) => /[\p{Cc}\u2028-\u202E\u2066-\u2069]/u.test(char))
    const invisible = chars.filter(
      (char) =>
        /[\p{White_Space}\p{Default_Ignorable_Code_Point}]/u.test(char) && !unsafe.includes(char),
    )
    const clean = (text: string) => db.call(`select private.clean_text($1, 9999, 'bad')`, [text])

    await db.call('reset role')
    await expectError(clean(invisible.join('')), 'bad')
    for (const char of unsafe) await expectError(clean(`Au${char}ng`), 'bad')
  })

  test.each([
    ['Burmese with a zero-width space and joiners', 'မေ\u200Bသူ က\u200Cခ\u200Dဂ'],
    ['Thai', 'น้องฟ้า ไม่กินน้ำตาล'],
    ['a family emoji', '👨\u200D👩\u200D👧\u200D👦'],
    ['a heart, a keycap and the flag of Scotland', '❤\uFE0F 1\uFE0F⃣ 🏴\u{E0067}\u{E0062}\u{E0073}\u{E0063}\u{E0074}\u{E007F}'],
    ['Arabic with a direction mark', 'محمد\u200E 7'],
    ['an ordinary name', "Zoë O'Brien-Smith"],
  ])('%s is kept as it is', async (_, text) => {
    const pact = await read(null, await create(aung, { goal: text, dare: text, nickname: text }))
    expect(pact).toMatchObject({ goal: text, dare: text, members: [{ nickname: text }] })
  })

  test('my_pacts lists only the pacts you are in, newest first', async () => {
    expect(await myPacts(listMaker)).toEqual([])
    const older = await create(listMaker)
    // The test database's clock counts whole milliseconds, so two pacts can get the same time.
    await db.call('reset role')
    await db.call(
      `update public.pacts set created_at = created_at - interval '1 minute' where slug = $1`,
      [older],
    )
    const newer = await create(listFriend)
    await join(listMaker, newer)
    await create(listFriend)

    const pacts = await myPacts(listMaker)
    expect(pacts.map((pact) => pact.slug)).toEqual([newer, older])
    expect(pacts[0]).toEqual(await read(listMaker, newer))
  })
})

describe('joining and leaving', () => {
  test('joining twice changes nothing', async () => {
    const slug = await create(aung)
    await join(may, slug, ' May ')
    await join(may, slug, 'Someone else')
    expect(await nicknames(slug)).toEqual(['Aung', 'May'])
  })

  test('the nickname is checked when joining', async () => {
    const slug = await create(aung)
    for (const nickname of ['   ', null, 'x'.repeat(25)]) {
      await expectError(join(may, slug, nickname), 'bad_nickname')
    }
    await join(may, slug, 'x'.repeat(24))
  })

  test('only the ends of a nickname are trimmed, including invisible characters', async () => {
    const slug = await create(aung)
    const invisible = ' \t\n\r\u00A0\u3000\u200B\uFEFF'
    await expectError(join(may, slug, '\t\r\n\t'), 'bad_nickname')
    await expectError(join(may, slug, invisible), 'bad_nickname')
    // Burmese text uses zero-width spaces between words, so the one inside must stay.
    await join(may, slug, `${invisible}မေ\u200Bသူ${invisible}`)
    expect(await nicknames(slug)).toEqual(['Aung', 'မေ\u200Bသူ'])
  })

  test('a pact has at most 20 members', async () => {
    const slug = await create(users[0])
    for (const user of users.slice(1, 20)) await join(user, slug)
    await expectError(join(users[20], slug), 'full')
    await join(users[19], slug) // already in, so no error
    expect((await read(null, slug)).members.map((member) => member.id)).toEqual(
      Array.from({ length: 20 }, (_, i) => String(i + 1)),
    )
  })

  test('joining and leaving close when the start date begins', async () => {
    const slug = await create(aung)
    await db.setToday('2026-12-31')
    await join(may, slug, 'May')
    await db.setToday(START)
    await expectError(join(koko, slug), 'closed')
    await expectError(leave(may, slug), 'closed')
    await join(may, slug, 'Again') // already in, so no error
    expect(await nicknames(slug)).toEqual(['Aung', 'May'])
  })

  test('someone who left can join again before the start', async () => {
    const slug = await create(aung)
    await join(may, slug, 'May')
    await leave(may, slug)
    expect(await nicknames(slug)).toEqual(['Aung'])
    await join(may, slug, 'May again')
    expect(await nicknames(slug)).toEqual(['Aung', 'May again'])
  })

  test('leaving a pact you are not in removes nobody', async () => {
    const slug = await create(aung)
    await leave(koko, slug)
    expect(await nicknames(slug)).toEqual(['Aung'])
  })

  test('a link that does not exist', async () => {
    expect(await read(null, 'nope')).toBeNull()
    await expectError(join(may, 'nope'), 'not_found')
    await expectError(leave(may, 'nope'), 'not_found')
  })
})

describe('access', () => {
  test('someone signed out cannot create, join, leave or list', async () => {
    const slug = await create(aung)
    await expectDenied(create(null))
    await expectDenied(join(null, slug))
    await expectDenied(leave(null, slug))
    await expectDenied(myPacts(null))
  })

  test('a session without a user ID is not signed in', async () => {
    const slug = await create(aung)
    await db.call(`select set_config('request.jwt.claim.sub', '', false)`)
    for (const call of [
      `public.create_pact('No sugar', 'sing', '${START}', 'Aung')`,
      `public.join_pact('${slug}', 'Aung')`,
      `public.leave_pact('${slug}')`,
      `public.check_in('${slug}')`,
      `public.my_pacts()`,
    ]) {
      await expectError(db.call(`select ${call}`), 'not_signed_in')
    }
  })

  test('a session whose account was deleted is not signed in', async () => {
    const slug = await create(aung)
    const deleted = '00000000-0000-4000-8000-999999999999' // never had a row in auth.users
    await expectError(create(deleted), 'not_signed_in')
    await expectError(join(deleted, slug), 'not_signed_in')
    expect(await nicknames(slug)).toEqual(['Aung'])
  })

  test.each([
    { table: 'pacts', column: 'goal' },
    { table: 'members', column: 'nickname' },
    { table: 'check_ins', column: 'day' },
  ])('nobody can use the $table table directly', async ({ table, column }) => {
    await create(aung)
    for (const user of [null, aung]) {
      await db.as(user)
      await expectDenied(db.call(`select * from public.${table}`))
      await expectDenied(db.call(`insert into public.${table} default values`))
      await expectDenied(db.call(`update public.${table} set ${column} = ${column}`))
      await expectDenied(db.call(`delete from public.${table}`))
      await expectDenied(db.call(`truncate public.${table} cascade`)) // row-level security ignores this
    }
  })

  test('every table has row-level security', async () => {
    await db.call('reset role')
    const tables = await db.call(`
      select relname as name, relrowsecurity as secured from pg_class
      where relnamespace = 'public'::regnamespace and relkind = 'r' order by relname
    `)
    expect(tables).toEqual([
      { name: 'check_ins', secured: true },
      { name: 'members', secured: true },
      { name: 'pacts', secured: true },
    ])
  })

  test('only get_pact works signed out', async () => {
    await db.call('reset role')
    const functions = await db.call(`
      select
        proname as name,
        has_function_privilege('anon', oid, 'execute') as "signedOut",
        has_function_privilege('authenticated', oid, 'execute') as "signedIn"
      from pg_proc where pronamespace = 'public'::regnamespace order by proname
    `)
    expect(functions).toEqual([
      { name: 'check_in', signedOut: false, signedIn: true },
      { name: 'create_pact', signedOut: false, signedIn: true },
      { name: 'get_pact', signedOut: true, signedIn: true },
      { name: 'join_pact', signedOut: false, signedIn: true },
      { name: 'leave_pact', signedOut: false, signedIn: true },
      { name: 'my_pacts', signedOut: false, signedIn: true },
    ])
  })

  test('nobody can reach the private schema', async () => {
    for (const user of [null, aung]) {
      await db.as(user)
      await expectDenied(db.call('select private.today()'))
    }
  })
})

test('deleting an account removes that person, and the pact still works', async () => {
  const slug = await create(leaver, { nickname: 'Leaver' })
  await join(may, slug, 'May')
  await db.call('reset role')
  await db.call(
    `insert into public.check_ins (pact_id, user_id, day)
     select m.pact_id, m.user_id, p.start_date
     from public.members m join public.pacts p on p.id = m.pact_id where p.slug = $1`,
    [slug],
  )
  expect((await read(null, slug)).checkIns).toEqual([
    { memberId: '1', day: START },
    { memberId: '2', day: START },
  ])

  await db.call('reset role')
  await db.call('delete from auth.users where id = $1', [leaver])
  expect(await db.call('select 1 from public.check_ins where user_id = $1', [leaver])).toEqual([])
  expect(await read(may, slug)).toMatchObject({
    createdBy: null,
    members: [{ id: '1', nickname: 'May', isYou: true }],
    checkIns: [{ memberId: '1', day: START }],
  })
})
