import type { Locator, Page } from '@playwright/test'
import { crowd, people, type FakeSupabase } from './fake-supabase'
import { expect, test } from './test'

const { aung, may } = people
const START = '2027-01-01'

const SKY = 'rgb(174, 224, 255)'
const SUN = 'rgb(255, 210, 31)'
const FOG = 'rgb(217, 221, 224)'

const PITCH =
  'Pick a goal. Check in every day for 30 days. You get 3 lives and each missed day costs one. The first one out does a dare.'

const signInButton = (page: Page) => page.getByRole('button', { name: 'Sign in with Google' })
const pactLink = (page: Page, goal: string) => page.getByRole('link', { name: goal })
const character = (box: Locator) => box.locator('svg[focusable]').innerHTML() // hearts and icons do not have this

async function openHome(page: Page) {
  await page.goto('/')
  await signInButton(page).click()
  await expect(page.getByRole('heading', { name: 'Your challenges' })).toBeVisible()
}

test('signed out: the pitch, then sign in, then sign out', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Lock in with friends', exact: true })).toBeVisible()
  await expect(page.getByText(PITCH)).toBeVisible()
  await expect(page.getByText('Like this one: No sugar, day 12')).toBeVisible()
  await expect(page.getByRole('list', { name: 'Example' }).getByRole('listitem')).toHaveText([
    /^Alex\s*Done today\s*3 lives left$/,
    /^Mia\s*Not yet today\s*1 life left$/,
    /^Sam\s*Game over\s*No lives left\s*Out on day 6$/,
  ])
  await expect(page.getByText(/check-ins|Owes the dare/)).toHaveCount(0)
  await expect(page.locator('html')).toHaveCSS('background-color', SUN)
  await expect(page.getByRole('link', { name: 'Start a challenge' })).toHaveAttribute('href', '/new')

  await signInButton(page).click()
  await expect(page.getByRole('heading', { name: 'No challenges yet' })).toBeVisible()
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(signInButton(page)).toBeVisible()
})

for (const { width, height } of [{ width: 320, height: 568 }, { width: 375, height: 812 }, { width: 390, height: 664 }]) {
  test(`signed out: the pitch, the example and "Start a challenge" show without scrolling at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/')
    const start = page.getByRole('link', { name: 'Start a challenge' })
    await expect(start).toBeInViewport({ ratio: 1 })
    // None of these words may be behind the bar with the buttons. Under the letters, a line has 3 empty pixels.
    const bar = (await page.locator('main > *').last().boundingBox())!
    for (const text of [PITCH, 'Alex', '3 lives left', '1 life left', 'No lives left']) {
      const box = (await page.getByText(text, { exact: true }).boundingBox())!
      expect(box.y + box.height - 3, text).toBeLessThanOrEqual(bar.y)
    }
  })
}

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

test('your pacts, with where each one stands, your lives, and a link to it', async ({ page, supabase }) => {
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
  await expect(page.getByRole('listitem')).toHaveText([
    /Up by 6.*Starts Jan 20.*19.*days to go/,
    /No sugar.*Not yet today.*3 lives left.*1.*of 30 days/,
    /Alone.*Didn’t start$/,
  ])
  await expect(pactLink(page, 'Up by 6')).not.toContainText('left') // no lives before the start
  // It didn’t start, so nobody waves: the face of "Not yet today", as on its own page. Aung was first in all three.
  await expect(pactLink(page, 'Alone')).toHaveCSS('background-color', FOG)
  expect(await character(pactLink(page, 'Alone'))).toBe(await character(pactLink(page, 'No sugar')))
  expect(await character(pactLink(page, 'Alone'))).not.toBe(await character(pactLink(page, 'Up by 6')))
  await pactLink(page, 'No sugar').click()
  await expect(page).toHaveURL(`/p/${slug}`)
})

test('with one pact or none, Privacy and "Sign out" are just above the bottom bar', async ({ page, supabase }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const expectNoGap = async () => {
    const link = (await page.getByRole('link', { name: 'Privacy' }).boundingBox())!
    const signOut = (await page.getByRole('button', { name: 'Sign out' }).boundingBox())!
    const bar = (await page.locator('main > *').last().boundingBox())!
    for (const { y, height } of [link, signOut]) {
      expect(y + height).toBeLessThanOrEqual(bar.y)
      expect(y + height).toBeGreaterThanOrEqual(bar.y - 9) // room for the focus ring
    }
  }
  await openHome(page)
  await expectNoGap()

  const input = { goal: 'No sugar', dare: 'sing karaoke', start_date: '2027-01-20', nickname: 'Aung' }
  await supabase.setToday('2026-12-25')
  await supabase.as(aung, 'create_pact', input)
  await page.reload()
  await expect(pactLink(page, 'No sugar')).toBeVisible()
  await expectNoGap()
})

test('your character stands on a white line, also in the last band, which can be as blue as the page below', async ({ page, supabase }) => {
  await supabase.setToday('2026-12-23')
  const input = { goal: 'No sugar', dare: 'sing karaoke', start_date: START, nickname: 'Aung' }
  await supabase.as(aung, 'create_pact', input)
  await openHome(page)
  const list = page.getByRole('list', { name: 'Your challenges' })
  await expect(list).toHaveCSS('border-bottom', '6px solid rgb(255, 255, 255)')
  const { y, height } = (await list.boundingBox())!
  const feet = (await list.locator('svg[focusable]').boundingBox())!
  expect(feet.y + feet.height).toBeCloseTo(y + height - 6, 0)
})

test('each pact has the color of your status and your own character, the same one as on its page', async ({ page, supabase }) => {
  // One line per person, starting on January 1: "x" is a check-in. May is always the second who joined.
  const pacts = [
    { goal: 'Read', start: '2027-01-20', days: ['', ''], color: SKY, text: /Starts Jan 20/, lives: false },
    { goal: 'Walk', days: ['xxxxx', 'xxxx'], color: SKY, text: /Not yet today.*3 lives left/, lives: true },
    { goal: 'Swim', days: ['xxxxx', 'xx'], color: SKY, text: /Not yet today.*1 life left/, lives: true },
    { goal: 'Cook', days: ['xxxxx', 'xxxxx'], color: SUN, text: /Done today.*3 lives left/, lives: true },
    { goal: 'Sing', days: ['xxxxx', 'x', 'xxxxx'], color: FOG, text: /You’re out.*No lives left/, lives: true },
    { goal: 'Draw', days: ['', 'xxx'], color: SUN, text: /Finished\. You won$/, lives: false },
    { goal: 'Sleep', days: ['xxx', ''], color: SUN, text: /Finished$/, lives: false },
    { goal: 'Study', days: ['', ''], color: FOG, text: /Finished$/, lives: false }, // nobody won
  ]
  await supabase.setToday('2026-12-25')
  const slugs: string[] = []
  for (const { goal, start, days } of pacts) {
    const input = { goal, dare: 'sing karaoke', start_date: start ?? START, nickname: 'Aung' }
    const slug = await supabase.as<string>(aung, 'create_pact', input)
    await supabase.as(may, 'join_pact', { slug, nickname: 'May' })
    if (days.length > 2) await supabase.as(crowd[0], 'join_pact', { slug, nickname: 'Su' })
    slugs.push(slug)
  }
  for (let day = 0; day < 5; day++) {
    await supabase.setToday(`2027-01-0${day + 1}`)
    for (const [i, { days }] of pacts.entries()) {
      for (const [j, person] of [aung, may, crowd[0]].entries()) {
        if (days[j]?.[day] === 'x') await supabase.as(person, 'check_in', { slug: slugs[i] })
      }
    }
  }

  supabase.google = may
  await openHome(page)
  const onHome: string[] = []
  for (const { goal, color, text, lives } of pacts) {
    const link = pactLink(page, goal)
    await expect(link).toHaveCSS('background-color', color)
    await expect(link).toHaveText(text)
    await expect(link.getByText(/(life|lives) left/)).toHaveCount(lives ? 1 : 0)
    onHome.push(await character(link))
  }

  for (const [i, { goal, start, color }] of pacts.entries()) {
    await page.goto(`/p/${slugs[i]}`)
    await expect(page.locator('html')).toHaveCSS('background-color', color)
    if (start) continue // before the start, this is about the color only
    const panel = page.getByRole('region', { name: 'You', exact: true })
    const you = panel.or(page.getByRole('listitem').filter({ hasText: 'May You' }))
    expect(await character(you), goal).toBe(onHome[i])
  }
})

test.describe('at 320 pixels', () => {
  test.use({ viewport: { width: 320, height: 568 } })

  for (const goal of ['W'.repeat(60), 'ออกกำลังกายทุกวันตอนเช้าก่อนไปทำงานและไม่กินน้ำตาลเลยนะ', 'နေ့တိုင်းမနက်စောစောထပြီး လေ့ကျင့်ခန်းလုပ်မယ် သကြားမစားဘူး']) {
    test(`your pacts: nothing overlaps or sticks out with the goal ${goal}`, async ({ page, supabase }) => {
      await supabase.setToday('2026-12-31')
      const input = { goal, dare: 'sing karaoke', start_date: START, nickname: 'Aung' }
      const slug = await supabase.as<string>(aung, 'create_pact', input)
      await supabase.as(may, 'join_pact', { slug, nickname: 'May' })
      await supabase.setToday(START)
      await openHome(page)

      const link = page.getByRole('listitem').getByRole('link')
      await expect(link).toContainText(goal)
      const box = (part: Locator) => part.evaluate((element) => {
        const range = document.createRange() // the text itself, which can stick out of its element
        range.selectNodeContents(element)
        const { left, right, top, bottom } = range.getBoundingClientRect()
        return { left, right, top, bottom }
      })
      const [name, number, whole] = [await box(link.locator('bdi')), await box(link.getByText('of 30 days')), (await link.boundingBox())!]
      const picture = (await link.locator('svg[focusable]').boundingBox())!
      expect(name.left).toBeGreaterThanOrEqual(picture.x + picture.width)
      expect(name.right).toBeLessThanOrEqual(number.left)
      expect(number.right).toBeLessThanOrEqual(320)
      expect(name.top).toBeGreaterThanOrEqual(whole.y)
      expect(name.bottom).toBeLessThanOrEqual((await box(link.getByText('Not yet today'))).top)
    })
  }
})

test('Privacy: what others see, and no address that nobody reads', async ({ page }) => {
  await page.goto('/privacy')
  const main = page.getByRole('main')
  await expect(main).toContainText('the check-ins and the lives left.')
  await expect(main).toContainText('Write to us from the email you sign in with')
  await expect(main).toContainText('Vercel also counts visits, without cookies.')
  // The address people see is the one their mail app opens.
  const contact = main.locator('a[href^="mailto:"]')
  await expect(contact).toHaveText(/^\S+@\S+\.\S+$/)
  await expect(contact).toHaveAttribute('href', `mailto:${await contact.innerText()}`)
  await expect(main).toContainText('Goals and dares you wrote stay in the challenge for your friends, but are no longer linked to you.')
  expect(await main.innerHTML()).not.toContain('example.com') // also not inside a link
})

test('the visitor count never gets a challenge link or anything people typed', async ({ page }) => {
  // Vercel only serves its script on the live site. This stand-in keeps what the page tells it to do first.
  await page.route('**/_vercel/insights/script.js', (route) =>
    route.fulfill({ contentType: 'text/javascript', body: 'window.counted = window.vaq' }),
  )
  await page.goto('/')
  await page.waitForFunction(() => 'counted' in window)
  const send = (url: string) =>
    page.evaluate((url) => {
      const [name, clean] = (window as unknown as { counted: [string, (event: object) => { url: string }][] }).counted[0]
      return name === 'beforeSend' && clean({ type: 'pageview', url }).url
    }, url)

  expect(await send('https://a.com/')).toBe('https://a.com/')
  expect(await send('https://a.com/new?goal=No+sugar&nickname=Aung#top')).toBe('https://a.com/new')
  expect(await send('https://a.com/p/k3x9?nickname=Aung')).toBe('https://a.com/p/challenge')
  expect(await send('https://a.com/p/k3x9/')).toBe('https://a.com/p/challenge')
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
