import type { Page } from '@playwright/test'
import type { PactData } from '../src/lib/pact-view'
import { crowd, people, type FakeSupabase } from './fake-supabase'
import { expect, test } from './test'

const { aung, may } = people
const NOT_SAVED = 'That didn’t save. Check your connection and try again.'
const RULE = 'Check in every day for 30 days. You get 3 lives and each missed day costs one. Lose all 3 and you’re out.'
const LINE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Line/14.0.0'

let slug: string
let pact: string // the address of a pact made by Aung

test.beforeEach(async ({ supabase }) => {
  await supabase.setToday('2026-12-23')
  const input = { goal: 'No sugar', dare: 'sing karaoke', start_date: '2027-01-01', nickname: 'Ko Aung' }
  slug = await supabase.as<string>(aung, 'create_pact', input)
  pact = `/p/${slug}`
})

const button = (page: Page, name: string) => page.getByRole('button', { name })
const heading = (page: Page, name: string) => page.getByRole('heading', { name })
const googleButton = (page: Page) => button(page, 'Continue with Google')
const joinButton = (page: Page) => button(page, 'I’m in')
const nickname = (page: Page) => page.getByLabel('What do your friends call you?')
const panel = (page: Page) => page.getByRole('region', { name: 'You', exact: true }) // yours, at the bottom
const inStatus = (page: Page) => panel(page).getByText('You’re in', { exact: true })
// Everyone who joined. On the waiting screen without you, because you are in the panel.
const friends = (page: Page) => page.getByRole('listitem')
const comeBack = (page: Page) => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))

async function openAs(page: Page, supabase: FakeSupabase, person: typeof aung) {
  supabase.google = person
  await page.goto(pact)
  await googleButton(page).click()
  await expect(googleButton(page)).toBeHidden()
}

async function fillUp(supabase: FakeSupabase, friends = crowd) {
  for (const friend of friends) await supabase.as(friend, 'join_pact', { slug, nickname: friend.name })
}

const members = async (supabase: FakeSupabase) => (await supabase.as<PactData>(aung, 'get_pact', { slug })).members

test('a friend opens the link, signs in, joins and is on the list', async ({ page, supabase }) => {
  await page.goto(pact)
  await expect(page.getByText('Ko Aung wants you in')).toBeVisible()
  await expect(page.getByText('Starts Jan 1, in 9 days')).toBeVisible()
  await expect(page.getByText('sing karaoke')).toBeVisible()
  await expect(page.getByText(RULE)).toBeVisible()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('No sugar')
  await expect(page.getByRole('list', { name: 'Joined' }).getByRole('listitem')).toHaveText(['Ko Aung'])
  await expect(page.getByText('You?')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Privacy' })).toBeVisible()

  await openAs(page, supabase, may)
  await expect(nickname(page)).toHaveValue('May')
  await nickname(page).fill('Ma May')
  await joinButton(page).click()

  await expect(inStatus(page)).toBeVisible()
  await expect(panel(page)).toContainText('Ma May You')
  await expect(panel(page)).toContainText('First check-in: Jan 1')
  await expect(friends(page)).toHaveText(['Ko Aung Joined'])
  await expect(page).toHaveURL(pact)
  await page.reload()
  await expect(panel(page)).toContainText('Ma May You')
  await expect(friends(page)).toHaveText(['Ko Aung Joined'])
})

test('a friend who is already signed in opens the link and sees the dare before joining', async ({ page, supabase }) => {
  supabase.google = may
  await page.goto('/')
  await button(page, 'Sign in with Google').click()
  await expect(button(page, 'Sign out')).toBeVisible()

  for (const [width, height] of [[320, 568], [375, 550], [390, 664]]) {
    await page.setViewportSize({ width, height })
    await page.goto(pact)
    const where = `${width}x${height}`
    const box = async (part: ReturnType<Page['locator']>) => (await part.boundingBox())!
    await expect(page.getByText('First one out:')).toBeVisible()
    const dare = await box(page.getByText('sing karaoke'))
    const input = await box(nickname(page))
    const bar = await box(page.locator('main > *').last())
    // The box and the button show without scrolling. The dare is between the form and "Joined".
    expect.soft(input.y, where).toBeGreaterThanOrEqual(0)
    expect.soft(input.y + input.height, where).toBeLessThanOrEqual(bar.y)
    await expect.soft(joinButton(page), where).toBeInViewport({ ratio: 1 })
    expect.soft(dare.y, where).toBeGreaterThan(input.y + input.height)
    expect.soft((await box(heading(page, 'Joined'))).y, where).toBeGreaterThan(dare.y + dare.height)
  }
})

test('leaving works, and so does joining again', async ({ page, supabase }) => {
  await supabase.as(may, 'join_pact', { slug, nickname: 'Ma May' })
  await openAs(page, supabase, may)
  await button(page, 'Leave this challenge').click()
  await expect(joinButton(page)).toBeVisible()
  await expect(friends(page)).toHaveText(['Ko Aung'])
  expect(await members(supabase)).toHaveLength(1)

  await joinButton(page).click()
  await expect(inStatus(page)).toBeVisible()
  await expect(panel(page)).toContainText('May You')
  await expect(panel(page)).not.toContainText('Ma May') // the name from before
  await expect(friends(page)).toHaveText(['Ko Aung Joined'])
})

test('leaving fails: say so, stay on the list, and the next try works', async ({ page, supabase }) => {
  await openAs(page, supabase, aung)
  await page.route(`**${pact}`, (route) => route.abort())
  await button(page, 'Leave this challenge').click()
  await expect(page.getByText(NOT_SAVED)).toBeVisible()
  await expect(inStatus(page)).toBeVisible()

  await page.unrouteAll()
  await button(page, 'Leave this challenge').click()
  await expect(joinButton(page)).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Joined' })).toBeHidden() // nobody is left
  expect(await members(supabase)).toEqual([])
})

test('the creator has left: "Your friends want you in"', async ({ page, supabase }) => {
  await supabase.as(may, 'join_pact', { slug, nickname: 'May' })
  await supabase.as(aung, 'leave_pact', { slug })
  await page.goto(pact)
  await expect(page.getByText('Your friends want you in')).toBeVisible()
})

// From design/mockups/crew.js: the third color, and the outline of the third shape.
const PINK = '#ff8cc6'
const FLOWER = 'M45 31A17.5'

test('"You?" is the character of the next place, and you get the same one. Others are under "Also in"', async ({ page, supabase }) => {
  await supabase.as(crowd[0], 'join_pact', { slug, nickname: 'Su' })
  await page.goto(pact)
  await expect(page.getByRole('list', { name: 'Joined' }).getByRole('listitem')).toHaveText(['Ko Aung', 'Su'])
  await expect(heading(page, 'Also in')).toBeHidden()
  await expect(page.locator(`svg path[d^="${FLOWER}"][fill="none"]`)).toBeVisible()

  await openAs(page, supabase, may)
  const you = page.locator(`svg path[d^="${FLOWER}"][fill="${PINK}"]`)
  await expect(you).toBeVisible()
  await expect(friends(page)).toHaveText(['Ko Aung', 'Su'])
  await joinButton(page).click()
  await expect(panel(page).locator(you)).toBeVisible()

  await page.context().clearCookies()
  await page.reload()
  await expect(page.getByRole('list', { name: 'Joined' }).getByRole('listitem')).toHaveText(['Ko Aung', 'Su'])
  await expect(page.getByRole('list', { name: 'Also in' }).getByRole('listitem')).toHaveText(['May'])
})

test.describe('the invite fits on the screen without scrolling', () => {
  const texts = {
    'a short goal': { goal: 'No sugar', dare: 'sing karaoke at Siam' },
    'a long goal and dare': {
      goal: 'No sugar, no soda, no bubble tea and no late night snacks ok',
      dare: 'sing three karaoke songs at Siam in a dinosaur costume while everyone films you!',
    },
    'a long Thai goal': {
      goal: 'งดน้ำตาล ชานม ขนมหวาน และของทอดทุกชนิดตลอดสามสิบวันเต็มเลยนะ',
      dare: 'ร้องคาราโอเกะที่สยาม',
    },
  }
  const sizes = [
    { width: 320, height: 568 },
    { width: 375, height: 550 },
    { width: 390, height: 664 },
  ]
  for (const [kind, { goal, dare }] of Object.entries(texts)) {
    for (const count of [1, 2, 19]) {
      test(`${kind}, ${count} joined`, async ({ page, supabase }) => {
        const input = { goal, dare, start_date: '2027-01-01', nickname: 'Alex' }
        slug = await supabase.as<string>(aung, 'create_pact', input)
        await fillUp(supabase, crowd.slice(0, count - 1))
        for (const size of sizes) {
          await page.setViewportSize(size)
          await page.goto(`/p/${slug}`)
          await page.evaluate(() => document.fonts.ready)
          const box = async (part: ReturnType<Page['locator']>) => {
            const { x, y, width, height } = (await part.boundingBox())!
            return { top: y, bottom: y + height, left: x, right: x + width }
          }
          const names = page.getByRole('list', { name: 'Joined' })
          const parts = [
            await box(page.getByText('Alex wants you in')),
            await box(page.getByRole('heading', { level: 1 })),
            await box(page.getByText('Starts Jan 1, in 9 days')),
            await box(names.getByText('Alex')),
            await box(page.getByText(dare)),
            await box(page.getByText(RULE)),
            await box(page.locator('main > *').last()), // the pinned bar with the Google button
          ]
          const where = `${size.width}x${size.height}`
          // Each part ends before the next one starts, so nothing overlaps. The goal is tilted, so its box
          // is a bit higher than its text.
          for (const [i, { top }] of parts.entries()) {
            const tilt = i === 1 || i === 2 ? 12 : 0
            if (i > 0) expect.soft(top, `${where}, part ${i}`).toBeGreaterThanOrEqual(parts[i - 1].bottom - tilt)
          }
          expect.soft(parts[0].top, where).toBeGreaterThanOrEqual(0)
          await expect.soft(googleButton(page), where).toBeInViewport({ ratio: 1 })

          // The people stand next to each other, "You?" last, and big enough to see their faces.
          const figures = await names.locator('svg').all()
          expect(figures).toHaveLength(Math.min(count, 2) + 1)
          let last = 0
          for (const figure of figures) {
            const { top, bottom, left, right } = await box(figure)
            expect.soft(bottom - top, where).toBeGreaterThanOrEqual(56)
            expect.soft(left, where).toBeGreaterThanOrEqual(last)
            expect.soft(right, where).toBeLessThanOrEqual(size.width)
            last = right
          }
          await expect(names.getByText('You?')).toBeInViewport({ ratio: 1 })
        }
      })
    }
  }
})

// How far apart the two lines may be, compared with the letter size. "wants you in" is 0.73 high. The deepest
// letters go 0.2 below their line in English, 0.44 in Thai and 0.51 in Burmese.
for (const { name, least, most } of [
  { name: 'Alex', least: 0.93, most: 1 },
  { name: 'สมชาย', least: 1.17, most: 1.25 },
  { name: 'ကြည်ဖြူ', least: 1.27, most: 1.35 },
]) {
  test(`"${name}" and "wants you in" stay together`, async ({ page, supabase }) => {
    const input = { goal: 'No sugar', dare: 'sing karaoke', start_date: '2027-01-01', nickname: name }
    slug = await supabase.as<string>(aung, 'create_pact', input)
    await page.setViewportSize({ width: 390, height: 844 }) // here they are on two lines
    await page.goto(`/p/${slug}`)
    await page.evaluate(() => document.fonts.ready)
    const distance = await page.getByText('wants you in').evaluate((headline) => {
      const lineAtEndOf = (element: Element) => {
        const mark = document.createElement('span')
        mark.style.display = 'inline-block' // an empty one stands on the same line as the letters
        element.append(mark)
        const { bottom } = mark.getBoundingClientRect()
        mark.remove()
        return bottom
      }
      const distance = lineAtEndOf(headline) - lineAtEndOf(headline.querySelector('bdi')!)
      return distance / parseFloat(getComputedStyle(headline).fontSize)
    })
    expect(distance).toBeGreaterThanOrEqual(least)
    expect(distance).toBeLessThanOrEqual(most)
  })
}

test('the friends with the sign are as big with 3 friends as with 2, and of "Also in" only the title shows', async ({ browser, supabase }) => {
  for (const userAgent of [undefined, LINE]) {
    const context = await browser.newContext({ userAgent })
    const page = await context.newPage()
    const figure = page.getByRole('list', { name: 'Joined' }).locator('svg').first()
    for (const [width, height] of [[390, 664], [390, 844], [320, 568]]) {
      const where = `${width}x${height}, ${userAgent ? 'in another app' : 'in a browser'}`
      await page.setViewportSize({ width, height })
      const input = { goal: 'No sugar', dare: 'sing karaoke', start_date: '2027-01-01', nickname: 'Alex' }
      slug = await supabase.as<string>(aung, 'create_pact', input)
      await supabase.as(crowd[0], 'join_pact', { slug, nickname: 'Leo' })
      await page.goto(`/p/${slug}`)
      const withTwo = (await figure.boundingBox())!

      await supabase.as(may, 'join_pact', { slug, nickname: 'Mia' })
      await page.reload()
      const withThree = (await figure.boundingBox())!
      expect.soft(Math.abs(withThree.height - withTwo.height), where).toBeLessThanOrEqual(2)
      const bar = (await page.locator('main > *').last().boundingBox())!
      const rule = (await page.getByText(RULE).boundingBox())!
      const alsoIn = (await page.getByRole('list', { name: 'Also in' }).boundingBox())!
      expect.soft(rule.y + rule.height, where).toBeLessThanOrEqual(bar.y)
      expect.soft(alsoIn.y, where).toBeGreaterThanOrEqual(bar.y - 12) // the space above the first one
    }
    await context.close()
  }
})

test('alone in a pact, then a friend joins while the tab is open', async ({ page, supabase }) => {
  await openAs(page, supabase, aung)
  await expect(heading(page, 'Only you so far')).toBeVisible()
  await expect(page.getByText('If nobody joins before Jan 1, it won’t start.')).toBeVisible()

  await supabase.as(may, 'join_pact', { slug, nickname: 'May' })
  await comeBack(page)
  await expect(panel(page)).toContainText('Ko Aung You')
  await expect(friends(page)).toHaveText(['May Joined'])
  await expect(heading(page, 'Only you so far')).toBeHidden()
})

test('the last day says "Starts tomorrow", with no number of days', async ({ page, supabase }) => {
  await supabase.setToday('2026-12-31')
  await openAs(page, supabase, aung)
  await expect(page.getByText('Starts tomorrow', { exact: true })).toBeVisible()
  await expect(page.getByText(/in \d+ day/)).toBeHidden()
  await expect(inStatus(page)).toBeVisible()
  await expect(panel(page)).toContainText('First check-in: Jan 1')
})

test.describe('joining goes wrong', () => {
  test('a nickname that cannot be used: the box says why and gets the focus', async ({ page, supabase }) => {
    await openAs(page, supabase, may)
    await nickname(page).fill(' ')
    await joinButton(page).click()
    await expect(nickname(page)).toBeFocused()
    await expect(nickname(page)).toHaveAccessibleDescription(/Add a nickname/)

    await nickname(page).fill('x'.repeat(25))
    await joinButton(page).click()
    await expect(nickname(page)).toHaveAccessibleDescription(/Use 24 characters or fewer/)
    await expect(nickname(page)).toHaveValue('x'.repeat(25))
    expect(await members(supabase)).toHaveLength(1)
  })

  for (const cause of ['the connection drops', 'Supabase is down']) {
    test(`${cause}: say so, keep the nickname, and the next try works`, async ({ page, supabase }) => {
      await openAs(page, supabase, may)
      await nickname(page).fill('မေ')
      if (cause === 'Supabase is down') supabase.failing = /join_pact/
      else await page.route(`**${pact}`, (route) => route.abort())
      await joinButton(page).click()
      await expect(page.getByText(NOT_SAVED)).toBeVisible()
      await expect(nickname(page)).toHaveValue('မေ')
      await expect(inStatus(page)).toBeHidden()

      supabase.failing = null
      await page.unrouteAll()
      await joinButton(page).click()
      await expect(panel(page)).toContainText('မေ You')
      await expect(friends(page)).toHaveText(['Ko Aung Joined'])
    })
  }

  test('a double tap saves once, and the button says it is saving', async ({ page, supabase }) => {
    await openAs(page, supabase, may)
    let calls = 0
    let letGo = () => {}
    const held = new Promise<void>((resolve) => (letGo = resolve))
    await page.route(`**${pact}`, async (route) => {
      if (route.request().method() === 'POST') calls++
      await held
      await route.continue()
    })
    await joinButton(page).dblclick()
    await expect(button(page, 'Saving…')).toHaveAttribute('aria-disabled', 'true')
    await expect(inStatus(page)).toBeHidden()
    await nickname(page).press('Enter')
    letGo()
    await expect(inStatus(page)).toBeVisible()
    expect(calls).toBe(1)
  })

  test('already joined in another tab: show the pact, with the name from there', async ({ page, supabase }) => {
    await openAs(page, supabase, may)
    await supabase.as(may, 'join_pact', { slug, nickname: 'First name' })
    await joinButton(page).click()
    await expect(panel(page)).toContainText('First name You')
    await expect(friends(page)).toHaveText(['Ko Aung Joined'])
  })

  test('the last spot goes to someone else', async ({ page, supabase }) => {
    await openAs(page, supabase, may)
    await fillUp(supabase)
    await joinButton(page).click()
    await expect(heading(page, 'This challenge is full')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Start a challenge' })).toBeVisible()
  })

  test('the pact starts first', async ({ page, supabase }) => {
    await fillUp(supabase, crowd.slice(0, 1))
    await openAs(page, supabase, may)
    await supabase.setToday('2027-01-01')
    await joinButton(page).click()
    await expect(page.getByText('Day 1 of 30')).toBeVisible()
    await expect(page.getByText('Too late to join, but you can watch.')).toBeVisible()
    await expect(joinButton(page)).toBeHidden()
  })

  for (const ending of ['the cookies are gone', 'Supabase refuses the sign-in']) {
    test(`signed out (${ending}): sign in again and join`, async ({ page, context, supabase }) => {
      await openAs(page, supabase, may)
      await nickname(page).fill('Ma May & မေ')
      if (ending === 'the cookies are gone') await context.clearCookies()
      else supabase.refuseTokens()
      await joinButton(page).click()
      await expect(page.getByText('You were signed out.')).toBeVisible()
      await expect(page).not.toHaveURL(/signin/)

      supabase.google = null
      await googleButton(page).click()
      await expect(page.getByText('Sign-in didn’t work. Try again.')).toBeVisible()
      await expect(page).not.toHaveURL(/signin/)

      supabase.google = may
      await googleButton(page).click()
      await expect(nickname(page)).toHaveValue('Ma May & မေ')
      await expect(page).toHaveURL(pact) // so a copied link does not have the name in it
      await comeBack(page)
      await page.waitForTimeout(500)
      await expect(nickname(page)).toHaveValue('Ma May & မေ')
      await joinButton(page).click()
      await expect(inStatus(page)).toBeVisible()
      await expect(panel(page)).toContainText('Ma May & မေ You')
      await expect(friends(page)).toHaveText(['Ko Aung Joined'])
    })
  }
})

test('leaving after the start changes nothing and shows the started pact', async ({ page, supabase }) => {
  await supabase.as(may, 'join_pact', { slug, nickname: 'May' })
  await openAs(page, supabase, may)
  await supabase.setToday('2027-01-01')
  await button(page, 'Leave this challenge').click()
  await expect(page.getByText('Day 1 of 30')).toBeVisible()
  await expect(button(page, 'I did it today')).toBeVisible()
  expect(await members(supabase)).toHaveLength(2)
})

test('a full pact: signed out, signed in, and as a member', async ({ page, supabase }) => {
  await fillUp(supabase)
  await page.goto(pact)
  await expect(heading(page, 'This challenge is full')).toBeVisible()
  await expect(page.getByText('Already in? Sign in.')).toBeVisible()

  supabase.google = null
  await googleButton(page).click()
  await expect(page.getByText('Sign-in didn’t work. Try again.')).toBeVisible()

  await openAs(page, supabase, may)
  await expect(heading(page, 'This challenge is full')).toBeVisible()
  await expect(page.getByText('Already in?')).toBeHidden()
  await expect(page.getByRole('link', { name: 'Start a challenge' })).toHaveAttribute('href', '/new')

  await page.context().clearCookies()
  await openAs(page, supabase, aung)
  await expect(inStatus(page)).toBeVisible()
  await expect(panel(page)).toContainText('Ko Aung You')
  await expect(friends(page)).toHaveCount(19)
})

test('a pact that did not start, with one person or nobody', async ({ page, supabase }) => {
  await supabase.setToday('2027-01-01')
  await page.goto(pact)
  await expect(heading(page, 'This challenge didn’t start')).toBeVisible()
  await expect(page.getByText('Only Ko Aung joined before Jan 1, and a challenge needs 2 people.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Start a challenge' })).toBeVisible()

  await supabase.setToday('2026-12-31')
  await supabase.as(aung, 'leave_pact', { slug })
  await supabase.setToday('2027-01-01')
  await page.reload()
  await expect(page.getByText('Nobody joined before Jan 1, and a challenge needs 2 people.')).toBeVisible()
})

test('a pact that is running or over shows something true, never an error', async ({ page, supabase }) => {
  await supabase.as(may, 'join_pact', { slug, nickname: 'May' })
  await supabase.setToday('2027-01-02')
  await page.goto(pact)
  await expect(heading(page, 'No sugar')).toBeVisible()
  await expect(page.getByText('Day 2 of 30')).toBeVisible()

  await supabase.setToday('2027-02-10')
  await page.reload()
  await expect(page.getByText('Nobody won')).toBeVisible()
  await expect(page.getByText('Everyone owes the dare:')).toBeVisible()
})

test.describe('sharing', () => {
  // Replaces the phone's share sheet. "outcome" is the name of the error it ends with, if any.
  const fakeShare = (page: Page, outcome?: string) =>
    page.addInitScript((outcome) => {
      const shared: ShareData[] = []
      Object.assign(window, { shared })
      Navigator.prototype.share = async (data) => {
        shared.push(data!)
        if (outcome) throw new DOMException('', outcome)
      }
    }, outcome)
  const shared = (page: Page) => page.evaluate(() => (window as unknown as { shared: ShareData[] }).shared)

  test('opens the share sheet with the text and a clean link', async ({ page, supabase, baseURL }) => {
    await fakeShare(page)
    await openAs(page, supabase, aung)
    await page.goto(`${pact}?signin=failed&fbclid=1#x`)
    await button(page, 'Invite friends').click()
    const text = 'No sugar, 30 days from Jan 1. You in?'
    expect(await shared(page)).toEqual([{ text, url: `${baseURL}${pact}` }])
  })

  test('closing the share sheet is not an error', async ({ page, supabase }) => {
    await fakeShare(page, 'AbortError')
    await openAs(page, supabase, aung)
    await button(page, 'Invite friends').click()
    await expect.poll(async () => (await shared(page)).length).toBe(1)
    await expect(button(page, 'Invite friends')).toBeVisible()
    await expect(button(page, 'Copy link')).toBeHidden()
    await expect(page.getByRole('main').getByRole('alert')).toBeHidden()
  })

  test('the phone refuses to share: "Copy link" instead', async ({ page, supabase }) => {
    await fakeShare(page, 'NotAllowedError')
    await openAs(page, supabase, aung)
    await button(page, 'Invite friends').click()
    await expect(button(page, 'Copy link')).toBeVisible()
  })

  test('no share sheet: "Copy link" copies a clean link', async ({ page, context, supabase, baseURL }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.addInitScript(() => Reflect.deleteProperty(Navigator.prototype, 'share'))
    await openAs(page, supabase, aung)
    await page.goto(`${pact}?fbclid=1`)
    await expect(button(page, 'Invite friends')).toBeHidden()
    await button(page, 'Copy link').click()
    await expect(button(page, 'Link copied')).toBeVisible()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`${baseURL}${pact}`)
  })
})

test.describe('inside another app, where Google refuses sign-in', () => {
  test.use({ userAgent: LINE })

  test('"Copy link" instead of Google, also when the pact is full', async ({ page, context, supabase, baseURL }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.goto(`${pact}?fbclid=1`)
    await expect(page.getByText('Open in your browser to join')).toBeVisible()
    await expect(googleButton(page)).toBeHidden()
    await expect(page.getByRole('link', { name: 'Privacy' })).toBeVisible()
    await button(page, 'Copy link').click()
    await expect(button(page, 'Link copied')).toBeVisible()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`${baseURL}${pact}`)

    await fillUp(supabase)
    await page.reload()
    await expect(heading(page, 'This challenge is full')).toBeVisible()
    await expect(page.getByText('Already in? Open in your browser.')).toBeVisible()
    await expect(button(page, 'Copy link')).toBeVisible()
    await expect(googleButton(page)).toBeHidden()
    await expect(page.getByRole('link', { name: 'Start a challenge' })).toBeHidden()
  })
})

test.describe('the message after a sign-in that failed', () => {
  const failed = (page: Page) => page.getByText('Sign-in didn’t work. Try again.')

  test('shows once: not in the address, not after a reload', async ({ page, supabase }) => {
    supabase.google = null
    const places = [
      { path: '/', clean: '/', name: 'Sign in with Google' },
      { path: '/new?goal=No+sugar.%26', clean: '/new?goal=No+sugar.%26', name: 'Continue with Google' },
      { path: pact, clean: pact, name: 'Continue with Google' },
    ]
    for (const { path, clean, name } of places) {
      await page.goto(path)
      await button(page, name).click()
      await expect(failed(page)).toBeVisible()
      await expect(page).toHaveURL(clean)
      await expect(failed(page)).toBeVisible()
      await page.reload()
      await expect(button(page, name)).toBeVisible()
      await expect(failed(page)).toBeHidden()
    }
  })

  test('leaves the address also for people who are signed in, whatever screen they get', async ({ page, supabase }) => {
    await openAs(page, supabase, aung)
    const clean = async (path: string) => {
      await page.goto(`${path}?signin=failed`)
      await expect(page).toHaveURL(path)
      await expect(failed(page)).toBeHidden()
    }
    await clean('/')
    await clean(pact) // waiting
    await supabase.setToday('2027-01-01')
    await clean(pact) // didn't start
    await supabase.setToday('2026-12-23')
    await supabase.as(may, 'join_pact', { slug, nickname: 'May' })
    await supabase.setToday('2027-01-01')
    await clean(pact) // the board
    await supabase.setToday('2027-02-10')
    await clean(pact) // finished
  })

  test('Back does not show it again, and still goes back', async ({ page, supabase }) => {
    supabase.google = null
    await page.goto('/privacy')
    await page.goto('/')
    await button(page, 'Sign in with Google').click()
    await expect(failed(page)).toBeVisible()
    await expect(page).toHaveURL('/')

    await page.getByRole('link', { name: 'Start a challenge' }).click()
    await expect(googleButton(page)).toBeVisible()
    await page.goBack()
    await expect(button(page, 'Sign in with Google')).toBeVisible()
    await expect(failed(page)).toBeHidden()
    await page.goBack() // Home, before the sign-in
    await page.goBack()
    await expect(page).toHaveURL('/privacy')
  })

  test('on Create, after Supabase refused a sign-in that looks valid', async ({ page, supabase }) => {
    await page.goto('/new?goal=No+sugar&dare=sing')
    await googleButton(page).click()
    await expect(button(page, 'Create challenge')).toBeVisible()
    supabase.refuseTokens()
    await button(page, 'Create challenge').click()
    await expect(page.getByText('You were signed out.')).toBeVisible()
    await expect(page).not.toHaveURL(/signin/)
    await expect(googleButton(page)).toBeVisible()

    supabase.google = null
    await googleButton(page).click()
    await expect(failed(page)).toBeVisible()
    await expect(page).not.toHaveURL(/signin/)

    supabase.google = aung
    await googleButton(page).click()
    await expect(page.getByLabel('Goal')).toHaveValue('No sugar')
    await button(page, 'Create challenge').click()
    await expect(page).toHaveURL(/\/p\//)
  })
})

test.describe('with the Tab key, nothing with the focus is behind the bottom bar', () => {
  // Presses Tab until this has the focus. Its focus ring must end above the bar and start on the screen.
  async function expectReached(page: Page, name: string) {
    const target = page.getByRole('link', { name, exact: true }).or(button(page, name))
    for (let i = 0; i < 6 && !(await target.evaluate((element) => element === document.activeElement)); i++) {
      await page.keyboard.press('Tab')
    }
    await expect(target).toBeFocused()
    await page.waitForTimeout(50) // scrolling
    const { y, height } = (await target.boundingBox())!
    const ring = await target.evaluate((element) => {
      const { outlineOffset, outlineWidth } = getComputedStyle(element)
      return parseFloat(outlineOffset) + parseFloat(outlineWidth)
    })
    const bar = (await page.locator('main > *').last().boundingBox())!
    const { width, height: windowHeight } = page.viewportSize()!
    const where = `${name}, ${width}x${windowHeight}`
    expect.soft(y - ring, where).toBeGreaterThanOrEqual(0)
    expect.soft(y + height + ring, where).toBeLessThanOrEqual(bar.y)
  }
  const sizes = [[320, 568], [375, 550], [390, 664], [390, 844], [1280, 800]]

  test('signed out', async ({ page, supabase }) => {
    await supabase.as(may, 'join_pact', { slug, nickname: 'May' })
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height })
      for (const path of ['/', pact]) {
        await page.goto(path)
        await expectReached(page, 'Privacy')
      }
    }
  })

  test('waiting alone and with friends, and tapping in the bar never scrolls', async ({ page, supabase }) => {
    await page.addInitScript(() => (Navigator.prototype.share = async () => {}))
    await openAs(page, supabase, aung)
    for (const joined of [false, true]) {
      if (joined) await supabase.as(may, 'join_pact', { slug, nickname: 'May' })
      for (const [width, height] of sizes) {
        await page.setViewportSize({ width, height })
        await page.goto(pact)
        await button(page, 'Invite friends').click()
        await button(page, 'Invite friends').focus()
        expect.soft(await page.evaluate(() => window.scrollY), `${width}x${height}`).toBe(0)
        await page.goto(pact)
        await expectReached(page, 'Lock in with friends')
        await expectReached(page, 'Leave this challenge')
      }
    }
  })
})
