import type { Page } from '@playwright/test'
import { people, type FakeSupabase } from './fake-supabase'
import { expect, test } from './test'

const { aung, may } = people
const START = '2027-01-01'

const signInButton = (page: Page) => page.getByRole('button', { name: 'Sign in with Google' })
const pactLink = (page: Page, goal: string) => page.getByRole('link', { name: goal })

async function openHome(page: Page) {
  await page.goto('/')
  await signInButton(page).click()
  await expect(page.getByRole('heading', { name: 'Your challenges' })).toBeVisible()
}

test('signed out: the pitch, then sign in, then sign out', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Lock in with friends' })).toBeVisible()
  await expect(page.getByText('Start a 30-day challenge.')).toBeVisible()
  await expect(page.getByRole('listitem')).toHaveText([/^Alex.*12 check-ins/, /^Mia.*9 check-ins/, /^Sam.*3 check-ins/])
  await expect(page.getByRole('listitem').filter({ hasText: 'Mia' })).toContainText('1 life left')
  await expect(page.getByRole('link', { name: 'Start a challenge' })).toHaveAttribute('href', '/new')

  await signInButton(page).click()
  await expect(page.getByRole('heading', { name: 'No challenges yet' })).toBeVisible()
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(signInButton(page)).toBeVisible()
})

test('a cancelled sign-in comes back with a message, and the next try works', async ({ page, supabase }) => {
  supabase.google = null
  await page.goto('/')
  await signInButton(page).click()
  await expect(page.getByText('Sign-in didn’t work. Try again.')).toBeVisible()

  supabase.google = may
  await signInButton(page).click()
  await expect(page.getByRole('heading', { name: 'Your challenges' })).toBeVisible()
  await expect(page.getByText('Sign-in didn’t work')).toBeHidden()
})

test('your pacts, with where each one stands, and a link to it', async ({ page, supabase }) => {
  const create = async (goal: string, start_date: string) => {
    await page.waitForTimeout(5) // Home shows the newest first, and the test database only counts whole milliseconds
    return supabase.as<string>(aung, 'create_pact', { goal, dare: 'sing karaoke', start_date, nickname: 'Aung' })
  }
  await supabase.setToday('2026-12-25')
  await create('Alone', START)
  const slug = await create('No sugar', START)
  await create('Up by 6', '2027-01-20')
  await supabase.as(may, 'join_pact', { slug, nickname: 'May' })
  await supabase.setToday(START)

  await openHome(page)
  await expect(page.getByRole('listitem')).toHaveText([/Up by 6.*Starts Jan 20.*19.*days to go/, /No sugar.*Not yet today.*1.*of 30 days/, /Alone.*Didn’t start/])
  await pactLink(page, 'No sugar').click()
  await expect(page).toHaveURL(`/p/${slug}`)
})

test('a tab left open shows the new day, also if the phone was offline at first', async ({ page, context, supabase }) => {
  await supabase.setToday('2026-12-25')
  const input = { goal: 'No sugar', dare: 'sing karaoke', start_date: START, nickname: 'Aung' }
  await supabase.as(aung, 'create_pact', input)
  await openHome(page)
  const row = pactLink(page, 'No sugar')
  await expect(row).toContainText('7')
  // Playwright cannot hide a tab, so this says that it was just shown again.
  const comeBack = () => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))

  await supabase.setToday('2026-12-26')
  await comeBack()
  await expect(row).toContainText('6')

  await supabase.setToday('2026-12-27')
  await context.setOffline(true)
  await comeBack()
  await expect(row).toContainText('6')
  await context.setOffline(false)
  await expect(row).toContainText('5')
})

test('a tab left open stays as it was while the connection is bad, then shows the new day', async ({ page, supabase }) => {
  await supabase.setToday('2026-12-25')
  const input = { goal: 'No sugar', dare: 'sing karaoke', start_date: START, nickname: 'Aung' }
  await supabase.as(aung, 'create_pact', input)
  await openHome(page)
  const row = pactLink(page, 'No sugar')
  const comeBack = () => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  expect(await page.evaluate(() => navigator.onLine)).toBe(true)

  // The phone says it is online, but nothing gets through.
  await page.route('**/*', (route) => route.abort())
  const failed = page.waitForEvent('requestfailed')
  await comeBack()
  await failed
  await page.waitForTimeout(500) // time for a wrong page load to happen
  await expect(row).toContainText('7')

  // A Wi-Fi login page answers everything with its own page.
  await page.unrouteAll()
  await page.route('**/*', (route) => route.fulfill({ contentType: 'text/html', body: 'Log in to the Wi-Fi' }))
  const answered = page.waitForEvent('requestfinished')
  await comeBack()
  await answered
  await page.waitForTimeout(500)
  await expect(row).toContainText('7')

  // One check hangs. The connection is back before it gives up.
  await page.unrouteAll()
  await page.route('**/*', () => {})
  await comeBack()
  await page.unrouteAll()
  await supabase.setToday('2026-12-26')
  await page.evaluate(() => window.dispatchEvent(new Event('online')))
  await expect(row).toContainText('6')
})

// Opens Home with a pact that starts in 7 days, on a clock the test can move. Counts the connection
// checks, and how often the page's data was loaded again. The phone says it is online all the time.
async function openWatchedHome(page: Page, supabase: FakeSupabase) {
  await supabase.setToday('2026-12-25')
  const input = { goal: 'No sugar', dare: 'sing karaoke', start_date: START, nickname: 'Aung' }
  await supabase.as(aung, 'create_pact', input)
  await page.clock.install()
  await openHome(page)
  expect(await page.evaluate(() => navigator.onLine)).toBe(true)

  const sent = { checks: 0, refreshes: 0 }
  page.on('request', (request) => {
    const { pathname } = new URL(request.url())
    if (request.method() === 'HEAD' && pathname === '/manifest.webmanifest') sent.checks++
    if (request.headers().rsc && pathname === '/') sent.refreshes++
  })
  return sent
}

// Playwright cannot hide a tab, so this changes what the page sees.
const show = (page: Page, state: 'visible' | 'hidden') =>
  page.evaluate((state) => {
    Object.defineProperty(document, 'visibilityState', { value: state, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  }, state)

// Long enough for a check to time out and for several retries. Then a moment for requests to be seen.
async function passTime(page: Page) {
  for (let i = 0; i < 4; i++) await page.clock.fastForward(6000)
  await page.waitForTimeout(300)
}

test('coming back once is enough: it keeps trying until the connection is back', async ({ page, supabase }) => {
  const sent = await openWatchedHome(page, supabase)
  await page.route('**/*', (route) => route.abort())
  await show(page, 'visible')
  await expect.poll(() => sent.checks).toBe(1)
  await page.clock.fastForward(3000)
  await expect.poll(() => sent.checks).toBe(2)

  await supabase.setToday('2026-12-26')
  await page.unrouteAll()
  await page.clock.fastForward(3000)
  await expect(pactLink(page, 'No sugar')).toContainText('6')
  expect(sent.refreshes).toBe(1)
})

test('no checks while the tab is hidden, or after leaving Home', async ({ page, supabase }) => {
  const sent = await openWatchedHome(page, supabase)
  const checks = '**/manifest.webmanifest'

  // Hidden while waiting to try again.
  await page.route(checks, (route) => route.abort())
  const failed = page.waitForEvent('requestfailed')
  await show(page, 'visible')
  await failed
  await show(page, 'hidden')
  await passTime(page)
  expect(sent.checks).toBe(1)

  // A check that hangs is given up, and tried again.
  await page.unrouteAll()
  await page.route(checks, () => {})
  await show(page, 'visible')
  await expect.poll(() => sent.checks).toBe(2)
  await page.clock.fastForward(5000)
  await page.clock.fastForward(3000)
  await expect.poll(() => sent.checks).toBe(3)

  // Hidden during a check.
  await show(page, 'hidden')
  await passTime(page)
  expect(sent.checks).toBe(3)

  // Left during a check.
  await show(page, 'visible')
  await expect.poll(() => sent.checks).toBe(4)
  await pactLink(page, 'No sugar').click()
  await expect(page).toHaveURL(/\/p\//)
  await passTime(page)
  expect(sent).toEqual({ checks: 4, refreshes: 0 })
})

test('a page checks nothing until someone comes back, and stops once it worked', async ({ page, supabase }) => {
  const sent = await openWatchedHome(page, supabase)
  await passTime(page)
  expect(sent).toEqual({ checks: 0, refreshes: 0 })

  await supabase.setToday('2026-12-26')
  await show(page, 'visible')
  await expect(pactLink(page, 'No sugar')).toContainText('6')
  await passTime(page)
  expect(sent).toEqual({ checks: 1, refreshes: 1 })
})

test('Supabase is down: "That didn’t load", never "No challenges yet"', async ({ page, supabase }) => {
  await openHome(page)
  supabase.failing = /my_pacts/
  await page.reload()
  await expect(page.getByRole('heading', { name: 'That didn’t load' })).toBeVisible()
  await expect(page.getByText('No challenges yet')).toBeHidden()
})
