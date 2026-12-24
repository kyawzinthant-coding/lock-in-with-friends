import type { Locator, Page } from '@playwright/test'
import { startDates } from '../src/lib/start-dates'
import { crowd, people, type FakeSupabase } from './fake-supabase'
import { expect, test } from './test'

const { aung, may } = people
const [su, koKo, stranger] = crowd
const LINE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Line/14.0.0'

let pact: string // the address of the pact that "play" made

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const link = (page: Page, name: string) => page.getByRole('link', { name, exact: true })
const row = (page: Page, name: string) => page.getByRole('listitem').filter({ hasText: name })
const result = (page: Page) => page.locator('header').getByRole('heading', { level: 2 }) // "Game over" is a heading too
const winners = (page: Page) => page.getByRole('list', { name: 'Winners' }).getByRole('listitem')
const crown = (box: Locator) => box.locator('svg > path[d^="M-19 0-23-22"]') // from src/components/crew.tsx
const SUN = 'rgb(255, 210, 31)'
const FOG = 'rgb(217, 221, 224)'
const january = (day: number) => new Date(Date.UTC(2027, 0, day)).toISOString().slice(0, 10)
const x = (days: number) => 'x'.repeat(days)

type Player = { person: typeof aung; name: string; days: string }

// Every player's days are a line like "xx.x". The first player makes the pact. Then "today" is set to "day".
async function play(supabase: FakeSupabase, day: number, players: Player[], text = { goal: 'No sugar', dare: 'sing karaoke at Siam' }) {
  await supabase.setToday('2026-12-23')
  const [first, ...others] = players
  const input = { ...text, start_date: '2027-01-01', nickname: first.name }
  const slug = await supabase.as<string>(first.person, 'create_pact', input)
  for (const { person, name } of others) await supabase.as(person, 'join_pact', { slug, nickname: name })
  for (let today = 1; today < day; today++) {
    await supabase.setToday(january(today))
    for (const { person, days } of players) {
      if (days[today - 1] === 'x') await supabase.as(person, 'check_in', { slug })
    }
  }
  await supabase.setToday(january(day))
  pact = `/p/${slug}`
}

// The four people from the mockups.
const four = (...days: string[]): Player[] => [
  { person: aung, name: 'Aung', days: days[0] },
  { person: su, name: 'Su', days: days[1] },
  { person: may, name: 'May', days: days[2] },
  { person: koKo, name: 'Ko Ko', days: days[3] },
]
const MADE_IT = four(x(30), `.${x(29)}`, `..${x(28)}`, 'xxx')
const EARLY = four(x(19), x(19), x(11), 'xxx')
const NOBODY = four(x(6), x(6), x(6), x(6))

// Signs in on Home, because a finished pact has no Google button.
async function openAs(page: Page, supabase: FakeSupabase, person: typeof aung) {
  supabase.google = person
  await page.goto('/')
  await button(page, 'Sign in with Google').click()
  await expect(page.getByRole('heading', { name: 'Your challenges' })).toBeVisible()
  await page.goto(pact)
}

test('after day 30: who won, who owes the dare, and what to do next', async ({ page, supabase }) => {
  await play(supabase, 31, MADE_IT)
  await openAs(page, supabase, may)
  await expect(result(page)).toHaveText('Aung, Su and May won')
  await expect(page.getByText('It ended on')).toBeHidden()
  await expect(row(page, 'May')).toContainText('May You')
  await expect(winners(page)).toHaveText([
    /^Aung\s*Made it\s*3 lives left\s*30 check-ins$/,
    /^Su\s*Made it\s*2 lives left\s*29 check-ins$/,
    /^May You\s*Made it\s*1 life left\s*28 check-ins$/,
  ])
  await expect(crown(winners(page))).toHaveCount(3)
  await expect(page.getByRole('heading', { name: 'Game over' })).toBeVisible()
  await expect(crown(row(page, 'Ko Ko'))).toHaveCount(0)
  await expect(row(page, 'Ko Ko')).toContainText('Out on day 6. 3 check-ins')
  await expect(row(page, 'Ko Ko')).toContainText('No lives left')
  await expect(row(page, 'Ko Ko')).toContainText('Owes the dare')
  await expect(page.getByText('Ko Ko owes the dare:')).toBeVisible()
  await expect(link(page, 'Run it back?')).toBeInViewport({ ratio: 1 })
  await expect(button(page, 'Share the result')).toBeInViewport({ ratio: 1 })
  // Side by side, equally high, with the main one on the left.
  const main = (await link(page, 'Run it back?').boundingBox())!
  const second = (await button(page, 'Share the result').boundingBox())!
  expect(second.x).toBeGreaterThanOrEqual(main.x + main.width)
  expect([second.y, second.height]).toEqual([main.y, main.height])
  await expect(link(page, 'Start a challenge')).toBeHidden()
})

test('"Run it back?" opens Create with the same goal and dare, and a new date', async ({ page, supabase }) => {
  const text = { goal: 'သကြား & ชานม #1 100%?', dare: 'a+b=c & "24/7" <b>ร้องเพลง</b>' }
  await play(supabase, 31, MADE_IT, text)
  await openAs(page, supabase, may)
  await link(page, 'Run it back?').click()
  await expect(page.getByRole('heading', { name: 'Start a challenge' })).toBeVisible()
  await expect(page.getByLabel('Goal')).toHaveValue(text.goal)
  await expect(page.getByLabel('Dare')).toHaveValue(text.dare)
  await expect(page.getByLabel('First day')).toHaveValue(startDates(new Date()).preset)
  expect([...new URL(page.url()).searchParams.keys()]).toEqual(['goal', 'dare']) // so not the old date
})

test.describe('how it ended', () => {
  const endings = [
    { name: 'one person left', day: 23, players: four(x(22), x(19), x(11), 'xxx'), headline: 'Aung won', subline: 'It ended on day 22.', dare: 'Ko Ko owes the dare:', status: 'Outlasted everyone' },
    { name: 'the last two went out together', day: 23, players: EARLY, headline: 'Aung and Su won', subline: 'It ended on day 22.', dare: 'Ko Ko owes the dare:', status: 'Won. Out on day 22' },
    { name: 'everyone went out together', day: 10, players: NOBODY, headline: 'Nobody won', subline: 'Everyone went out on day 9.', dare: 'Everyone owes the dare:', status: 'Out on day 9' },
    { name: 'nobody went out', day: 31, players: four(x(30), x(30), x(30), x(30)), headline: 'Everyone won', subline: null, dare: 'Nobody went out:', status: 'Made it' },
    { name: 'two people owe the dare', day: 31, players: four(x(30), x(30), 'xxx', 'xxx'), headline: 'Aung and Su won', subline: null, dare: 'May and Ko Ko owe the dare:', status: 'Made it' },
  ]
  for (const { name, day, players, headline, subline, dare, status } of endings) {
    test(name, async ({ page, supabase }) => {
      await play(supabase, day, players)
      await page.goto(pact)
      await expect(result(page)).toHaveText(headline)
      if (subline) await expect(page.locator('header').getByText(subline)).toBeVisible()
      await expect(row(page, 'Aung')).toContainText(status)
      const nobodyWon = headline === 'Nobody won'
      await expect(page.locator('html')).toHaveCSS('background-color', nobodyWon ? FOG : SUN)
      // Winners stand on the shelf with a crown, also when they went out themselves. Everyone else is "Game over".
      await expect(crown(row(page, 'Aung'))).toHaveCount(nobodyWon ? 0 : 1)
      await expect(winners(page).filter({ hasText: 'Aung' })).toHaveCount(nobodyWon ? 0 : 1)
      await expect(crown(page.locator('main'))).toHaveCount(await winners(page).count())
      await expect(page.getByRole('heading', { name: 'Game over' })).toHaveCount(name === 'nobody went out' ? 0 : 1)
      await expect(page.getByText(dare)).toBeVisible()
      await expect(page.getByText('no dare this time')).toBeVisible({ visible: name === 'nobody went out' })
    })
  }

  test('more than 3 winners are counted, and so are 3 or more who owe the dare', async ({ page, supabase }) => {
    const players = [aung, may, ...crowd].slice(0, 8).map((person, i) => ({ person, name: `P${i + 1}`, days: i < 5 ? x(30) : '' }))
    await play(supabase, 31, players)
    await page.goto(pact)
    await expect(result(page)).toHaveText('5 people won')
    await expect(page.getByText('3 people owe the dare:')).toBeVisible()
    await expect(page.getByText('Owes the dare', { exact: true })).toHaveCount(3)
  })
})

test.describe('who is looking', () => {
  test('someone who owes the dare', async ({ page, supabase }) => {
    await play(supabase, 31, MADE_IT)
    await openAs(page, supabase, koKo)
    await expect(row(page, 'Ko Ko')).toContainText('You owe the dare')
    await expect(link(page, 'Run it back?')).toBeVisible()
    await expect(button(page, 'Share the result')).toBeVisible()
  })

  test('someone who is out, but owes nothing', async ({ page, supabase }) => {
    await play(supabase, 23, EARLY)
    await openAs(page, supabase, may)
    await expect(row(page, 'May')).toContainText('Out on day 14')
    await expect(page.getByText('You owe the dare')).toBeHidden()
    await expect(link(page, 'Run it back?')).toBeVisible()
    await expect(button(page, 'Share the result')).toBeVisible()
  })

  for (const visitor of ['signed out', 'signed in, but not a member']) {
    test(`${visitor}: the same page with only "Start a challenge"`, async ({ page, supabase }) => {
      await play(supabase, 31, MADE_IT)
      if (visitor === 'signed out') await page.goto(pact)
      else await openAs(page, supabase, stranger)
      await expect(result(page)).toHaveText('Aung, Su and May won')
      await expect(page.getByText('Ko Ko owes the dare:')).toBeVisible()
      await expect(page.getByText('You', { exact: true })).toBeHidden()
      await expect(page.getByRole('button')).toHaveCount(0)
      await expect(link(page, 'Run it back?')).toBeHidden()
      await expect(link(page, 'Start a challenge')).toHaveAttribute('href', '/new')
    })
  }

  test.describe('inside another app', () => {
    test.use({ userAgent: LINE })

    test('"Copy link" instead of "Start a challenge"', async ({ page, context, supabase, baseURL }) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write'])
      await play(supabase, 31, MADE_IT)
      await page.goto(`${pact}?fbclid=1`)
      await expect(result(page)).toHaveText('Aung, Su and May won')
      await expect(page.getByText('Open in your browser to start')).toBeVisible()
      await expect(link(page, 'Start a challenge')).toBeHidden()
      await button(page, 'Copy link').click()
      await expect(button(page, 'Link copied')).toBeVisible()
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`${baseURL}${pact}`)
    })
  })
})

test.describe('"Share the result"', () => {
  const texts = [
    { name: 'someone won', day: 31, players: MADE_IT, text: 'No sugar is over. See who won.' },
    { name: 'nobody won', day: 10, players: NOBODY, text: 'No sugar is over. Nobody won.' },
  ]
  for (const { name, day, players, text } of texts) {
    test(`opens the share sheet: ${name}`, async ({ page, supabase, baseURL }) => {
      await page.addInitScript(() => {
        const shared: ShareData[] = []
        Object.assign(window, { shared })
        Navigator.prototype.share = async (data) => void shared.push(data!)
      })
      await play(supabase, day, players)
      await openAs(page, supabase, may)
      await button(page, 'Share the result').click()
      const shared = await page.evaluate(() => (window as unknown as { shared: ShareData[] }).shared)
      expect(shared).toEqual([{ text, url: `${baseURL}${pact}` }])
    })
  }

  test('is "Copy link" in a browser without a share sheet', async ({ page, supabase }) => {
    await page.addInitScript(() => Reflect.deleteProperty(Navigator.prototype, 'share'))
    await play(supabase, 31, MADE_IT)
    await openAs(page, supabase, may)
    await expect(button(page, 'Copy link')).toBeVisible()
    await expect(button(page, 'Share the result')).toBeHidden()
  })
})

test('Arabic names stay in their place in the English sentences', async ({ page, supabase }) => {
  const players = four(x(30), x(30), 'xxx', 'xxx')
  for (const [i, name] of ['محمد', 'علي', 'سارة', 'Ko Ko'].entries()) players[i].name = name
  await play(supabase, 31, players)
  await page.goto(pact)
  await page.addStyleTag({ content: 'main * { font-size: 12px !important }' }) // so each sentence is on one line
  // Are these words of one sentence in this order on the screen, from left to right?
  const inOrder = (words: string[]) =>
    page.evaluate((words) => {
      const places = words.map((word) => {
        const texts = document.createTreeWalker(document.querySelector('main')!, NodeFilter.SHOW_TEXT)
        while (texts.nextNode()) {
          const { data } = texts.currentNode as Text
          if (!words.every((other) => data.includes(other))) continue
          const range = document.createRange()
          range.setStart(texts.currentNode, data.indexOf(word))
          range.setEnd(texts.currentNode, data.indexOf(word) + word.length)
          return range.getBoundingClientRect().left
        }
        return NaN
      })
      return places.every((place, i) => i === 0 || place > places[i - 1])
    }, words)
  expect(await inOrder(['محمد', 'and', 'علي', 'won'])).toBe(true)
  expect(await inOrder(['سارة', 'and', 'Ko Ko', 'owe the dare:'])).toBe(true)
})

test.describe('at 320 pixels', () => {
  test.use({ viewport: { width: 320, height: 568 } })

  const names = ['WWWWWWWWWWWWWWWWWWWWWWWW', 'ကိုအောင်ကျော်မင်းသန့်', 'สมชายผู้ยิ่งใหญ่', 'محمد عبد الرحمن']
  for (const winner of names) {
    test(`nothing sticks out or is covered when ${winner} wins`, async ({ page, supabase }) => {
      const others = names.filter((name) => name !== winner)
      const players = [winner, ...others].map((name, i) => ({ person: [aung, may, su, koKo][i], name, days: i === 0 ? x(5) : x(3 - i) }))
      await play(supabase, 6, players, { goal: 'W'.repeat(60), dare: 'M'.repeat(80) })
      await openAs(page, supabase, aung)
      await expect(result(page)).toContainText(winner)
      // Measures every element, because Screen cuts off what sticks out, and then the page is never too wide.
      // The range measures the text too, which can stick out of its element.
      const right = await page.evaluate(() => {
        const everything = document.createRange()
        everything.selectNodeContents(document.body)
        const boxes = [everything, ...document.querySelectorAll('body *')]
        return Math.max(...boxes.map((box) => box.getBoundingClientRect().right))
      })
      expect(right).toBeLessThanOrEqual(320)

      for (const target of [link(page, 'Run it back?'), button(page, 'Share the result'), link(page, 'Lock in with friends')]) {
        expect((await target.boundingBox())!.height).toBeGreaterThanOrEqual(44)
      }
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
      const dare = (await page.getByText('M'.repeat(80)).boundingBox())!
      expect(dare.y + dare.height).toBeLessThan((await link(page, 'Run it back?').boundingBox())!.y)
    })
  }

  test('"Out on day 22" stays on one line', async ({ page, supabase }) => {
    await play(supabase, 23, EARLY)
    await page.goto(pact)
    const lines = await row(page, 'Aung').getByText('Out on day 22').evaluate((element) => {
      const text = element.firstChild as Text
      const range = document.createRange()
      range.setStart(text, text.data.indexOf('Out'))
      range.setEnd(text, text.length)
      return range.getClientRects().length
    })
    expect(lines).toBe(1)
  })
})
