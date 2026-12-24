import type { Page } from '@playwright/test'
import type { PactData } from '../src/lib/pact-view'
import { crowd, people, type FakeSupabase } from './fake-supabase'
import { expect, test } from './test'

const { aung, may } = people
const NOT_SAVED = 'That didn’t save. Check your connection and try again.'
const TOO_LATE = 'Too late for yesterday. It’s a new day now.'
const WARNING = 'One more miss and you’re out'
const YESTERDAY_SAVED = 'Yesterday is saved. It’s a new day now.'
const LINE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Line/14.0.0'

let slug: string
let pact: string // the address of a pact with Aung and May

test.beforeEach(async ({ supabase }) => {
  await supabase.setToday('2026-12-23')
  const input = { goal: 'No sugar', dare: 'sing karaoke', start_date: '2027-01-01', nickname: 'Aung' }
  slug = await supabase.as<string>(aung, 'create_pact', input)
  pact = `/p/${slug}`
  await supabase.as(may, 'join_pact', { slug, nickname: 'May' })
})

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const googleButton = (page: Page) => button(page, 'Continue with Google')
const checkInButton = (page: Page) => button(page, 'I did it today')
const doneButton = (page: Page) => button(page, 'Done today')
const row = (page: Page, name: string) => page.getByRole('listitem').filter({ hasText: name })
const bar = (page: Page) => page.locator('div', { has: checkInButton(page) }).last() // the innermost one
const header = (page: Page) => page.locator('header')
const doneStamp = (page: Page) => header(page).getByText('Done', { exact: true })
const emptyStamp = (page: Page) => header(page).getByText('Not yet today')
const outStamp = (page: Page) => header(page).getByText('Out', { exact: true })

const january = (day: number) => new Date(Date.UTC(2027, 0, day)).toISOString().slice(0, 10)

// One line per person, starting on day 1: "x" is a check-in, "." is none. Then it is "today", a day of the pact.
async function play(supabase: FakeSupabase, today: number, lines: { aung?: string; may?: string }) {
  for (let day = 1; day <= today; day++) {
    await supabase.setToday(january(day))
    if (lines.aung?.[day - 1] === 'x') await supabase.as(aung, 'check_in', { slug })
    if (lines.may?.[day - 1] === 'x') await supabase.as(may, 'check_in', { slug })
  }
}

async function openAs(page: Page, supabase: FakeSupabase, person: typeof aung) {
  supabase.google = person
  await page.goto(pact)
  await googleButton(page).click()
  await expect(googleButton(page)).toBeHidden()
}

const comeBack = (page: Page) => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))

// The days May has checked in.
async function mayDays(supabase: FakeSupabase) {
  const { members, checkIns } = await supabase.as<PactData>(may, 'get_pact', { slug })
  const you = members.find((member) => member.isYou)
  return checkIns.filter(({ memberId }) => memberId === you?.id).map(({ day }) => day)
}

// Counts how often each animation starts. It keeps counting after a reload.
async function countAnimations(page: Page) {
  const started: string[] = []
  await page.exposeFunction('animationStarted', (name: string) => started.push(name))
  await page.addInitScript(() => {
    const { animationStarted } = window as unknown as { animationStarted: (name: string) => void }
    document.addEventListener('animationstart', (event) => animationStarted(event.animationName))
  })
  return started
}

// Holds every check-in until "letGo" is called, and counts them.
async function holdCheckIns(page: Page) {
  const held = { calls: 0, letGo: () => {} }
  const wait = new Promise<void>((resolve) => (held.letGo = resolve))
  await page.route(`**${pact}`, async (route) => {
    if (route.request().method() !== 'POST') return route.continue()
    held.calls++
    await wait
    await route.continue()
  })
  return held
}

test('check in: the stamp drops once, the count goes up, and a reload shows the same without moving', async ({ page, supabase }) => {
  await play(supabase, 12, { aung: 'xxxxxxxxxxxx', may: 'xxxxxx.xxxx' })
  const animations = await countAnimations(page)
  await openAs(page, supabase, may)
  await expect(header(page)).toContainText('Day 12 of 30')
  await expect(emptyStamp(page)).toBeVisible()
  await expect(row(page, 'May')).toContainText('May You')
  await expect(row(page, 'May')).toContainText('Not yet today')
  await expect(row(page, 'May')).toContainText('10 check-ins')
  await expect(row(page, 'May').getByRole('img', { name: '1 miss' })).toBeVisible()

  await checkInButton(page).click()
  await expect(doneStamp(page)).toBeVisible()
  await expect(emptyStamp(page)).toBeHidden()
  await expect(doneButton(page)).toHaveAttribute('aria-disabled', 'true')
  await expect(doneButton(page)).toBeFocused()
  await expect(page.getByRole('status').filter({ hasText: 'Your check-in is saved.' })).toBeAttached()
  await expect(row(page, 'May')).toContainText('Done today')
  await expect(row(page, 'May')).toContainText('11 check-ins')
  expect(await mayDays(supabase)).toContain(january(12))
  await expect.poll(() => animations).toEqual(['stamp', 'hit'])

  await comeBack(page)
  await page.waitForTimeout(500)
  await page.reload()
  await expect(doneStamp(page)).toBeVisible()
  await expect(doneButton(page)).toBeVisible()
  await expect(page.getByText('Your check-in is saved.')).toBeHidden()
  await page.waitForTimeout(500)
  expect(animations).toEqual(['stamp', 'hit'])
})

test('the stamp starts very large, but the phone never zooms out for it', async ({ page, supabase }) => {
  await play(supabase, 1, {})
  await openAs(page, supabase, may)
  const widths = page.evaluate(async () => {
    const seen = new Set<number>()
    let last = 0
    document.addEventListener('animationstart', () => (last = performance.now() + 400), { once: true })
    while (!last || performance.now() < last) {
      await new Promise(requestAnimationFrame)
      seen.add(window.innerWidth)
    }
    return [...seen]
  })
  await checkInButton(page).click()
  expect(await widths).toEqual([page.viewportSize()!.width])
})

test('with reduced motion, the stamp is there at once', async ({ page, supabase }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await play(supabase, 1, {})
  const animations = await countAnimations(page)
  await openAs(page, supabase, may)
  await checkInButton(page).click()
  await expect(doneStamp(page)).toBeVisible()
  await page.waitForTimeout(500)
  expect(animations).toEqual([])
})

test('nothing says "done" while it saves, and a double tap saves once', async ({ page, supabase }) => {
  await play(supabase, 1, {})
  await openAs(page, supabase, may)
  const held = await holdCheckIns(page)
  await checkInButton(page).dblclick()
  await expect(button(page, 'Saving…')).toHaveAttribute('aria-disabled', 'true')
  await button(page, 'Saving…').press('Enter')
  await expect(emptyStamp(page)).toBeVisible()
  await expect(doneStamp(page)).toBeHidden()
  await expect(page.getByText('Done today')).toBeHidden()

  held.letGo()
  await expect(doneStamp(page)).toBeVisible()
  await doneButton(page).click({ force: true })
  await page.waitForTimeout(300)
  expect(held.calls).toBe(1)
})

for (const cause of ['the connection drops', 'Supabase is down']) {
  test(`${cause}: "Try again", no stamp, and the next try works`, async ({ page, supabase }) => {
    await play(supabase, 1, {})
    await openAs(page, supabase, may)
    if (cause === 'Supabase is down') supabase.failing = /check_in/
    else await page.route(`**${pact}`, (route) => route.abort())
    await checkInButton(page).click()
    await expect(page.getByText(NOT_SAVED)).toBeVisible()
    await expect(button(page, 'Try again')).toBeFocused()
    await expect(emptyStamp(page)).toBeVisible()
    await expect(doneStamp(page)).toBeHidden()

    supabase.failing = null
    await page.unrouteAll()
    await button(page, 'Try again').click()
    await expect(doneStamp(page)).toBeVisible()
    await expect(page.getByText(NOT_SAVED)).toBeHidden()
  })
}

test.describe('the check-in is saved, but the answer gets lost', () => {
  let animations: string[]

  test.beforeEach(async ({ page, supabase }) => {
    await play(supabase, 5, { aung: 'xxxxx', may: 'xxxx' })
    animations = await countAnimations(page)
    await openAs(page, supabase, may)
    await page.route(`**${pact}`, async (route) => {
      if (route.request().method() === 'POST') await route.fetch()
      await route.abort()
    })
    await checkInButton(page).click()
    await expect(page.getByText(NOT_SAVED)).toBeVisible()
    expect(await mayDays(supabase)).toHaveLength(5)
    await page.unrouteAll()
  })

  test('"Try again" shows it as saved, once', async ({ page, supabase }) => {
    await button(page, 'Try again').click()
    await expect(doneStamp(page)).toBeVisible()
    expect(await mayDays(supabase)).toHaveLength(5)
  })

  test('coming back shows it as saved, without the message and without the animation', async ({ page }) => {
    await comeBack(page)
    await expect(doneStamp(page)).toBeVisible()
    await expect(page.getByText(NOT_SAVED)).toBeHidden()
    await page.waitForTimeout(500)
    expect(animations).toEqual([])
  })

  test('"Try again" after midnight does not say that yesterday was missed', async ({ page, supabase }) => {
    await supabase.setToday(january(6))
    await button(page, 'Try again').click()
    await expect(page.getByText(YESTERDAY_SAVED)).toBeVisible()
    await expect(header(page)).toContainText('Day 6 of 30')
    await expect(row(page, 'May').getByRole('img', { name: '0 misses' })).toBeVisible()
    await checkInButton(page).click()
    await expect(doneStamp(page)).toBeVisible()
    await expect(page.getByText(YESTERDAY_SAVED)).toBeHidden()
  })
})

test.describe('a new day', () => {
  test('done, then coming back to the open tab the next day: the button is back', async ({ page, supabase }) => {
    await play(supabase, 5, { aung: 'xxxxx', may: 'xxxx' })
    await openAs(page, supabase, may)
    await checkInButton(page).click()
    await expect(doneStamp(page)).toBeVisible()

    await supabase.setToday(january(6))
    await comeBack(page)
    await expect(checkInButton(page)).toBeVisible()
    await expect(header(page)).toContainText('Day 6 of 30')
    await expect(emptyStamp(page)).toBeVisible()
    await checkInButton(page).click()
    await expect(doneStamp(page)).toBeVisible()
    expect(await mayDays(supabase)).toHaveLength(6)
  })

  test('a board that stays on the screen past midnight in Bangkok gets the new day by itself', async ({ page, supabase }) => {
    await play(supabase, 5, { aung: 'xxxxx', may: 'xxxxx' })
    await page.clock.install({ time: '2027-01-05T23:50:00+07:00' })
    await openAs(page, supabase, may)
    await page.clock.runFor('08:00')
    await expect(doneStamp(page)).toBeVisible()

    await supabase.setToday(january(6))
    await page.clock.runFor('04:00')
    await expect(checkInButton(page)).toBeVisible()
    await expect(header(page)).toContainText('Day 6 of 30')
  })

  test('tapping after midnight: say that it is too late for yesterday, and show the new day', async ({ page, supabase }) => {
    await play(supabase, 5, { aung: 'xxxxx', may: 'xxxx' })
    await openAs(page, supabase, may)
    await supabase.setToday(january(6))
    await checkInButton(page).click()
    await expect(page.getByRole('alert').filter({ hasText: TOO_LATE })).toBeVisible()
    await expect(header(page)).toContainText('Day 6 of 30')
    await expect(emptyStamp(page)).toBeVisible()
    await expect(row(page, 'May').getByRole('img', { name: '1 miss' })).toBeVisible()
    expect(await mayDays(supabase)).not.toContain(january(6))

    await checkInButton(page).click()
    await expect(doneStamp(page)).toBeVisible()
    await expect(page.getByText(TOO_LATE)).toBeHidden()
  })

  test('tapping after midnight, when yesterday was saved on another phone', async ({ page, supabase }) => {
    await play(supabase, 5, { aung: 'xxxxx', may: 'xxxx' })
    await openAs(page, supabase, may)
    await supabase.as(may, 'check_in', { slug })
    await supabase.setToday(january(6))
    await checkInButton(page).click()
    await expect(page.getByText(YESTERDAY_SAVED)).toBeVisible()
    await expect(checkInButton(page)).toBeVisible()
  })

  test('tapping after midnight when that was the third miss, and the pact is over', async ({ page, supabase }) => {
    await play(supabase, 4, { aung: 'xxxx', may: 'x..' })
    await openAs(page, supabase, may)
    await expect(bar(page)).toContainText(WARNING)
    await supabase.setToday(january(5))
    await checkInButton(page).click()
    await expect(page.getByText('Aung won')).toBeVisible()
    await expect(checkInButton(page)).toBeHidden()
  })

  test('"That didn’t save" from yesterday is gone the next day', async ({ page, supabase }) => {
    await play(supabase, 5, { aung: 'xxxxx', may: 'xxxx' })
    await openAs(page, supabase, may)
    supabase.failing = /check_in/
    await checkInButton(page).click()
    await expect(page.getByText(NOT_SAVED)).toBeVisible()
    supabase.failing = null
    await supabase.setToday(january(6))
    await comeBack(page)
    await expect(checkInButton(page)).toBeVisible()
    await expect(page.getByText(NOT_SAVED)).toBeHidden()
  })
})

test('one miss from being out: a warning above the button, only for you and only until you check in', async ({ page, supabase }) => {
  await play(supabase, 3, { aung: '', may: '' })
  await page.goto(pact)
  await expect(row(page, 'May').getByRole('img', { name: '2 misses' })).toBeVisible()
  await expect(page.getByText(WARNING)).toBeHidden()

  await openAs(page, supabase, may)
  await expect(bar(page)).toContainText(WARNING)
  await expect(page.getByText(WARNING)).toHaveCount(1) // so not in a row too
  const warning = (await page.getByText(WARNING).boundingBox())!
  expect(warning.y + warning.height).toBeLessThanOrEqual((await checkInButton(page).boundingBox())!.y)

  supabase.failing = /check_in/
  await checkInButton(page).click()
  await expect(page.getByText(NOT_SAVED)).toBeVisible()
  await expect(page.getByText(WARNING)).toBeVisible() // still true, because nothing was saved
  supabase.failing = null
  await button(page, 'Try again').click()
  await expect(doneStamp(page)).toBeVisible()
  await expect(page.getByText(WARNING)).toBeHidden()
})

test.describe('someone who is out', () => {
  test.beforeEach(async ({ supabase }) => {
    await supabase.as(crowd[0], 'join_pact', { slug, nickname: 'Su' })
    for (let day = 1; day <= 5; day++) {
      await supabase.setToday(january(day))
      await supabase.as(aung, 'check_in', { slug })
      await supabase.as(crowd[0], 'check_in', { slug })
    }
  })

  test('sees that they are out, and cannot check in', async ({ page, supabase }) => {
    await openAs(page, supabase, may)
    await expect(outStamp(page)).toBeVisible()
    await expect(row(page, 'May')).toContainText('Out on day 3')
    await expect(row(page, 'May').getByRole('img', { name: '3 misses' })).toBeVisible()
    await expect(row(page, 'May')).toContainText('You owe the dare')
    await expect(page.getByText('You can watch, but not check in.')).toBeVisible()
    await expect(checkInButton(page)).toBeHidden()
    await expect(button(page, 'Share the bad news')).toBeVisible()
    await expect(button(page, 'Nudge the group')).toBeVisible()
  })

  test('went out while the tab was open: the tap says why', async ({ page, supabase }) => {
    await supabase.setToday(january(3))
    await openAs(page, supabase, may)
    await supabase.setToday(january(4))
    await checkInButton(page).click()
    await expect(outStamp(page)).toBeVisible()
    await expect(page.getByText(TOO_LATE)).toBeVisible()
    await expect(checkInButton(page)).toBeHidden()
  })
})

for (const ending of ['the cookies are gone', 'Supabase refuses the sign-in']) {
  test(`the sign-in has expired (${ending}): sign in again and check in`, async ({ page, context, supabase }) => {
    await play(supabase, 1, {})
    await openAs(page, supabase, may)
    if (ending === 'the cookies are gone') await context.clearCookies()
    else supabase.refuseTokens()
    await checkInButton(page).click()
    await expect(page.getByText('You were signed out.')).toBeVisible()
    await expect(page).toHaveURL(pact)
    await expect(emptyStamp(page)).toBeHidden()
    await expect(doneStamp(page)).toBeHidden()

    await googleButton(page).click()
    await checkInButton(page).click()
    await expect(doneStamp(page)).toBeVisible()
  })
}

test.describe('people who are not signed-in members', () => {
  test('a signed-out member signs in from the board and checks in', async ({ page, supabase }) => {
    await play(supabase, 2, { aung: 'xx', may: 'x' })
    await page.goto(pact)
    await expect(header(page)).toContainText('Day 2 of 30')
    await expect(row(page, 'Aung')).toContainText('Done today')
    await expect(row(page, 'May')).toContainText('Not yet today')
    await expect(row(page, 'May')).not.toContainText('You')
    await expect(emptyStamp(page)).toBeHidden()
    await expect(checkInButton(page)).toBeHidden()
    await expect(page.getByText('In this challenge? Sign in to check in.')).toBeVisible()

    supabase.google = null
    await googleButton(page).click()
    await expect(page.getByText('Sign-in didn’t work. Try again.')).toBeVisible()

    supabase.google = may
    await googleButton(page).click()
    await checkInButton(page).click()
    await expect(doneStamp(page)).toBeVisible()
    await expect(page).toHaveURL(pact)
  })

  test('signed in, but not a member: "Too late to join, but you can watch."', async ({ page, supabase }) => {
    await play(supabase, 1, { aung: 'x' })
    await openAs(page, supabase, crowd[0])
    await expect(page.getByText('Too late to join, but you can watch.')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Start a challenge' })).toHaveAttribute('href', '/new')
    await expect(row(page, 'Aung')).toContainText('Done today')
    await expect(checkInButton(page)).toBeHidden()
    await expect(emptyStamp(page)).toBeHidden()
  })

  test.describe('inside another app', () => {
    test.use({ userAgent: LINE })

    test('"Copy link" instead of Google', async ({ page, context, supabase, baseURL }) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write'])
      await play(supabase, 1, { aung: 'x' })
      await page.goto(`${pact}?fbclid=1`)
      await expect(page.getByText('Open in your browser to check in')).toBeVisible()
      await expect(googleButton(page)).toBeHidden()
      await button(page, 'Copy link').click()
      await expect(button(page, 'Link copied')).toBeVisible()
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`${baseURL}${pact}`)
    })
  })
})

test('a finished pact shows the board and the result, with no way to check in', async ({ page, supabase }) => {
  await play(supabase, 4, { aung: 'xxxx', may: 'x' })
  await openAs(page, supabase, may)
  await supabase.setToday(january(5)) // May went out on day 4, so it ended early
  await page.reload()
  await expect(page.getByText('Aung won')).toBeVisible()
  await expect(row(page, 'Aung')).toContainText('Outlasted everyone')
  await expect(row(page, 'May')).toContainText('Out on day 4')
  await expect(page.getByText('May owes the dare:')).toBeVisible()
  await expect(checkInButton(page)).toBeHidden()
  await expect(doneButton(page)).toBeHidden()

  await page.context().clearCookies()
  await page.goto(pact)
  await expect(page.getByText('Aung won')).toBeVisible()
})

test('after day 30 everyone still in has won, and a late tap shows that', async ({ page, supabase }) => {
  await play(supabase, 30, { aung: 'x'.repeat(30), may: 'x'.repeat(29) })
  await openAs(page, supabase, may)
  await supabase.setToday(january(31))
  await checkInButton(page).click()
  await expect(page.getByText('Everyone won')).toBeVisible()
  await expect(row(page, 'May')).toContainText('Made it')
  await expect(checkInButton(page)).toBeHidden()
})

test.describe('sharing', () => {
  const shared = (page: Page) => page.evaluate(() => (window as unknown as { shared: ShareData[] }).shared)

  test('"Nudge the group" and "Share the bad news" open the share sheet', async ({ page, supabase, baseURL }) => {
    await page.addInitScript(() => {
      const shared: ShareData[] = []
      Object.assign(window, { shared })
      Navigator.prototype.share = async (data) => void shared.push(data!)
    })
    await supabase.as(crowd[0], 'join_pact', { slug, nickname: 'Su' })
    for (let day = 1; day <= 4; day++) {
      await supabase.setToday(january(day))
      await supabase.as(aung, 'check_in', { slug })
      await supabase.as(crowd[0], 'check_in', { slug })
    }
    await openAs(page, supabase, may)
    await button(page, 'Share the bad news').click()
    await button(page, 'Nudge the group').click()
    const url = `${baseURL}${pact}`
    expect(await shared(page)).toEqual([
      { text: 'I\'m out of No sugar. Day 3.', url },
      { text: 'No sugar, day 4. Checked in yet?', url },
    ])
  })

  test('no share sheet: one "Copy link", also for someone who is out', async ({ page, supabase }) => {
    await page.addInitScript(() => Reflect.deleteProperty(Navigator.prototype, 'share'))
    await supabase.as(crowd[0], 'join_pact', { slug, nickname: 'Su' })
    for (let day = 1; day <= 4; day++) {
      await supabase.setToday(january(day))
      await supabase.as(aung, 'check_in', { slug })
      await supabase.as(crowd[0], 'check_in', { slug })
    }
    await openAs(page, supabase, may)
    await expect(button(page, 'Copy link')).toHaveCount(1)
    await page.context().clearCookies()
    await openAs(page, supabase, aung)
    await expect(button(page, 'Copy link')).toHaveCount(1)
  })
})

test('20 people with long names at 320 pixels: nothing sticks out, and the bar never covers the end', async ({ page, supabase }) => {
  await supabase.setToday('2026-12-24')
  const names = ['Bartholomew Montgomery X', 'WWWWWWWWWWWWWWWWWWWWWWWW', 'ကိုအောင်ကျော်မင်းသန့်', 'สมชายผู้ยิ่งใหญ่', 'محمد عبد الرحمن']
  for (const [i, friend] of crowd.slice(0, 18).entries()) {
    await supabase.as(friend, 'join_pact', { slug, nickname: names[i] ?? `Friend ${i}` })
  }
  await play(supabase, 3, { aung: 'xxx' })
  await page.setViewportSize({ width: 320, height: 568 })
  await openAs(page, supabase, may)
  await expect(page.getByRole('listitem')).toHaveCount(20)
  await expect(checkInButton(page)).toBeInViewport({ ratio: 1 })
  await expect(bar(page).getByText(WARNING)).toBeInViewport({ ratio: 1 })
  // Measures every element, because Screen cuts off what sticks out, and then the page is never too wide.
  const right = await page.evaluate(() =>
    Math.max(...[...document.querySelectorAll('body *')].map((element) => element.getBoundingClientRect().right)),
  )
  expect(right).toBeLessThanOrEqual(320)

  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  const dare = await page.getByText('sing karaoke').boundingBox()
  const main = await checkInButton(page).boundingBox()
  expect(dare!.y + dare!.height).toBeLessThan(main!.y)
})

test('opening a pact from Home shows "Loading the board", but only when it takes long', async ({ page, supabase }) => {
  await play(supabase, 1, {})
  await openAs(page, supabase, may)
  await page.goto('/')
  const loading = page.getByText('Loading the board')
  let letGo = () => {}
  const wait = new Promise<void>((resolve) => (letGo = resolve))
  let loads = 0
  await page.route(`**${pact}?_rsc=*`, async (route) => {
    loads++
    await wait
    await route.continue()
  })
  await page.getByRole('link', { name: 'No sugar' }).click()
  await expect(loading).toBeAttached()
  const cover = loading.locator('xpath=../..') // the whole loading screen
  await expect(cover).toHaveCSS('animation-delay', '0.5s') // invisible until then
  await expect(cover).toHaveCSS('opacity', '1')

  const before = loads
  await cover.click() // an impatient tap must not start loading again
  await page.waitForTimeout(300)
  expect(loads).toBe(before)

  letGo()
  await expect(checkInButton(page)).toBeVisible()
  await expect(loading).toBeHidden()
})

test('tapping the app name opens Home', async ({ page, supabase }) => {
  await play(supabase, 1, {})
  await openAs(page, supabase, may)
  await header(page).getByRole('link', { name: 'Lock in with friends' }).click()
  await expect(page.getByRole('heading', { name: 'Your challenges' })).toBeVisible()
  await expect(page).toHaveURL('/')
})

test('Back to Home after checking in shows it as done there too', async ({ page, supabase }) => {
  await play(supabase, 1, {})
  await openAs(page, supabase, may)
  await page.goto('/')
  await expect(page.getByRole('link', { name: 'No sugar' })).toContainText('Not yet today')
  await page.getByRole('link', { name: 'No sugar' }).click()
  await checkInButton(page).click()
  await expect(doneStamp(page)).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('link', { name: 'No sugar' })).toContainText('Done today')
})
