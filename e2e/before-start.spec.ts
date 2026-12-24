import type { Page } from '@playwright/test'
import type { PactData } from '../src/lib/pact-view'
import { crowd, people, type FakeSupabase } from './fake-supabase'
import { expect, test } from './test'

const { aung, may } = people
const NOT_SAVED = 'That didn’t save. Check your connection and try again.'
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
const stamp = (page: Page) => page.getByText('You’re in', { exact: true })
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
  await expect(page.getByRole('link', { name: 'Privacy' })).toBeVisible()

  await openAs(page, supabase, may)
  await expect(nickname(page)).toHaveValue('May')
  await nickname(page).fill('Ma May')
  await joinButton(page).click()

  await expect(stamp(page)).toBeVisible()
  await expect(page.getByRole('listitem')).toHaveText(['Ko Aung', 'Ma May You'])
  await expect(page).toHaveURL(pact)
  await page.reload()
  await expect(page.getByRole('listitem')).toHaveText(['Ko Aung', 'Ma May You'])
})

test('leaving works, and so does joining again', async ({ page, supabase }) => {
  await supabase.as(may, 'join_pact', { slug, nickname: 'Ma May' })
  await openAs(page, supabase, may)
  await button(page, 'Leave this challenge').click()
  await expect(joinButton(page)).toBeVisible()
  await expect(page.getByRole('listitem')).toHaveText(['Ko Aung'])
  expect(await members(supabase)).toHaveLength(1)

  await joinButton(page).click()
  await expect(stamp(page)).toBeVisible()
  await expect(page.getByRole('listitem')).toHaveText(['Ko Aung', 'May You'])
})

test('leaving fails: say so, stay on the list, and the next try works', async ({ page, supabase }) => {
  await openAs(page, supabase, aung)
  await page.route(`**${pact}`, (route) => route.abort())
  await button(page, 'Leave this challenge').click()
  await expect(page.getByText(NOT_SAVED)).toBeVisible()
  await expect(stamp(page)).toBeVisible()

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

test('alone in a pact, then a friend joins while the tab is open', async ({ page, supabase }) => {
  await openAs(page, supabase, aung)
  await expect(heading(page, 'Only you so far')).toBeVisible()
  await expect(page.getByText('If nobody joins before Jan 1, it won’t start.')).toBeVisible()

  await supabase.as(may, 'join_pact', { slug, nickname: 'May' })
  await comeBack(page)
  await expect(page.getByRole('listitem')).toHaveText(['Ko Aung You', 'May'])
  await expect(heading(page, 'Only you so far')).toBeHidden()
})

test('the last day says "Starts tomorrow", with no number or stamp', async ({ page, supabase }) => {
  await supabase.setToday('2026-12-31')
  await openAs(page, supabase, aung)
  await expect(page.getByText('Starts tomorrow')).toBeVisible()
  await expect(stamp(page)).toBeHidden()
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
      await expect(stamp(page)).toBeHidden()

      supabase.failing = null
      await page.unrouteAll()
      await joinButton(page).click()
      await expect(page.getByRole('listitem')).toHaveText(['Ko Aung', 'မေ You'])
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
    await expect(stamp(page)).toBeHidden()
    await nickname(page).press('Enter')
    letGo()
    await expect(stamp(page)).toBeVisible()
    expect(calls).toBe(1)
  })

  test('already joined in another tab: show the pact, with the name from there', async ({ page, supabase }) => {
    await openAs(page, supabase, may)
    await supabase.as(may, 'join_pact', { slug, nickname: 'First name' })
    await joinButton(page).click()
    await expect(page.getByRole('listitem')).toHaveText(['Ko Aung', 'First name You'])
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
      await expect(stamp(page)).toBeVisible()
      await expect(page.getByRole('listitem')).toHaveText(['Ko Aung', 'Ma May & မေ You'])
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
  await expect(stamp(page)).toBeVisible()
  await expect(page.getByRole('listitem')).toHaveCount(20)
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
