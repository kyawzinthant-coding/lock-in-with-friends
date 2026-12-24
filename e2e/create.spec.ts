import type { Page } from '@playwright/test'
import type { PactData } from '../src/lib/pact-view'
import { startDates } from '../src/lib/start-dates'
import { people, type FakeSupabase } from './fake-supabase'
import { expect, test } from './test'

// The app checks dates with the real clock, so these tests never set the day.
const { aung } = people
const NOT_SAVED = 'That didn’t save. Check Home before you try again.'
const HARD_GOAL = 'သကြား & ชานม #1 100%?'

const googleButton = (page: Page) => page.getByRole('button', { name: 'Continue with Google' })
const createButton = (page: Page) => page.getByRole('button', { name: 'Create challenge' })
const field = (page: Page, name: 'Goal' | 'Dare' | 'First day' | 'Your nickname') => page.getByLabel(name)
const pactsOf = (supabase: FakeSupabase, person = aung) => supabase.as<PactData[]>(person, 'my_pacts', {})

async function openForm(page: Page, query = '') {
  await page.goto(`/new${query}`)
  await googleButton(page).click()
  await expect(createButton(page)).toBeVisible()
}

async function fill(page: Page) {
  await field(page, 'Goal').fill('No sugar')
  await field(page, 'Dare').fill('sing karaoke')
  await field(page, 'First day').fill(startDates(new Date()).first)
  await field(page, 'Your nickname').fill('Ko Aung')
}

async function expectStillFilled(page: Page) {
  await expect(field(page, 'Goal')).toHaveValue('No sugar')
  await expect(field(page, 'Dare')).toHaveValue('sing karaoke')
  await expect(field(page, 'First day')).toHaveValue(startDates(new Date()).first)
  await expect(field(page, 'Your nickname')).toHaveValue('Ko Aung')
}

test('create a pact and land on its page. "Back" does not open the form again', async ({ page, supabase }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Start a challenge' }).click()
  await googleButton(page).click()
  await expect(field(page, 'Your nickname')).toHaveValue('Aung')
  await expect(field(page, 'First day')).toHaveValue(startDates(new Date()).preset)

  await page.goto('/') // now signed in, so Home is the page just before the form
  await page.getByRole('link', { name: 'Start a challenge' }).click()
  await expect(page.getByText('30 days. 3 lives each.')).toBeVisible()
  await fill(page)
  await createButton(page).click()
  await expect(page.getByRole('heading', { name: 'No sugar' })).toBeVisible()
  const [pact] = await pactsOf(supabase)
  expect(pact).toMatchObject({ goal: 'No sugar', dare: 'sing karaoke', startDate: startDates(new Date()).first })
  await expect(page).toHaveURL(`/p/${pact.slug}`)

  await page.goBack()
  await expect(page.getByRole('heading', { name: 'Your challenges' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'No sugar' })).toBeVisible()
})

test('every field error at once, tied to its field, with focus on the first', async ({ page, supabase }) => {
  await openForm(page)
  await field(page, 'Goal').fill('No sugar')
  await field(page, 'Dare').fill('x'.repeat(81))
  await field(page, 'First day').fill('2026-01-01')
  await field(page, 'Your nickname').fill(' ')
  await createButton(page).click()

  await expect(field(page, 'Dare')).toBeFocused()
  await expect(field(page, 'Dare')).toHaveAccessibleDescription(/Use 80 characters or fewer/)
  await expect(field(page, 'First day')).toHaveAccessibleDescription(/Pick a day from \w+ \d+ to \w+ \d+/)
  await expect(field(page, 'Your nickname')).toHaveAccessibleDescription(/Add a nickname/)
  await expect(page.locator('[aria-invalid=true]')).toHaveCount(3)
  await expect(field(page, 'Goal')).toHaveValue('No sugar')
  await expect(field(page, 'Dare')).toHaveValue('x'.repeat(81))
  expect(await pactsOf(supabase)).toEqual([])

  await fill(page)
  await createButton(page).click()
  await expect(page).toHaveURL(/\/p\//)
})

test('a failed save says so and keeps what was typed, and the next try works', async ({ page, supabase }) => {
  await openForm(page)
  await fill(page)
  supabase.failing = /create_pact/
  await createButton(page).click()
  await expect(page.getByText(NOT_SAVED)).toBeVisible()
  await expectStillFilled(page)

  // Text typed after the error comes along too.
  await field(page, 'Dare').fill('ร้องเพลง & dance #2')
  await page.getByRole('link', { name: 'Home' }).click()
  await expect(page.getByRole('heading', { name: 'Your challenges' })).toBeVisible()
  await page.goBack()
  await expect(field(page, 'Dare')).toHaveValue('ร้องเพลง & dance #2')
  await field(page, 'Dare').fill('sing karaoke')
  await expectStillFilled(page)

  // A tap that lands a bit above the word still opens Home.
  await createButton(page).click()
  await expect(page.getByText(NOT_SAVED)).toBeVisible()
  const word = (await page.getByRole('link', { name: 'Home' }).boundingBox())!
  await page.touchscreen.tap(word.x + word.width / 2, word.y + word.height / 2 - 16)
  await expect(page.getByRole('heading', { name: 'Your challenges' })).toBeVisible()
  await page.goBack()
  await expectStillFilled(page)

  supabase.failing = null
  await createButton(page).click()
  await expect(page).toHaveURL(/\/p\//)
})

test('the pact is saved but the connection drops before the answer', async ({ page, supabase }) => {
  await openForm(page)
  await fill(page)
  await page.route('**/new', async (route) => {
    await route.fetch()
    await route.abort()
  })
  await createButton(page).click()
  await expect(page.getByText(NOT_SAVED)).toBeVisible()
  await expectStillFilled(page)
  expect(await pactsOf(supabase)).toHaveLength(1)
})

test('a double tap creates one pact, and the button says it is saving', async ({ page, supabase }) => {
  await openForm(page)
  await fill(page)
  let calls = 0
  let letGo = () => {}
  const held = new Promise<void>((resolve) => (letGo = resolve))
  await page.route('**/new', async (route) => {
    if (route.request().method() === 'POST') calls++
    await held
    await route.continue()
  })
  await createButton(page).dblclick()
  const saving = page.getByRole('button', { name: 'Saving…' })
  await expect(saving).toHaveAttribute('aria-disabled', 'true')
  await expect(page.getByRole('status')).toHaveText('Saving…') // for screen readers
  await field(page, 'Goal').press('Enter')
  letGo()
  await expect(page).toHaveURL(/\/p\//)
  expect(calls).toBe(1)
  expect(await pactsOf(supabase)).toHaveLength(1)
})

test('signing in keeps the goal and the dare from the link, also after a cancelled try', async ({ page, supabase }) => {
  supabase.google = null
  await page.goto(`/new?${new URLSearchParams({ goal: HARD_GOAL, dare: 'ร้องเพลง & dance #2' })}`)
  await expect(page.getByRole('textbox')).toHaveCount(0)
  await expect(page.getByText('You were signed out')).toBeHidden()
  await expect(page.getByText('Sign in to start your challenge.')).toBeVisible()
  await googleButton(page).click()
  await expect(page.getByText('Sign-in didn’t work. Try again.')).toBeVisible()

  supabase.google = aung
  await googleButton(page).click()
  await expect(field(page, 'Goal')).toHaveValue(HARD_GOAL)
  await expect(field(page, 'Dare')).toHaveValue('ร้องเพลง & dance #2')
  await createButton(page).click()
  await expect(page.getByRole('heading', { name: HARD_GOAL })).toBeVisible()
})

for (const ending of ['the cookies are gone', 'Supabase refuses the sign-in']) {
  test(`signed out while typing (${ending}): signing in again brings everything back`, async ({ page, context, supabase }) => {
    await openForm(page)
    await fill(page)
    if (ending === 'the cookies are gone') await context.clearCookies()
    else supabase.refuseTokens()

    // Holds the signed-out page back, to see what the form says until then.
    let letGo = () => {}
    const held = new Promise<void>((resolve) => (letGo = resolve))
    await page.route('**/new?*', async (route) => {
      await held
      await route.continue()
    })
    const nextPage = page.waitForRequest('**/new?*')
    await createButton(page).click()
    await nextPage
    await expect(page.getByRole('button', { name: 'Saving…' })).toBeVisible()
    await expect(page.getByText('That didn’t save')).toBeHidden()

    letGo()
    await expect(page.getByText('You were signed out. Sign in and your challenge will still be here.')).toBeVisible()
    await googleButton(page).click()
    await expect(createButton(page)).toBeVisible()
    await expectStillFilled(page)
    await createButton(page).click()
    await expect(page).toHaveURL(/\/p\//)
  })
}

test.describe('inside another app, where Google refuses sign-in', () => {
  test.use({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Line/14.0.0' })

  test('"Copy link" copies this page, with the goal', async ({ page, context, baseURL }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.goto('/new?goal=No+sugar')
    await expect(page.getByText('Open in your browser to start')).toBeVisible()
    await expect(page.getByText('Sign in to start your challenge.')).toBeHidden()
    await expect(googleButton(page)).toBeHidden()

    await page.getByRole('button', { name: 'Copy link' }).click()
    await expect(page.getByRole('button', { name: 'Link copied' })).toBeVisible()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`${baseURL}/new?goal=No+sugar`)
    await expect(page.getByRole('button', { name: 'Copy link' })).toBeVisible()
  })

  test('if copying fails, the link is there to select. Home has no Google button either', async ({ page, baseURL }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }))
    await page.goto('/')
    await expect(page.getByText('Open in your browser to start')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeHidden()
    await page.getByRole('button', { name: 'Copy link' }).click()
    await expect(page.getByText(`${baseURL}/`, { exact: true })).toBeVisible()
  })
})
