import type { Page } from '@playwright/test'
import { people, type FakeSupabase } from './fake-supabase'
import { expect, test } from './test'

const { aung, may } = people
let pact: string // the address of a pact made by Aung

test.beforeEach(async ({ supabase }) => {
  await supabase.setToday('2026-12-25')
  const input = { goal: 'No sugar', dare: 'sing karaoke', start_date: '2027-01-01', nickname: 'Ko Aung' }
  pact = `/p/${await supabase.as<string>(aung, 'create_pact', input)}`
})

const goal = (page: Page) => page.getByRole('heading', { name: 'No sugar' })
const googleButton = (page: Page) => page.getByRole('button', { name: 'Continue with Google' })
// Only someone who is signed in sees this box, with the first word of their Google name in it.
const nickname = (page: Page) => page.getByLabel('What do your friends call you?')
const didNotLoad = (page: Page) => page.getByRole('heading', { name: 'That didn’t load' })

async function signIn(page: Page, supabase: FakeSupabase, person: typeof aung | null) {
  supabase.google = person
  await page.goto(pact)
  await googleButton(page).click()
}

test('open a pact signed out, sign in, land back on it, sign out', async ({ page, supabase }) => {
  await page.goto(pact)
  await expect(goal(page)).toBeVisible()
  await expect(page.getByRole('listitem')).toHaveText('Ko Aung')

  await signIn(page, supabase, may)
  await expect(nickname(page)).toHaveValue('May')
  await expect(goal(page)).toBeVisible()
  expect(new URL(page.url()).pathname + new URL(page.url()).search).toBe(pact)

  await page.goto('/')
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible()
  await page.goto(pact)
  await expect(googleButton(page)).toBeVisible()
  await page.reload()
  await expect(googleButton(page)).toBeVisible()
})

test('a pact knows which member you are', async ({ page, supabase }) => {
  await signIn(page, supabase, aung)
  const panel = page.getByRole('region', { name: 'You', exact: true })
  await expect(panel).toContainText('Ko Aung You')
  await expect(panel).toContainText('You’re in')
  await expect(page.getByRole('listitem')).toHaveCount(0) // nobody else has joined
})

test('the page never has an ID, email or photo, and scripts cannot read the session', async ({ page, supabase }) => {
  const secrets = [aung, may].flatMap(({ id, email, photo }) => [id, email, photo]).concat('Kyaw', 'Thu')
  async function expectNoSecrets(proofOfSignIn: string) {
    const html = await (await page.request.get(pact)).text()
    expect(html).toContain(proofOfSignIn)
    for (const secret of secrets) expect(html).not.toContain(secret)
    expect(await page.evaluate(() => document.cookie)).toBe('')
  }

  await signIn(page, supabase, may)
  await expect(nickname(page)).toHaveValue('May')
  await expectNoSecrets('value="May"')

  await page.context().clearCookies()
  await signIn(page, supabase, aung)
  await expect(page.getByText('You’re in')).toBeVisible()
  await expectNoSecrets('You’re in')
})

test('a cancelled sign-in comes back with a message, and the next try works', async ({ page, supabase }) => {
  await signIn(page, supabase, null)
  await expect(page.getByText('Sign-in didn’t work. Try again.')).toBeVisible()
  await expect(goal(page)).toBeVisible()
  expect(new URL(page.url()).pathname).toBe(pact)

  supabase.google = may
  await googleButton(page).click()
  await expect(nickname(page)).toHaveValue('May')
  await expect(page.getByText('Sign-in didn’t work')).toBeHidden()
})

test('the return address cannot lead to another site', async ({ request, baseURL }) => {
  for (const next of ['https://evil.com', '//evil.com', '/\\evil.com', '/%09/evil.com']) {
    const address = `/auth/callback?next=${encodeURIComponent(next)}`
    const { location } = (await request.get(address, { maxRedirects: 0 })).headers()
    expect(new URL(location, baseURL).href).toBe(`${baseURL}/?signin=failed`)
  }
})

test('people stay signed in when their access token expires', async ({ page, supabase }) => {
  supabase.signInSeconds = -1 // already expired, so the next page must refresh it
  await signIn(page, supabase, may)
  await expect(nickname(page)).toHaveValue('May')
  await page.reload()
  await expect(nickname(page)).toHaveValue('May')
})

test('Supabase is down: "That didn’t load", then "Try again" works', async ({ page, supabase }) => {
  supabase.failing = /get_pact/
  await page.goto(pact)
  await expect(didNotLoad(page)).toBeVisible()
  await expect(page.getByText('No challenge here')).toBeHidden()

  supabase.failing = null
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(goal(page)).toBeVisible()
})

test('Supabase goes down when a sign-in needs a refresh: the person is still signed in after', async ({ page, supabase }) => {
  await page.goto(pact)
  supabase.google = may
  supabase.signInSeconds = -1
  supabase.failing = /refresh_token|get_pact/
  await googleButton(page).click()
  await expect(didNotLoad(page)).toBeVisible({ timeout: 15_000 })

  supabase.failing = null
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(nickname(page)).toHaveValue('May')
})

test('a wrong link says "No challenge here"', async ({ page }) => {
  const response = await page.goto('/p/0000000000000000')
  expect(response?.status()).toBe(404)
  await expect(page.getByRole('heading', { name: 'No challenge here' })).toBeVisible()
})
