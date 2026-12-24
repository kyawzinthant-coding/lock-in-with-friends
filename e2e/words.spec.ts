// People see "challenge", never "pact". Only code, database names and links say "pact".
import type { Page } from '@playwright/test'
import { crowd, people, type FakeSupabase } from './fake-supabase'
import { expect, test } from './test'

const { aung, may } = people

// Pacts in every stage on the same day, January 5. Returns their addresses.
async function makePacts(supabase: FakeSupabase) {
  await supabase.setToday('2026-12-25')
  const make = async (goal: string, start_date: string, [first, ...others]: (typeof aung)[]) => {
    const input = { goal, dare: 'sing karaoke', start_date, nickname: first.name }
    const slug = await supabase.as<string>(first, 'create_pact', input)
    for (const person of others) await supabase.as(person, 'join_pact', { slug, nickname: person.name })
    return `/p/${slug}`
  }
  const pacts = {
    alone: await make('Alone', '2027-01-20', [aung]),
    waiting: await make('Waiting', '2027-01-20', [aung, may]),
    invited: await make('Invited', '2027-01-20', [may]),
    full: await make('Full', '2027-01-20', [may, ...crowd]),
    running: await make('Running', '2027-01-04', [aung, may]),
    notStarted: await make('Not started', '2027-01-01', [aung]),
    finished: await make('Finished', '2027-01-01', [aung, may]),
  }
  await supabase.setToday('2027-01-05')
  return pacts
}

/** Opens a screen, waits for a text that only this screen has, and looks for the old word. */
async function expectNoPact(page: Page, path: string, text: string) {
  await page.goto(path)
  await expect(page.getByText(text).first()).toBeVisible()
  const body = page.locator('body')
  // The last one is what a screen reader gets, which has the labels of lists and pictures too.
  const words = [await page.title(), await body.innerText(), await body.ariaSnapshot()].join('\n')
  expect.soft(words, `${path} (${text})`).not.toMatch(/\bpacts?\b/i)
}

async function signIn(page: Page) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Sign in with Google' }).click()
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible()
}

test('no screen says "pact"', async ({ page, supabase }) => {
  const pacts = await makePacts(supabase)
  await expectNoPact(page, '/', 'Miss 3 and you’re out')
  await expectNoPact(page, '/new', 'Sign in to start')
  await expectNoPact(page, '/new?signin=expired', 'You were signed out')
  await expectNoPact(page, '/privacy', 'What we store')
  await expectNoPact(page, '/p/nothinghere', 'Check the link')
  await expectNoPact(page, pacts.invited, 'wants you in')
  await expectNoPact(page, pacts.full, 'All 20 spots are taken')
  await expectNoPact(page, pacts.running, 'Sign in to check in')
  await expectNoPact(page, pacts.notStarted, 'Only Aung Kyaw joined')
  await expectNoPact(page, pacts.finished, 'Nobody won')

  await signIn(page)
  await expectNoPact(page, '/', 'Sign out')
  await expectNoPact(page, '/new', 'Your nickname')
  await expectNoPact(page, pacts.alone, 'Only you so far')
  await expectNoPact(page, pacts.waiting, 'You’re in')
  await expectNoPact(page, pacts.invited, 'What do your friends call you?')
  await expectNoPact(page, pacts.running, 'Not yet today')
  await expectNoPact(page, pacts.finished, 'Run it back?')
})

test('no screen says "pact": Home before the first one', async ({ page }) => {
  await signIn(page)
  await expectNoPact(page, '/', 'Got a link from a friend?')
})
