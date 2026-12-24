// The new look, tested from "Words and look" in the spec and from DESIGN.md, not from the code.
// Every drawing is read back and compared with the words beside it, and both with the rules worked out here.
import { readFileSync } from 'node:fs'
import type { Browser, Locator, Page } from '@playwright/test'
import type { PactData } from '../src/lib/pact-view'
import { crowd, people, type FakeSupabase } from './fake-supabase'
import { expect, test } from './test'

const { aung, may } = people
const [su, ko, stranger] = crowd
type Person = typeof aung

const SKY = 'rgb(174, 224, 255)'
const SUN = 'rgb(255, 210, 31)'
const FOG = 'rgb(217, 221, 224)'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const checkInButton = (page: Page) => button(page, 'I did it today')
const panel = (page: Page) => page.getByRole('region', { name: 'You', exact: true })
const rows = (page: Page) => page.getByRole('listitem')
const pactLink = (page: Page) => page.getByRole('listitem').getByRole('link')
const comeBack = (page: Page) => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
const january = (day: number) => new Date(Date.UTC(2027, 0, day)).toISOString().slice(0, 10)
const pageColor = (page: Page) => page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor)

async function newPhone(browser: Browser, viewport = { width: 390, height: 844 }) {
  const context = await browser.newContext({ viewport })
  return context.newPage()
}

async function signIn(page: Page, supabase: FakeSupabase, person: Person) {
  supabase.google = person
  await page.goto('/')
  await button(page, 'Sign in with Google').click()
  await expect(page.getByRole('heading', { name: 'Your challenges' })).toBeVisible()
}

type Friend = { person: Person; name: string }

async function makePact(supabase: FakeSupabase, [first, ...others]: Friend[], goal = 'No sugar', dare = 'sing karaoke') {
  await supabase.setToday('2026-12-23')
  const slug = await supabase.as<string>(first.person, 'create_pact', { goal, dare, start_date: '2027-01-01', nickname: first.name })
  for (const { person, name } of others) {
    await new Promise((resolve) => setTimeout(resolve, 5)) // the test database only counts whole milliseconds
    await supabase.as(person, 'join_pact', { slug, nickname: name })
  }
  return slug
}

async function savedDays(supabase: FakeSupabase, person: Person, slug: string) {
  const { members, checkIns } = await supabase.as<PactData>(person, 'get_pact', { slug })
  const you = members.find((member) => member.isYou)
  return checkIns.filter(({ memberId }) => memberId === you?.id).map(({ day }) => day)
}

// The approved drawings. Place in the join order picks the shape (mod 10) and the color (mod 7).
const design = new Function('document', `${readFileSync('design/mockups/crew.js', 'utf8')}; return { SHAPES, COLORS }`)({
  querySelectorAll: () => [],
}) as { SHAPES: { d: string }[]; COLORS: { body: string }[] }
const characters = Array.from({ length: 20 }, (_, place) => `${design.SHAPES[place % 10].d}|${design.COLORS[place % 7].body}`)

/** What is drawn in each of these boxes: whose character, its mood, its plasters and its hearts. And the visible words. */
const read = (boxes: Locator) =>
  boxes.evaluateAll((boxes, characters) => {
    // The mouth of each face. Half of those who wait are sleepy, the other half looks away.
    const faces = {
      done: 'path[d="M-20 15H20C20 43.4-20 43.4-20 15Z"]',
      waiting: 'ellipse[cx="2"][cy="21"], path[d="M-10 21 12 17"]',
      last: 'path[d="M-17 22q5-8 10 0t10 0 10 0"]',
      out: 'path[d="M-18 19q5-5 10 0t10 0 10 0 10 0"]',
      joined: 'path[d="M-15 17Q0 33 15 15"]',
      crown: 'path[d="M-19 0-23-22-10-12 0-27 10-12 23-22 19 0Z"]', // not a face: winners wear it above "done"
    }
    const isVisible = (part: Element) => part.checkVisibility({ visibilityProperty: true, opacityProperty: true })
    return boxes.map((box) => {
      const paths = [...box.querySelectorAll('path')].filter(isVisible)
      const drawn = paths.map((path) => `${path.getAttribute('d')}|${path.getAttribute('fill')}`)
      const moods = Object.entries(faces).flatMap(([mood, mouth]) => ([...box.querySelectorAll(mouth)].some(isVisible) ? [mood] : []))
      if (!moods.length) throw new Error(`A face that is not in crew.js: ${box.textContent}`)
      const hearts = paths.filter((path) => path.getAttribute('d')?.startsWith('M12 20.6C'))
      const full = hearts.filter((heart) => heart.getAttribute('fill') !== 'none').length
      return {
        places: characters.flatMap((character, place) => (drawn.includes(character) ? [place] : [])),
        mood: moods.join('+'),
        plasters: box.querySelectorAll('rect[rx="6"]').length,
        hearts: hearts.length ? `${full} of ${hearts.length}` : 'none',
        text: (box as HTMLElement).innerText.replace(/\s+/g, ' ').trim(),
      }
    })
  }, characters)

/** The facts in the words of a row, the panel or Home. */
function facts(text: string) {
  const all = (pattern: RegExp) => [...new Set(text.match(pattern) ?? [])]
  return {
    status: all(/Done today|Not yet today|Out on day \d+|Made it|Outlasted everyone/g),
    lives: all(/\w+ (?:life|lives) left/g),
    checkIns: all(/\d+ check-ins?/g),
    owes: /Owes the dare|You owe the dare/.test(text),
  }
}

const livesWords = ['No lives left', '1 life left', '2 lives left', '3 lives left']

/** The rules, worked out here from the spec. "days" has an "x" for each check-in and a "." for each miss. */
function stand(days: string, day: number, checkedIn: boolean) {
  const over = days.slice(0, day - 1) // only days that have ended can be misses
  const misses = [...over].flatMap((mark, i) => (mark === '.' ? [i + 1] : []))
  const outOn = misses[2] ?? null
  const lives = Math.max(0, 3 - misses.length)
  const done = !outOn && checkedIn && days[day - 1] === 'x'
  const checkIns = [...over].filter((mark) => mark === 'x').length + Number(done)
  return {
    outOn,
    facts: {
      status: [outOn ? `Out on day ${outOn}` : done ? 'Done today' : 'Not yet today'],
      lives: [livesWords[lives]],
      checkIns: [`${checkIns} check-in${checkIns === 1 ? '' : 's'}`],
    },
    drawing: {
      mood: outOn ? 'out' : done ? 'done' : lives === 1 ? 'last' : 'waiting',
      plasters: outOn ? 0 : 3 - lives,
      hearts: `${lives} of 3`,
    },
    color: outOn ? FOG : done ? SUN : SKY,
  }
}

test('a whole challenge on five phones: every drawing, word and color follows the rules, and nobody changes character', async ({ browser, supabase }) => {
  test.setTimeout(240_000)
  const friends = [
    { person: aung, name: 'Captain', days: 'x'.repeat(30) },
    { person: may, name: 'Em', days: 'x.xx.' + 'x'.repeat(25) }, // one life left from day 6
    { person: su, name: 'Sweet', days: '.x..' }, // the first one out, on day 4
    { person: ko, name: 'Bear', days: 'x.xxx.x.' }, // out on day 8
  ]
  const slug = await makePact(supabase, friends)
  const phones: { page: Page; owner: string }[] = []
  for (const { person, name } of friends) {
    const page = await newPhone(browser)
    await signIn(page, supabase, person)
    phones.push({ page, owner: name })
  }
  phones.push({ page: await newPhone(browser), owner: 'nobody' }) // signed out

  const checkIns = async (day: number) => {
    for (const { person, days } of friends) if (days[day - 1] === 'x') await supabase.as(person, 'check_in', { slug })
  }

  type Now = ReturnType<typeof stand>[] // how each friend stands, in the order they joined

  async function expectBoard(page: Page, owner: string, now: Now, when: string) {
    const firstOut = Math.min(...now.map(({ outOn }) => outOn ?? Infinity))
    const others = await read(rows(page))
    expect(others, when).toHaveLength(friends.filter(({ name }) => name !== owner).length)
    for (const [place, { name }] of friends.entries()) {
      const isOwner = name === owner
      const { text, ...drawing } = isOwner ? (await read(panel(page)))[0] : others.find(({ text }) => text.startsWith(name))!
      const { outOn, facts: words, drawing: expected } = now[place]
      const owes = outOn !== null && outOn === firstOut
      expect.soft(drawing, `${when}: the drawing of ${name}`).toEqual({ places: [place], ...expected })
      expect.soft(facts(text), `${when}: the words of ${name}`).toEqual({ ...words, owes })
      expect.soft(text.includes('You owe the dare'), `${when}: "You owe the dare", ${name}`).toBe(isOwner && owes)
      expect.soft(text.includes('Game over'), `${when}: "Game over", ${name}`).toBe(isOwner && outOn !== null)
    }
    const you = now[friends.findIndex(({ name }) => name === owner)]
    expect.soft(await pageColor(page), when).toBe(you?.color ?? SKY)
  }

  async function expectHome(page: Page, place: number, { drawing, facts: words, outOn, color }: Now[number], when: string) {
    const [home] = await read(pactLink(page))
    expect.soft([home.places, home.mood, home.plasters], when).toEqual([[place], drawing.mood, drawing.plasters])
    expect.soft(facts(home.text).lives, when).toEqual(words.lives)
    expect.soft(home.text, when).toContain(outOn ? 'You’re out' : words.status[0])
    await expect.soft(pactLink(page), when).toHaveCSS('background-color', color)
  }

  const looksOn = [1, 2, 3, 4, 5, 6, 8, 9, 30]
  for (let day = 1; day <= 30; day++) {
    await supabase.setToday(january(day))
    for (const evening of [false, true]) {
      if (evening) await checkIns(day)
      if (!looksOn.includes(day)) continue
      const now = friends.map(({ days }) => stand(days, day, evening))
      for (const [i, { page, owner }] of phones.entries()) {
        const when = `day ${day}, ${evening ? 'evening' : 'morning'}, phone of ${owner}`
        await page.goto(`/p/${slug}`)
        await expect(page.locator('header'), when).toContainText(`Day ${day} of 30`)
        await expectBoard(page, owner, now, when)
        if (!evening || !now[i]) continue
        await page.goto('/')
        await expectHome(page, i, now[i], `${when}, Home`)
      }
    }
  }

  // The characters are still the same on the finished page.
  await supabase.setToday(january(31))
  for (const { page, owner } of phones) {
    await page.goto(`/p/${slug}`)
    await expect(page.locator('header')).toContainText('Captain and Em won')
    const everyone = await read(rows(page))
    const places = friends.map(({ name }) => everyone.find(({ text }) => text.startsWith(name))?.places)
    expect.soft(places, `finished, phone of ${owner}`).toEqual([[0], [1], [2], [3]])
    await page.context().close()
  }
})

test('someone leaves before the start: characters move up, and every phone agrees, also on tabs that were open', async ({ browser, supabase }) => {
  test.setTimeout(90_000)
  const friends = [aung, may, su, ko].map((person, i) => ({ person, name: ['Captain', 'Em', 'Sweet', 'Bear'][i] }))
  const slug = await makePact(supabase, friends)
  const phones: Page[] = []
  for (const { person } of friends) {
    const page = await newPhone(browser)
    await signIn(page, supabase, person)
    await page.goto(`/p/${slug}`)
    await expect(panel(page)).toContainText('You’re in')
    phones.push(page)
  }
  const [captain, em, sweet, bear] = phones

  const expectOrder = async (names: string[], reload: (page: Page) => Promise<unknown>) => {
    for (const [i, page] of phones.entries()) {
      const { name } = friends[i]
      if (!names.includes(name)) continue
      await reload(page)
      // The page is right when the last one who joined is at the last place.
      await expect.poll(async () => {
        const boxes = [...(await read(rows(page))), ...(await read(panel(page)))]
        return names.map((name) => boxes.filter(({ text }) => text.startsWith(name)).map(({ places }) => places))
      }, `${name} sees everyone`).toEqual(names.map((_, place) => [[place]]))
    }
  }
  await expectOrder(['Captain', 'Em', 'Sweet', 'Bear'], comeBack)

  await button(em, 'Leave this challenge').click()
  await expect(button(em, 'I’m in')).toBeVisible()
  await expectOrder(['Captain', 'Sweet', 'Bear'], comeBack)

  // Coming back means the last place, not the old one.
  await em.getByLabel('What do your friends call you?').fill('Em')
  await button(em, 'I’m in').click()
  await expect(panel(em)).toContainText('You’re in')
  await expectOrder(['Captain', 'Sweet', 'Bear', 'Em'], comeBack)

  await button(captain, 'Leave this challenge').click()
  await expect(button(captain, 'I’m in')).toBeVisible()
  const last = ['Sweet', 'Bear', 'Em']
  await expectOrder(last, comeBack)

  await supabase.setToday(january(1))
  await expectOrder(last, (page) => page.reload())
  for (const [i, page] of [sweet, bear, em].entries()) {
    await page.goto('/')
    expect((await read(pactLink(page)))[0].places).toEqual([i])
  }
  for (const page of phones) await page.context().close()
})

test.describe('20 friends', () => {
  const twenty = [aung, may, ...crowd.slice(0, 18)].map((person, i) => ({ person, name: `P${i + 1}.` }))

  test('20 different characters. Everyone goes out on the same day: nobody won, everyone owes the dare', async ({ page, browser, supabase }) => {
    const slug = await makePact(supabase, twenty)
    await supabase.setToday(january(1))
    const outsider = await newPhone(browser, { width: 320, height: 568 })
    await signIn(page, supabase, twenty[19].person)
    const expectAll = async (screen: Page, mood: string, others: number) => {
      const boxes = [...(await read(rows(screen))), ...(others === 19 ? await read(panel(screen)) : [])]
      expect(boxes).toHaveLength(20)
      for (const [place, { name }] of twenty.entries()) {
        const box = boxes.find(({ text }) => text.startsWith(name))
        expect.soft([box?.places, box?.mood], name).toEqual([[place], mood])
      }
      return boxes
    }
    await page.goto(`/p/${slug}`)
    await expectAll(page, 'waiting', 19)

    await supabase.setToday(january(3)) // two misses, and the third day is still open
    await page.reload()
    await expectAll(page, 'last', 19)
    await expect(checkInButton(page)).toBeVisible()

    await supabase.setToday(january(4))
    await page.reload()
    await outsider.goto(`/p/${slug}`)
    for (const screen of [page, outsider]) {
      await expect(screen.locator('header')).toContainText('Nobody won')
      await expect(screen.getByText('Everyone owes the dare:')).toBeVisible()
      expect(await pageColor(screen)).toBe(FOG)
      for (const { text } of await expectAll(screen, 'out', 20)) {
        expect.soft(facts(text)).toMatchObject({ status: ['Out on day 3'], lives: ['No lives left'], checkIns: ['0 check-ins'] })
      }
    }
    await page.goto('/')
    await expect(pactLink(page)).toHaveCSS('background-color', FOG)
    await outsider.context().close()
  })
})

test('two friends: when one goes out it is over, and only that one reads "You owe the dare"', async ({ browser, supabase }) => {
  const friends = [{ person: aung, name: 'Captain' }, { person: may, name: 'Em' }]
  const slug = await makePact(supabase, friends)
  const phones: Page[] = []
  for (const { person } of friends) {
    const page = await newPhone(browser)
    await signIn(page, supabase, person)
    await supabase.setToday(january(1))
    await page.goto(`/p/${slug}`)
    phones.push(page)
  }
  for (const day of [1, 2, 3]) {
    await supabase.setToday(january(day))
    await supabase.as(aung, 'check_in', { slug })
  }
  await expect(phones[1].locator('header')).toContainText('Day 1 of 30')
  await supabase.setToday(january(4))
  for (const [i, page] of phones.entries()) { // both boards were left open
    await comeBack(page)
    await expect(page.locator('header')).toContainText('Captain won')
    await expect(page.locator('header')).toContainText('It ended on day 3.')
    await expect(rows(page).filter({ hasText: 'Captain' })).toContainText('Outlasted everyone')
    await expect(rows(page).filter({ hasText: 'Em' })).toContainText(i === 1 ? 'You owe the dare' : 'Owes the dare')
    await expect(page.getByText('You owe the dare')).toHaveCount(i)
    await expect(checkInButton(page)).toBeHidden()
    await page.context().close()
  }
})

test.describe('yellow and "Done today" only after the check-in is saved', () => {
  let slug: string

  // Notes, on every frame, whether anything large is yellow and whether your panel says that you are done.
  // Each page load starts a new list.
  const watch = (page: Page) =>
    page.addInitScript((SUN) => {
      const seen: string[] = []
      Object.assign(window, { seen })
      const look = () => {
        requestAnimationFrame(look)
        const you = document.querySelector<HTMLElement>('section[aria-label="You"]')
        if (!you) return
        const isYellow = (element: Element) => {
          const { width, height } = element.getBoundingClientRect()
          const shows = element.checkVisibility({ visibilityProperty: true, opacityProperty: true })
          return shows && width * height > 5000 && getComputedStyle(element).backgroundColor === SUN
        }
        const yellow = [document.documentElement, ...document.querySelectorAll('body *')].some(isYellow)
        const done = /Done today|Safe until tomorrow/.test(you.innerText)
        const now = `${yellow ? 'yellow' : 'blue'}, ${done ? 'done' : 'not yet'}`
        if (seen.at(-1) !== now) seen.push(now)
      }
      requestAnimationFrame(look)
    }, SUN)
  const seen = (page: Page) => page.evaluate(() => (window as unknown as { seen: string[] }).seen)

  const animationStarts = (page: Page) =>
    page.evaluate(() => new Promise<void>((resolve) => document.addEventListener('animationstart', () => resolve(), { once: true })))

  const expectDone = async (page: Page) => {
    await expect(panel(page).getByText('Safe until tomorrow')).toBeVisible()
    await expect(button(page, 'Done today')).toBeVisible()
    await expect.poll(() => pageColor(page)).toBe(SUN)
  }
  const expectNotYet = async (page: Page, day: number) => {
    await expect(page.locator('header')).toContainText(`Day ${day} of 30`)
    await expect(checkInButton(page)).toBeVisible()
    await expect(panel(page)).toContainText('Not yet today')
    await expect(panel(page)).not.toContainText('Safe until tomorrow', { useInnerText: true })
    await expect.poll(() => pageColor(page)).toBe(SKY)
  }

  test.beforeEach(async ({ page, supabase }) => {
    slug = await makePact(supabase, [{ person: aung, name: 'Captain' }, { person: may, name: 'Em' }])
    await supabase.setToday(january(1))
    await watch(page)
    await signIn(page, supabase, may)
    await pactLink(page).click()
    await expect(checkInButton(page)).toBeVisible()
  })

  // Keeps the check-in on its way until "letGo".
  async function hold(page: Page) {
    let letGo = () => {}
    const wait = new Promise<void>((resolve) => (letGo = resolve))
    await page.route(`**/p/${slug}`, async (route) => {
      if (route.request().method() === 'POST') await wait
      await route.continue().catch(() => {}) // the page may be gone
    })
    return letGo
  }

  test('midnight passes while it is on its way: no yellow on any frame, and nothing is saved', async ({ page, supabase }) => {
    const letGo = await hold(page)
    await checkInButton(page).click()
    await expect(button(page, 'Saving…')).toBeVisible()
    await supabase.setToday(january(2))
    letGo()
    await expect(page.getByText('Too late for yesterday.')).toBeVisible()
    await expectNotYet(page, 2)
    await expect(panel(page)).toContainText('2 lives left')
    await page.waitForTimeout(700)
    expect(await seen(page)).toEqual(['blue, not yet'])
    expect(await savedDays(supabase, may, slug)).toEqual([])
  })

  test('a reload before it is saved shows the truth', async ({ page, supabase }) => {
    await hold(page)
    await checkInButton(page).click()
    await expect(button(page, 'Saving…')).toBeVisible()
    await page.reload()
    await expectNotYet(page, 1)
    expect(await seen(page)).toEqual(['blue, not yet'])
    expect(await savedDays(supabase, may, slug)).toEqual([])
  })

  test('a reload in the middle of the jump: done from the first frame', async ({ page, supabase }) => {
    const started = animationStarts(page)
    await checkInButton(page).click()
    await started
    expect(await savedDays(supabase, may, slug)).toEqual([january(1)])
    await page.reload()
    await expectDone(page)
    await page.waitForTimeout(700)
    expect(await seen(page)).toEqual(['yellow, done'])
  })

  test('Back in the middle of the jump, then Forward: both screens say done', async ({ page }) => {
    const started = animationStarts(page)
    await checkInButton(page).click()
    await started
    await page.goBack()
    await expect(page.getByRole('heading', { name: 'Your challenges' })).toBeVisible()
    await expect(pactLink(page)).toContainText('Done today')
    await expect(pactLink(page)).toHaveCSS('background-color', SUN)
    await page.goForward()
    await expectDone(page)
  })

  test('midnight in the middle of the jump: the new day starts blue, and yesterday counts', async ({ page, supabase }) => {
    const started = animationStarts(page)
    await checkInButton(page).click()
    await started
    await supabase.setToday(january(2))
    await comeBack(page)
    await expectNotYet(page, 2)
    await page.waitForTimeout(1200) // the rest of the moment must not bring the yellow back
    await expectNotYet(page, 2)
    await expect(panel(page)).toContainText('3 lives left')
    await expect(panel(page)).toContainText('1 check-in')
    await checkInButton(page).click()
    await expectDone(page)
    expect(await savedDays(supabase, may, slug)).toEqual([january(1), january(2)])
  })

  test('two tabs tapped at the same moment: both done, saved once', async ({ page, supabase }) => {
    const other = await page.context().newPage()
    await other.goto(`/p/${slug}`)
    await Promise.all([checkInButton(page).click(), checkInButton(other).click()])
    for (const tab of [page, other]) {
      await expectDone(tab)
      await expect(panel(tab)).toContainText('1 check-in')
    }
    expect(await savedDays(supabase, may, slug)).toEqual([january(1)])
  })

  test('it fails here and is saved on another phone: blue here until this phone knows', async ({ page, browser, supabase }) => {
    supabase.failing = /check_in/
    await checkInButton(page).click()
    await expect(button(page, 'Try again')).toBeVisible()
    supabase.failing = null
    const other = await newPhone(browser)
    await signIn(other, supabase, may)
    await other.goto(`/p/${slug}`)
    await checkInButton(other).click()
    await expectDone(other)
    expect(await seen(page)).toEqual(['blue, not yet'])
    await comeBack(page)
    await expectDone(page)
    await expect(page.getByText('That didn’t save.')).toBeHidden()
    await other.context().close()
  })
})

const cut = (text: string, length: number) => [...text.repeat(20)].slice(0, length).join('')
const LANGUAGES = {
  Thai: 'ออกกำลังกายทุกวันตอนเช้าก่อนไปทำงานและไม่กินน้ำตาลเลยนะ',
  Burmese: 'နေ့တိုင်းမနက်စောစောထပြီးလေ့ကျင့်ခန်းလုပ်မယ်သကြားမစားဘူး',
  Arabic: 'بدون سكر لمدة ثلاثين يوما كاملا ',
  emoji: '👩🏽‍🚀🍭🚫',
  HTML: '<img src=x onerror=hacked=1>&amp;<b>',
}

/** Text that sticks out, is cut off, lies on other text, or is behind the pinned panel wherever you scroll. */
const hiddenText = (page: Page) =>
  page.evaluate(async () => {
    await document.fonts.ready
    const problems = new Set<string>()
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    const texts: { node: Text; parent: HTMLElement; pinned: Element | null; label: string }[] = []
    while (walker.nextNode()) {
      const node = walker.currentNode as Text
      const parent = node.parentElement!
      if (!node.data.trim() || !parent.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue
      if (parent.closest('script, style, noscript, next-route-announcer, svg, .sr-only')) continue
      let pinned: Element | null = parent
      while (pinned && !['sticky', 'fixed'].includes(getComputedStyle(pinned).position)) pinned = pinned.parentElement
      texts.push({ node, parent, pinned, label: `"${node.data.trim().slice(0, 30)}"` })
    }
    const boxes = (node: Text) => {
      const range = document.createRange()
      range.selectNodeContents(node)
      return [...range.getClientRects()].filter(({ width, height }) => width > 1 && height > 1)
    }
    for (const { node, parent, label } of texts) {
      for (const box of boxes(node)) {
        if (box.left < -0.5 || box.right > document.documentElement.clientWidth + 0.5) problems.add(`${label} sticks out`)
        for (let around: HTMLElement | null = parent; around && around !== document.body; around = around.parentElement) {
          if (getComputedStyle(around).overflow === 'visible') continue
          const edge = around.getBoundingClientRect()
          // The box of a letter is a bit taller than the letter.
          const slack = box.height * 0.25
          if (box.left < edge.left - 1 || box.right > edge.right + 1 || box.top < edge.top - slack || box.bottom > edge.bottom + slack) problems.add(`${label} is cut off`)
        }
      }
    }
    for (const [i, one] of texts.entries()) {
      for (const other of texts.slice(i + 1)) {
        if (one.pinned !== other.pinned) continue
        for (const a of boxes(one.node)) for (const b of boxes(other.node)) {
          const across = Math.min(a.right, b.right) - Math.max(a.left, b.left)
          // The box of a big digit is much taller than the digit, so only the middle of each line counts.
          const down = Math.min(a.bottom - a.height / 5, b.bottom - b.height / 5) - Math.max(a.top + a.height / 5, b.top + b.height / 5)
          if (across > 3 && down > 1) problems.add(`${one.label} lies on ${other.label}`)
        }
      }
    }
    for (const { node, parent, label } of texts) {
      // For each scroll position, which lines can be seen.
      const seen = (['center', 'start'] as const).map((block) => {
        parent.scrollIntoView({ block })
        return boxes(node).map(({ left, top, width, height }) => {
          const hit = document.elementFromPoint(left + width / 2, top + height / 2)
          return !!hit && (parent.contains(hit) || hit.contains(parent))
        })
      })
      if (!seen[0].every((inCenter, line) => inCenter || seen[1][line])) problems.add(`${label} is covered`)
    }
    window.scrollTo(0, 0)
    return [...problems]
  })

for (const [language, text] of Object.entries(LANGUAGES)) {
  test(`${language}, as long as allowed, at 320 pixels: no text sticks out, is cut off, covered or on top of other text`, async ({ browser, supabase }) => {
    test.setTimeout(90_000)
    const goal = cut(text, 60).trim()
    const dare = cut(text, 80).trim()
    const names = [0, 1, 2, 3].map((i) => `${i}${cut(text, 23).trim()}`)
    const friends = [aung, may, su, ko].map((person, i) => ({ person, name: names[i] }))
    const slug = await makePact(supabase, friends, goal, dare)
    const small = { width: 320, height: 568 }
    const [first, second, watcher, visitor] = [await newPhone(browser, small), await newPhone(browser, small), await newPhone(browser, small), await newPhone(browser, small)]
    await signIn(first, supabase, aung)
    await signIn(second, supabase, su)
    await signIn(visitor, supabase, stranger)
    const check = async (page: Page, screen: string, path = `/p/${slug}`, words = [goal]) => {
      await page.goto(path)
      for (const word of words) await expect.soft(page.getByText(word).first(), screen).toBeAttached()
      expect.soft(await hiddenText(page), screen).toEqual([])
      expect.soft(await page.evaluate(() => document.documentElement.scrollWidth), screen).toBe(320)
      expect(await page.evaluate(() => 'hacked' in window)).toBe(false)
    }
    const everything = [goal, dare, ...names]
    await check(watcher, 'invite', undefined, everything)
    await check(visitor, 'join', undefined, everything)
    await check(first, 'waiting', undefined, everything)
    // Day 5: the first two are in, the last two are out since day 3.
    for (let day = 1; day <= 5; day++) {
      await supabase.setToday(january(day))
      await supabase.as(may, 'check_in', { slug })
      if (day < 4) await supabase.as(aung, 'check_in', { slug })
    }
    await check(first, 'board', undefined, everything)
    await check(second, 'out', undefined, everything)
    await check(watcher, 'watching', undefined, everything)
    await check(visitor, 'too late', undefined, everything)
    await check(first, 'Home', '/')
    await supabase.setToday(january(8))
    await check(first, 'finished', undefined, everything)
    await expect(first.locator('header')).toContainText('won')
    await check(second, 'finished, owes', undefined, everything)
    await check(watcher, 'finished, watching', undefined, everything)
    for (const page of [first, second, watcher, visitor]) await page.context().close()
  })
}

test('a screen reader hears status, lives, check-ins and the day out of everyone, and no drawing', async ({ browser, supabase }) => {
  const friends = [aung, may, su, ko].map((person, i) => ({ person, name: ['Captain', 'Em', 'Sweet', 'Bear'][i] }))
  const slug = await makePact(supabase, friends)
  for (let day = 1; day <= 6; day++) {
    await supabase.setToday(january(day))
    await supabase.as(aung, 'check_in', { slug })
    if (day < 5) await supabase.as(may, 'check_in', { slug })
    if (day < 3) await supabase.as(ko, 'check_in', { slug })
  }
  const page = await newPhone(browser)
  await signIn(page, supabase, su)
  // Exactly what is read out, in order.
  const spoken = async (box: Locator) => {
    const snapshot = await box.ariaSnapshot()
    expect(snapshot).not.toMatch(/\b(img|graphics|figure|image)\b/)
    expect(snapshot).not.toMatch(/\bpacts?\b/i)
    return snapshot
  }
  const row = (name: string) => rows(page).filter({ hasText: name })
  const silent = async () => {
    const heard = await page.locator('svg').evaluateAll((all) => all.filter((svg) => !svg.closest('[aria-hidden="true"]')).length)
    expect(heard).toBe(0)
    expect(await page.locator('svg').count()).toBeGreaterThan(3)
    await spoken(page.locator('body'))
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
  }

  await page.goto(`/p/${slug}`)
  await silent()
  for (const [name, ...words] of [
    ['Captain', 'Done today', '3 lives left', '6 check-ins'],
    ['Em', 'Not yet today', '2 lives left', '4 check-ins'],
    ['Bear', 'Out on day 5', 'No lives left', '2 check-ins'],
  ]) {
    const heard = await spoken(row(name))
    for (const word of [name, ...words]) expect.soft(heard, name).toContain(word)
  }
  const you = await spoken(panel(page))
  for (const word of ['Sweet', 'You', 'Game over', 'Out on day 3', 'No lives left', '0 check-ins', 'You owe the dare']) expect.soft(you).toContain(word)
  expect.soft(you).not.toMatch(/Safe until tomorrow|Done today|Not yet today|Miss today/)

  // The line that is only there to keep the panel equally high is silent.
  await page.context().clearCookies()
  await signIn(page, supabase, may)
  await page.goto(`/p/${slug}`)
  const before = await spoken(panel(page))
  expect.soft(before).toContain('Not yet today')
  expect.soft(before).toContain('Miss today and you lose one')
  expect.soft(before).not.toMatch(/Safe until tomorrow|Done today/)
  await checkInButton(page).click()
  await expect(button(page, 'Done today')).toBeVisible()
  await page.waitForTimeout(1200)
  const after = await spoken(panel(page))
  expect.soft(after).toContain('Safe until tomorrow')
  expect.soft(after).not.toMatch(/Not yet today|Miss today/)

  await page.goto('/')
  await silent()
  expect(await spoken(pactLink(page))).toMatch(/No sugar.*Done today.*2 lives left/s)
  await supabase.setToday(january(9)) // Em's third miss was day 8
  await page.goto(`/p/${slug}`)
  await silent()
  expect(await spoken(row('Captain'))).toMatch(/Captain.*Outlasted everyone.*1 life left.*6 check-ins/s) // days 7 and 8 were misses
  await page.context().close()
})

test.describe('with a keyboard: everything can be reached, with a focus ring that nothing covers', () => {
  const friends = [aung, may, su].map((person, i) => ({ person, name: ['Captain', 'Em', 'Sweet'][i] }))

  /** Presses Tab until every button, link and box had its turn. */
  async function walk(page: Page, screen: string) {
    const all = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('a[href], button, input, textarea')]
        .filter((element) => element.checkVisibility({ visibilityProperty: true }))
        .map((element, i) => (element.dataset.stop = `${i} ${element.textContent || element.getAttribute('name')}`)),
    )
    expect(all.length, screen).toBeGreaterThan(0)
    const reached = new Set<string>()
    const problems = new Set<string>()
    for (let i = 0; i < all.length + 6; i++) { // a date box has several stops
      await page.keyboard.press('Tab')
      await page.waitForTimeout(50) // scrolling into view
      const stop = await page.evaluate(() => {
        const element = document.activeElement as HTMLElement
        if (!element?.dataset.stop) return null
        const { left, right, top, bottom, width, height } = element.getBoundingClientRect()
        const { outlineStyle, outlineWidth, outlineOffset } = getComputedStyle(element)
        const hasRing = outlineStyle !== 'none' && parseFloat(outlineWidth) >= 3
        // The calendar inside a date box is a stop of its own, with a ring from the browser.
        const isCalendar = element.matches('input[type="date"]:not(:focus-visible)')
        // How far the ring reaches outside the element. On "Your challenges" it is inside, so that is 0.
        const reach = hasRing ? parseFloat(outlineOffset) + parseFloat(outlineWidth) : 0

        const problems: string[] = []
        if (!hasRing && !isCalendar) problems.push('no focus ring')
        const isOnTop = [top + height / 2, top + 4, bottom - 4].every((y) => {
          const hit = document.elementFromPoint(left + width / 2, y)
          return !!hit && (element.contains(hit) || hit.contains(element))
        })
        if (!isOnTop) problems.push('covered or off the screen')
        const past = { top: -(top - reach), left: -(left - reach), right: right + reach - innerWidth, bottom: bottom + reach - innerHeight }
        for (const [side, pixels] of Object.entries(past)) {
          if (pixels > 0.5) problems.push(`the ring goes ${pixels.toFixed(1)}px past the ${side} of the window`)
        }
        const bar = [...document.querySelectorAll('main > *')].at(-1) // your panel, or only the buttons
        if (bar && !bar.contains(element) && ['sticky', 'fixed'].includes(getComputedStyle(bar).position)) {
          const behind = bottom + reach - bar.getBoundingClientRect().top
          if (behind > 0.5) problems.push(`the ring goes ${behind.toFixed(1)}px behind the panel`)
        }
        return { name: element.dataset.stop, problems }
      })
      if (!stop) continue
      reached.add(stop.name)
      for (const problem of stop.problems) problems.add(`${stop.name}: ${problem}`)
    }
    expect.soft([...problems], screen).toEqual([])
    expect.soft([...reached].sort(), screen).toEqual([...all].sort())
  }

  // Links near the end of the page, just above the panel. A short window is where the panel covers them.
  for (const { width, height } of [{ width: 320, height: 568 }, { width: 375, height: 550 }, { width: 390, height: 664 }]) {
    test(`links near the panel, at ${width}x${height}`, async ({ page, supabase }) => {
      await page.setViewportSize({ width, height })
      await page.goto('/')
      await expect(button(page, 'Sign in with Google')).toBeVisible()
      await walk(page, 'Home, signed out')
      const alone = await makePact(supabase, friends.slice(0, 1))
      const together = await makePact(supabase, friends)
      await page.goto(`/p/${together}`)
      await walk(page, 'invite')
      await signIn(page, supabase, aung)
      await page.goto(`/p/${alone}`)
      await expect(page.getByText('Only you so far')).toBeVisible()
      await walk(page, 'waiting alone')
      await page.goto(`/p/${together}`)
      await walk(page, 'waiting')
    })
  }

  test.describe('at 320x568', () => {
    test.use({ viewport: { width: 320, height: 568 } })

    test('the other screens before the start', async ({ page, supabase }) => {
      const slug = await makePact(supabase, friends)
      await page.goto('/privacy')
      await walk(page, 'Privacy')
      await page.goto('/p/nothinghere')
      await walk(page, 'No challenge here')
      await signIn(page, supabase, stranger)
      await walk(page, 'Home, empty')
      await page.goto(`/p/${slug}`)
      await walk(page, 'join')
      await page.goto('/new')
      await walk(page, 'Create')
      await page.context().clearCookies()
      await signIn(page, supabase, may)
      await walk(page, 'Home, signed in')
    })

    test('after the start, with a check-in by Enter', async ({ page, supabase }) => {
      const slug = await makePact(supabase, friends)
      await supabase.setToday(january(1))
      await page.goto(`/p/${slug}`)
      await walk(page, 'watching')
      await signIn(page, supabase, may)
      await page.goto(`/p/${slug}`)
      await walk(page, 'board')
      await checkInButton(page).focus()
      await page.keyboard.press('Enter')
      await expect(button(page, 'Done today')).toBeFocused()
      await page.waitForTimeout(1200)
      await walk(page, 'board, done')

      for (const day of [1, 2, 3, 4]) {
        await supabase.setToday(january(day))
        await supabase.as(aung, 'check_in', { slug })
        await supabase.as(su, 'check_in', { slug })
      }
      await supabase.setToday(january(5))
      await page.goto(`/p/${slug}`)
      await expect(panel(page)).toContainText('Game over')
      await walk(page, 'out')
      await supabase.setToday(january(8))
      await page.goto(`/p/${slug}`)
      await expect(page.getByText('Captain and Sweet won')).toBeVisible()
      await walk(page, 'finished')
    })
  })
})
