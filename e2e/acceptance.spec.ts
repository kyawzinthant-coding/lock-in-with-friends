// Whole journeys and gaps, written from the spec and "Who sees what" in DESIGN.md, not from the code.
import type { Browser, BrowserContextOptions, Page } from '@playwright/test'
import type { PactData } from '../src/lib/pact-view'
import { crowd, people, type FakeSupabase } from './fake-supabase'
import { expect, test } from './test'

const { aung, may } = people
const [su, ko] = crowd
type Person = typeof aung
const NOT_SAVED = 'That didn’t save. Check your connection and try again.'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const heading = (page: Page, name: string) => page.getByRole('heading', { name })
const googleButton = (page: Page) => button(page, 'Continue with Google')
const checkInButton = (page: Page) => button(page, 'I did it today')
const nickname = (page: Page) => page.getByLabel('What do your friends call you?')
const header = (page: Page) => page.locator('header')
const panel = (page: Page) => page.getByRole('region', { name: 'You', exact: true }) // yours, on the board
// Your status in big letters. The button can say "Done today" too, but it is not a paragraph.
const yourStatus = (page: Page, text: string) => panel(page).getByRole('paragraph').filter({ hasText: new RegExp(`^${text}$`) })
const doneStatus = (page: Page) => yourStatus(page, 'Done today')
const inStamp = (page: Page) => page.getByText('You’re in', { exact: true })
const row = (page: Page, name: string) => page.getByRole('listitem').filter({ hasText: name })
const comeBack = (page: Page) => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))

const addDays = (date: string, days: number) => new Date(Date.parse(date) + days * 86_400_000).toISOString().slice(0, 10)
const bangkokToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' }).format(new Date())
const january = (day: number) => addDays('2026-12-31', day)

// A phone of its own, with its own cookies. "errors" collects crashes, such as a page that differs from
// what the server sent. "received" collects the text of everything the browser was sent.
async function newPhone(browser: Browser, options: BrowserContextOptions = {}) {
  const context = await browser.newContext(options)
  const page = await context.newPage()
  const errors: string[] = []
  const received: Promise<string>[] = []
  page.on('pageerror', (error) => errors.push(String(error)))
  page.on('response', (response) => received.push(response.text().catch(() => ''))) // redirects have no text
  return { page, context, errors, received }
}

async function signIn(page: Page, supabase: FakeSupabase, person: Person, path: string) {
  supabase.google = person
  await page.goto(path)
  await googleButton(page).click()
  await expect(googleButton(page)).toBeHidden()
}

async function makePact(supabase: FakeSupabase, others: Person[] = [may], goal = 'No sugar', dare = 'sing karaoke') {
  await supabase.setToday('2026-12-23')
  const slug = await supabase.as<string>(aung, 'create_pact', { goal, dare, start_date: '2027-01-01', nickname: 'Captain' })
  for (const [i, person] of others.entries()) await supabase.as(person, 'join_pact', { slug, nickname: `Pal ${i + 1}` })
  return { slug, pact: `/p/${slug}` }
}

async function daysOf(supabase: FakeSupabase, person: Person, slug: string) {
  const { members, checkIns } = await supabase.as<PactData>(person, 'get_pact', { slug })
  const you = members.find((member) => member.isYou)
  return checkIns.filter(({ memberId }) => memberId === you?.id).map(({ day }) => day)
}

test('three friends, from Create to the end: the first one out owes the dare', async ({ browser, supabase, request }) => {
  test.setTimeout(90_000)
  const phones = { aung: await newPhone(browser), may: await newPhone(browser), su: await newPhone(browser) }
  const [a, m, s] = [phones.aung.page, phones.may.page, phones.su.page]
  const start = addDays(bangkokToday(), 1)
  const onDay = (day: number) => supabase.setToday(addDays(start, day - 1))
  const checkIn = async (page: Page, day: number) => {
    await page.reload()
    await expect(header(page)).toContainText(`Day ${day} of 30`)
    await checkInButton(page).click()
    await expect(doneStatus(page)).toBeVisible()
  }

  await signIn(a, supabase, aung, '/new')
  await a.getByLabel('Goal').fill('No sugar')
  await a.getByLabel('Dare').fill('sing karaoke')
  await a.getByLabel('First day').fill(start)
  await a.getByLabel('Your nickname').fill('Captain')
  await button(a, 'Create challenge').click()
  await expect(a).toHaveURL(/\/p\/\w+$/)
  const pact = new URL(a.url()).pathname
  const slug = pact.replace('/p/', '')
  await expect(heading(a, 'Only you so far')).toBeVisible()

  for (const [page, person, name] of [[m, may, 'Em'], [s, su, 'Sweet']] as const) {
    await page.goto(pact)
    await expect(page.getByText('Captain wants you in')).toBeVisible()
    await expect(page.getByText('Starts tomorrow')).toBeVisible()
    await signIn(page, supabase, person, pact)
    await nickname(page).fill(name)
    await button(page, 'I’m in').click()
    await expect(page.getByRole('listitem').last()).toHaveText(`${name} You`)
  }
  await expect(checkInButton(s)).toBeHidden() // not before the start

  await onDay(1)
  for (const page of [a, m, s]) await checkIn(page, 1)
  await expect(s.getByRole('listitem')).toHaveCount(2) // the others
  await expect(panel(s)).toContainText('Sweet You')

  // Su stops here. Days 2 and 3 are misses once they have ended.
  for (const day of [2, 3, 4]) {
    await onDay(day)
    for (const page of [a, m]) await checkIn(page, day)
  }
  await s.reload()
  await expect(panel(s)).toContainText('1 life left') // day 4 is still open
  await expect(checkInButton(s)).toBeVisible()

  // The third miss is day 4.
  await onDay(5)
  await s.reload()
  await expect(yourStatus(s, 'Game over')).toBeVisible()
  await expect(panel(s)).toContainText('Out on day 4')
  await expect(panel(s).getByText('You owe the dare')).toBeVisible()
  await expect(checkInButton(s)).toBeHidden()
  await checkIn(a, 5)
  await expect(row(a, 'Sweet')).toContainText('Owes the dare')
  await expect(a.getByText('sing karaoke')).toBeVisible()

  // May stops after day 4. Days 5, 6 and 7 are the misses, so on day 8 only Aung is left.
  for (const day of [6, 7]) {
    await onDay(day)
    await checkIn(a, day)
  }
  await onDay(8)
  for (const page of [a, m, s]) {
    await page.reload()
    await expect(page.getByText('Captain won')).toBeVisible()
    await expect(page.getByText('Sweet owes the dare:')).toBeVisible()
    await expect(row(page, 'Em')).toContainText('Out on day 7')
    await expect(checkInButton(page)).toBeHidden()
  }
  await a.goto('/')
  await expect(a.getByRole('link', { name: 'No sugar' })).toContainText('Finished. You won')

  // A stranger's Home does not list it, and nobody was sent anything private about anybody.
  const stranger = await newPhone(browser)
  supabase.google = ko
  await stranger.page.goto('/')
  await button(stranger.page, 'Sign in with Google').click()
  await expect(heading(stranger.page, 'No challenges yet')).toBeVisible()
  await stranger.page.goto(pact)
  await expect(stranger.page.getByText('Captain won')).toBeVisible()

  const everyone = [aung, may, su, ko]
  const secrets = everyone.flatMap(({ id, email, photo }) => [id, email, photo])
  for (const [phone, owner] of [[phones.aung, aung], [phones.may, may], [phones.su, su], [stranger, ko]] as const) {
    const text = (await Promise.all(phone.received)).join('\n')
    expect(text).toContain(slug) // the pages really were recorded
    const names = everyone.filter((person) => person !== owner).map(({ name }) => name)
    for (const secret of [...secrets, ...names]) expect(text.includes(secret), `${owner.name} got "${secret}"`).toBe(false)
    expect(phone.errors).toEqual([])
    await phone.context.close()
  }
  const preview = await (await request.get(pact, { headers: { 'user-agent': 'facebookexternalhit/1.1' } })).text()
  for (const secret of [...secrets, ...everyone.map(({ name }) => name)]) expect(preview).not.toContain(secret)
  expect(preview).toMatch(/<meta name="robots" content="noindex/)
})

test('two people go out on the same first day: both owe it, a later one does not', async ({ page, supabase }) => {
  const { slug, pact } = await makePact(supabase, [may, su, ko, crowd[2]])
  const lastDay = new Map([[aung, 9], [may, 1], [su, 1], [ko, 3], [crowd[2], 8]])
  for (let day = 1; day <= 9; day++) {
    await supabase.setToday(january(day))
    for (const [person, last] of lastDay) if (day <= last) await supabase.as(person, 'check_in', { slug })
  }
  await page.goto(pact)
  // Still in first, by check-ins. Then those who are out, latest first.
  await expect(page.getByRole('listitem')).toHaveText([/^Captain/, /^Pal 4/, /^Pal 3/, /^Pal [12]/, /^Pal [12]/])
  await expect(row(page, 'Pal 1')).toContainText('Owes the dare')
  await expect(row(page, 'Pal 2')).toContainText('Owes the dare')
  await expect(row(page, 'Pal 3')).toContainText('Out on day 6')
  await expect(row(page, 'Pal 3')).not.toContainText('Owes the dare')
})

test('the same person on two phones: the second tap is harmless', async ({ browser, supabase }) => {
  const { slug, pact } = await makePact(supabase)
  await supabase.setToday(january(1))
  const first = await newPhone(browser)
  const second = await newPhone(browser)
  await signIn(first.page, supabase, may, pact)
  await signIn(second.page, supabase, may, pact)
  await checkInButton(first.page).click()
  await expect(doneStatus(first.page)).toBeVisible()
  await checkInButton(second.page).click()
  await expect(button(second.page, 'Done today')).toBeVisible()
  await expect(second.page.getByText(NOT_SAVED)).toBeHidden()
  expect(await daysOf(supabase, may, slug)).toEqual([january(1)])
  await first.context.close()
  await second.context.close()
})

test.describe('days change at midnight in Bangkok', () => {
  for (const timezoneId of ['America/Los_Angeles', 'Pacific/Kiritimati', 'UTC']) {
    test(`with a phone set to ${timezoneId}`, async ({ browser, supabase, db }) => {
      const { slug, pact } = await makePact(supabase)
      // The real rule for "today", at a moment the test picks.
      const setNow = async (moment: string) => {
        await db.call('reset role')
        await db.call(
          `create or replace function private.today() returns date language sql stable as $$ select private.bangkok_day('${moment}'::timestamptz) $$`,
        )
      }
      const phone = await newPhone(browser, { timezoneId })
      const { page } = phone

      await setNow('2026-12-31T16:59:59Z') // 23:59:59 in Bangkok
      await page.clock.install({ time: '2026-12-31T16:50:00Z' })
      await signIn(page, supabase, may, pact)
      await expect(page.getByText('Starts tomorrow')).toBeVisible()
      await setNow('2026-12-31T17:00:00Z') // 00:00 on Jan 1
      await page.reload()
      await expect(header(page)).toContainText('Day 1 of 30')
      await checkInButton(page).click()
      await expect(doneStatus(page)).toBeVisible()
      expect(await daysOf(supabase, may, slug)).toEqual(['2027-01-01'])

      // The board is left open over the next midnight in Bangkok, and changes by itself.
      await page.clock.setSystemTime('2027-01-01T16:50:00Z')
      await setNow('2027-01-01T16:50:00Z')
      await page.reload()
      await expect(doneStatus(page)).toBeVisible()
      await setNow('2027-01-01T17:00:30Z')
      await page.clock.runFor('12:00')
      await expect(header(page)).toContainText('Day 2 of 30')
      await expect(checkInButton(page)).toBeVisible()
      expect(phone.errors).toEqual([])
      await phone.context.close()
    })
  }

  test('Create offers days in Bangkok, also on a phone elsewhere with a wrong clock', async ({ browser, supabase }) => {
    const tomorrow = addDays(bangkokToday(), 1)
    for (const [timezoneId, daysOff] of [['America/Los_Angeles', 0], ['Pacific/Kiritimati', 0], ['Asia/Bangkok', 40]] as const) {
      const phone = await newPhone(browser, { timezoneId })
      const { page } = phone
      await page.clock.setSystemTime(Date.now() + daysOff * 86_400_000)
      await signIn(page, supabase, aung, '/new?goal=No+sugar&dare=sing')
      const firstDay = page.getByLabel('First day')
      await expect(firstDay).toHaveAttribute('min', tomorrow)
      await expect(firstDay).toHaveAttribute('max', addDays(tomorrow, 29))
      await firstDay.fill(tomorrow)
      await button(page, 'Create challenge').click()
      await expect(page.getByText('Starts tomorrow')).toBeVisible()
      expect(phone.errors).toEqual([])
      await phone.context.close()
    }
  })
})

test.describe('the check-in is saved, and then the page does not load', () => {
  // Fails the reads that come after the check-in reached the database. "allowed" of them still work.
  function failReadsAfterCheckIn(supabase: FakeSupabase, allowed = 0) {
    let saved = false
    let reads = 0
    supabase.failing = Object.assign(/after check_in/, {
      test(address: string) {
        if (address.includes('check_in')) saved = true
        return saved && address.includes('get_pact') && ++reads > allowed
      },
    })
  }

  for (const allowed of [0, 1]) {
    test.describe(`${allowed} more reads work`, () => {
      let slug: string

      test.beforeEach(async ({ page, supabase }) => {
        const made = await makePact(supabase)
        slug = made.slug
        await supabase.setToday(january(1))
        await signIn(page, supabase, may, made.pact)
        failReadsAfterCheckIn(supabase, allowed)
        await checkInButton(page).click()
        await expect(button(page, 'Try again').or(button(page, 'Done today'))).toBeVisible()
        expect(await daysOf(supabase, may, slug)).toEqual([january(1)])
      })

      test('nothing says that it was not saved', async ({ page }) => {
        await expect(page.getByText(NOT_SAVED)).toBeHidden()
      })

      test('there is a way back to "Done today"', async ({ page, supabase }) => {
        supabase.failing = null
        const retry = button(page, 'Try again')
        if (await retry.isVisible()) await retry.click()
        await expect(doneStatus(page)).toBeVisible()
        await expect(button(page, 'Done today')).toBeVisible()
        expect(await daysOf(supabase, may, slug)).toEqual([january(1)])
      })
    })
  }

  test('reloading by hand while it is down: a clear message, then "Done today"', async ({ page, supabase }) => {
    const { pact } = await makePact(supabase)
    await supabase.setToday(january(1))
    await signIn(page, supabase, may, pact)
    await checkInButton(page).click()
    await expect(doneStatus(page)).toBeVisible()
    supabase.failing = /get_pact/
    await page.reload()
    await expect(heading(page, 'That didn’t load')).toBeVisible()
    supabase.failing = null
    await button(page, 'Try again').click()
    await expect(doneStatus(page)).toBeVisible()
    await expect(checkInButton(page)).toBeHidden()
  })
})

test.describe('joining at the edges', () => {
  test('two people tap for the last spot at once: one gets it. When someone leaves, the other can join', async ({ browser, supabase }) => {
    const { slug, pact } = await makePact(supabase, crowd.slice(0, 18)) // 19 with Aung
    const one = await newPhone(browser)
    const two = await newPhone(browser)
    await signIn(one.page, supabase, may, pact)
    await signIn(two.page, supabase, crowd[18], pact)
    await Promise.all([one, two].map(({ page }) => button(page, 'I’m in').click()))
    const full = (page: Page) => heading(page, 'This challenge is full')
    for (const { page } of [one, two]) await expect(inStamp(page).or(full(page))).toBeVisible()
    const winners = [await inStamp(one.page).isVisible(), await inStamp(two.page).isVisible()]
    expect(winners.filter(Boolean)).toHaveLength(1)
    expect((await supabase.as<PactData>(aung, 'get_pact', { slug })).members).toHaveLength(20)

    const [winner, loser] = winners[0] ? [one.page, two.page] : [two.page, one.page]
    await button(winner, 'Leave this challenge').click()
    await expect(button(winner, 'I’m in')).toBeVisible()
    await comeBack(loser)
    await button(loser, 'I’m in').click()
    await expect(inStamp(loser)).toBeVisible()
    await one.context.close()
    await two.context.close()
  })

  test('someone who left cannot come back after the start, only watch', async ({ page, supabase }) => {
    const { slug, pact } = await makePact(supabase, [may, su])
    await supabase.as(may, 'leave_pact', { slug })
    await supabase.setToday(january(1))
    await signIn(page, supabase, may, pact)
    await expect(page.getByText('Too late to join, but you can watch.')).toBeVisible()
    await expect(button(page, 'I’m in')).toBeHidden()
    await expect(page.getByRole('listitem')).toHaveCount(2)
  })

  test('the creator alone on the first day: it did not start, and there is nothing to check in to', async ({ page, supabase }) => {
    const { slug, pact } = await makePact(supabase, [may])
    await supabase.setToday('2026-12-31')
    await supabase.as(may, 'leave_pact', { slug })
    await signIn(page, supabase, aung, pact)
    await supabase.setToday(january(1))
    await page.reload()
    await expect(heading(page, 'This challenge didn’t start')).toBeVisible()
    await expect(checkInButton(page)).toBeHidden()
    await expect(page.getByRole('link', { name: 'Start a challenge' })).toBeVisible()
  })

  test('a full pact, signed out: "Start a challenge" and a way in for members', async ({ page, supabase }) => {
    const { pact } = await makePact(supabase, crowd)
    await page.goto(pact)
    await expect(page.getByRole('link', { name: 'Start a challenge' })).toBeVisible()
    await expect(page.getByText('Already in? Sign in.')).toBeVisible()
    await signIn(page, supabase, crowd[4], pact)
    await expect(inStamp(page)).toBeVisible()
  })
})

test('wrong links say so, and never show a broken page', async ({ page, supabase }) => {
  const { slug } = await makePact(supabase)
  const wrong = [slug.slice(0, -1), `${slug}x`, 'x'.repeat(3000), '%3Cscript%3E', '%00', '..%2F..%2Fnew', "'%20or%201=1--", '%F0%9F%8D%AD', '%E1%80%80']
  for (const end of wrong) {
    const response = await page.goto(`/p/${end}`)
    expect.soft(response?.status(), end.slice(0, 40)).toBe(404)
    await expect.soft(heading(page, 'No challenge here'), end.slice(0, 40)).toBeVisible()
  }
  expect((await page.goto('/nothing-here'))?.status()).toBe(404)
})

test('a link with a broken % code gets a clear page too, not a server error', async ({ page }) => {
  expect((await page.goto('/p/%E0%A4%A'))?.status()).toBeLessThan(500)
  await expect(page.getByRole('link').first()).toBeVisible() // a way on
})

test('the preview of a running pact does not say that it still has to start', async ({ request, supabase }) => {
  const { pact } = await makePact(supabase)
  await supabase.setToday(january(2))
  const html = await (await request.get(pact, { headers: { 'user-agent': 'facebookexternalhit/1.1' } })).text()
  const description = html.match(/<meta property="og:description" content="([^"]*)"/)?.[1]
  expect(description).toContain('sing karaoke')
  expect(description).not.toMatch(/starts/i)
})

test.describe('text people type', () => {
  const texts = [
    { kind: 'HTML', goal: '<img src=x onerror=window.hacked=1>', dare: '</script><script>window.hacked=1</script>', name: '<b>"Bo" & \'Co\'</b>' },
    { kind: 'emoji', goal: '🍭🚫 👨‍👩‍👧‍👦 no sugar 🇲🇲', dare: '🎤💃🏽 karaoke ❤️‍🔥', name: '👩🏽‍🚀 Zed' },
    { kind: 'long, without spaces', goal: 'W'.repeat(60), dare: 'M'.repeat(80), name: 'W'.repeat(24) },
    { kind: 'right-to-left', goal: 'بدون سكر لمدة ثلاثين يوما', dare: 'لازم يغني كاريوكي', name: 'محمد 123' },
  ]
  for (const { kind, goal, dare, name } of texts) {
    test(`${kind}: shown as typed on every screen, at 320 pixels`, async ({ browser, supabase, request }) => {
      const phone = await newPhone(browser, { viewport: { width: 320, height: 568 } })
      const { page } = phone
      const expectFine = async () => {
        const main = page.getByRole('main')
        await expect(main.or(page.locator('body')).first()).toContainText(goal)
        const right = await page.evaluate(() =>
          Math.max(...[...document.querySelectorAll('body *')].map((element) => element.getBoundingClientRect().right)),
        )
        expect.soft(right, page.url()).toBeLessThanOrEqual(320)
        expect(await page.evaluate(() => 'hacked' in window)).toBe(false)
      }
      const start = addDays(bangkokToday(), 1)
      await signIn(page, supabase, aung, '/new')
      await page.getByLabel('Goal').fill(goal)
      await page.getByLabel('Dare').fill(dare)
      await page.getByLabel('First day').fill(start)
      await page.getByLabel('Your nickname').fill(name)
      await button(page, 'Create challenge').click()
      await expect(page).toHaveURL(/\/p\/\w+$/)
      const pact = new URL(page.url()).pathname
      const slug = pact.replace('/p/', '')
      await expect(page.getByRole('listitem')).toHaveText(`${name} You`)
      await expect(page.getByText(dare)).toBeVisible()
      await expectFine() // waiting

      await page.goto('/')
      await expect(page.getByRole('listitem')).toContainText(goal)
      await expectFine() // Home

      await phone.context.clearCookies()
      await page.goto(pact)
      await expect(page.getByText(`${name} wants you in`)).toBeVisible()
      await expect(page.getByText(dare)).toBeVisible()
      await expectFine() // invite

      const html = await (await request.get(pact, { headers: { 'user-agent': 'facebookexternalhit/1.1' } })).text()
      expect(html).not.toContain('<img src=x')
      expect(html).not.toContain('<script>window.hacked')
      if (kind !== 'HTML') expect(html).toContain(`<meta property="og:title" content="${goal}"`)

      await supabase.as(may, 'join_pact', { slug, nickname: 'May' })
      await supabase.setToday(start)
      await page.reload()
      await expect(row(page, name)).toBeVisible()
      await expect(page.getByText(dare)).toBeVisible()
      await expectFine() // the board
      expect(phone.errors).toEqual([])
      await phone.context.close()
    })
  }

  test('a nickname of 24 emoji is 24 characters', async ({ page, supabase }) => {
    const { pact } = await makePact(supabase, [])
    await signIn(page, supabase, may, pact)
    await nickname(page).fill('🍭'.repeat(24))
    await button(page, 'I’m in').click()
    await expect(page.getByRole('listitem').last()).toHaveText(`${'🍭'.repeat(24)} You`)
  })

  test('a huge paste, and a character that flips the text around it: say so at the box, save nothing', async ({ page, supabase }) => {
    const { slug, pact } = await makePact(supabase, [])
    await signIn(page, supabase, may, pact)
    for (const text of ['x'.repeat(100_000), 'May\u202Egnp']) {
      await nickname(page).fill(text)
      await button(page, 'I’m in').click()
      await expect(nickname(page)).toHaveAttribute('aria-invalid', 'true')
      await expect(nickname(page)).toHaveValue(text)
      await expect(page.getByText(NOT_SAVED)).toBeHidden()
    }
    expect((await supabase.as<PactData>(aung, 'get_pact', { slug })).members).toHaveLength(1)
  })
})

test.describe('in-app browsers', () => {
  const iPhone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)'
  const android = 'Mozilla/5.0 (Linux; Android 15; SM-S918B Build/AP3A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36'
  const inside = {
    'Messenger on iPhone': `${iPhone} Mobile/15E148 [FBAN/MessengerForiOS;FBAV/480.0.0.30.109;FBBV/660000000;FBDV/iPhone15,2]`,
    'Messenger on Android': `${android} [FB_IAB/Orca-Android;FBAV/485.0.0.66.71;]`,
    'TikTok on iPhone': `${iPhone} Mobile/15E148 musical_ly_37.8.0 JsSdk/2.0 NetType/WIFI Channel/App Store ByteLocale/en Region/TH BytedanceWebview/d8a21c6`,
    'TikTok on Android': `${android} trill_370802 JsSdk/1.0 NetType/WIFI AppName/musical_ly BytedanceWebview/d8a21c6`,
    'Instagram on iPhone': `${iPhone} Mobile/22F76 Instagram 360.0.0.30.109 (iPhone15,2; iOS 18_5; en_US; en; scale=3.00; 1179x2556)`,
  }
  for (const [app, userAgent] of Object.entries(inside)) {
    test(app, async ({ browser, supabase }) => {
      const { pact } = await makePact(supabase)
      const { page, context } = await newPhone(browser, { userAgent })
      await page.goto(pact)
      await expect(page.getByText('Open in your browser to join')).toBeVisible()
      await expect(button(page, 'Copy link')).toBeVisible()
      await expect(googleButton(page)).toBeHidden()

      await page.goto('/')
      await expect(page.getByText('Open in your browser to start')).toBeVisible()
      await expect(button(page, 'Copy link')).toBeVisible()
      await expect(page.getByRole('link', { name: 'Start a challenge' })).toBeHidden()
      await expect(button(page, 'Sign in with Google')).toBeHidden()
      await context.close()
    })
  }

  test('Safari and Chrome on a phone get the Google button', async ({ browser, supabase }) => {
    const { pact } = await makePact(supabase)
    const android = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
    for (const userAgent of [`${iPhone} Version/18.5 Mobile/15E148 Safari/604.1`, android]) {
      const { page, context } = await newPhone(browser, { userAgent })
      await page.goto(pact)
      await expect(googleButton(page)).toBeVisible()
      await context.close()
    }
  })
})

test('every button and link is at least 44 pixels, and boxes use at least 16px text', async ({ page, supabase }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  const { pact } = await makePact(supabase, [may, su])
  const check = async (screen: string) => {
    const small = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('a, button, input, textarea')].flatMap((element) => {
        const { width, height } = element.getBoundingClientRect()
        if (!width || !height || getComputedStyle(element).visibility === 'hidden') return []
        const what = `${element.tagName} "${element.textContent}" ${Math.round(width)}x${Math.round(height)}`
        const isBox = element.matches('input, textarea')
        const isSmall = width < 44 || height < 44 || (isBox && parseFloat(getComputedStyle(element).fontSize) < 16)
        return isSmall ? [what] : []
      }),
    )
    expect.soft(small, screen).toEqual([])
  }
  await page.goto('/')
  await expect(button(page, 'Sign in with Google')).toBeVisible()
  await check('Home, signed out')
  await page.goto('/privacy')
  await expect(page.getByText(/delete/i).first()).toBeVisible()
  await check('Privacy')
  await page.goto(pact)
  await expect(googleButton(page)).toBeVisible()
  await check('Invite')
  await signIn(page, supabase, ko, pact)
  await expect(nickname(page)).toBeVisible()
  await check('Join')
  await page.goto('/new')
  await expect(button(page, 'Create challenge')).toBeVisible()
  await check('Create')
  await page.context().clearCookies()
  await signIn(page, supabase, may, pact)
  await expect(inStamp(page)).toBeVisible()
  await check('Waiting')
  await page.goto('/')
  await expect(heading(page, 'Your challenges')).toBeVisible()
  await check('Home, signed in')
  await supabase.setToday(january(1))
  await page.goto(pact)
  await expect(checkInButton(page)).toBeInViewport({ ratio: 1 })
  await check('Board')
})

test('the app can be added to the home screen', async ({ page, request }) => {
  await page.goto('/')
  const link = await page.locator('link[rel="manifest"]').getAttribute('href')
  const manifest = await (await request.get(link!)).json()
  expect(manifest.name ?? manifest.short_name).toBeTruthy()
  expect(manifest.icons.length).toBeGreaterThan(0)
  for (const { src } of manifest.icons) expect((await request.get(src)).status()).toBe(200)
})
