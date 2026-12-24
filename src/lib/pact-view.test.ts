import { expect, test } from 'vitest'
import { getPactView, shareText, type PactData } from './pact-view'

const date = (day: number) => new Date(Date.UTC(2027, 0, day)).toISOString().slice(0, 10)

// One line per member, in joining order, starting on day 1: 'x' is a check-in, '.' is none.
const view = (lines: Record<string, string>, today: number, more: Partial<PactData> & { you?: string } = {}) => {
  const { you, ...data } = more
  const members = Object.keys(lines).map((nickname, i) => ({
    id: String(i + 1),
    nickname,
    isYou: nickname === you,
  }))
  return getPactView({
    slug: 'abc123',
    goal: 'No sugar',
    dare: 'sing karaoke at Siam',
    startDate: date(1),
    today: date(today),
    createdBy: '1',
    members,
    checkIns: Object.values(lines).flatMap((line, i) =>
      [...line].flatMap((mark, d) => (mark === 'x' ? [{ memberId: String(i + 1), day: date(d + 1) }] : [])),
    ),
    ...data,
  })
}

const x = (days: number) => 'x'.repeat(days)
const crowd = (count: number, line = '') =>
  Object.fromEntries(Array.from({ length: count }, (_, i) => [`P${i + 1}`, line]))

const board = { 'Ko Ko': 'xxx...', May: '.xxxxx.xxxx', Su: x(11), Aung: x(12) }

test('the board from the mockup', () => {
  const pact = view(board, 12, { you: 'May' })
  expect(pact).toMatchObject({
    slug: 'abc123',
    goal: 'No sugar',
    dare: 'sing karaoke at Siam',
    today: '2027-01-12',
    stage: 'active',
    day: 12,
    daysToStart: null,
    startDay: 'Jan 1',
    startLine: 'Started Jan 1',
    isFull: false,
    inviter: 'Ko Ko',
    result: null,
    dareBand: { label: 'First one out:', text: 'sing karaoke at Siam' },
  })
  const no = { isYou: false, owesDare: false }
  const may = { ...no, id: '2', place: 1, nickname: 'May', isYou: true, checkIns: 9, lives: 1, outOnDay: null, status: 'not-yet' }
  expect(pact.rows).toEqual([
    { ...no, id: '4', place: 3, nickname: 'Aung', checkIns: 12, lives: 3, outOnDay: null, status: 'done' },
    { ...no, id: '3', place: 2, nickname: 'Su', checkIns: 11, lives: 3, outOnDay: null, status: 'not-yet' },
    may,
    { ...no, id: '1', place: 0, nickname: 'Ko Ko', checkIns: 3, lives: 0, outOnDay: 6, status: 'out', owesDare: true },
  ])
  expect(pact.you).toEqual(may)
})

test('row order: most check-ins, then joining order, then the latest out first', () => {
  const pact = view({ Out4: 'x...', Few: 'xxx.xxx', Out6: 'xxx...', B: x(7), A: x(7), Too6: 'xxx...' }, 8)
  expect(pact.rows.map((row) => row.nickname)).toEqual(['B', 'A', 'Few', 'Out6', 'Too6', 'Out4'])
})

test('a place is where someone joined, and stays with them when the board is sorted', () => {
  const places = (lines: Record<string, string>, today: number) =>
    view(lines, today).rows.map(({ nickname, place }) => [nickname, place])

  // The first two who joined are out, so they are at the end.
  expect(places({ Out4: 'x...', Out6: 'xxx...', Few: 'xxx.xxx', Most: x(7) }, 8)).toEqual([
    ['Most', 3],
    ['Few', 2],
    ['Out6', 1],
    ['Out4', 0],
  ])
  expect(places({ A: '', B: '' }, 0)).toEqual([['A', 0], ['B', 1]])
  expect(view({ Loser: '', Winner: x(30) }, 31).rows.map((row) => row.place)).toEqual([1, 0])
})

test('everyone starts with 3 lives, and each miss costs one', () => {
  const pact = view({ None: x(4), One: '.xxx', Two: '..xx', Three: '...' }, 5)
  expect(pact.rows.map(({ nickname, lives }) => [nickname, lives])).toEqual([['None', 3], ['One', 2], ['Two', 1], ['Three', 0]])
  expect(view({ A: '' }, 0).rows[0].lives).toBe(3)
})

test('people who are not members have no row of their own', () => {
  expect(view(board, 12).you).toBeNull()
})

test.each([
  [-8, 9, 'Starts Jan 1, in 9 days'],
  [-1, 2, 'Starts Jan 1, in 2 days'],
  [0, 1, 'Starts tomorrow'],
])('waiting, seen on day %i', (today, daysToStart, startLine) => {
  const pact = view({ Aung: '', Su: '' }, today, { you: 'Su' })
  expect(pact).toMatchObject({ stage: 'waiting', day: null, daysToStart, startLine, result: null })
  expect(pact.dareBand.label).toBe('First one out:')
  expect(pact.rows.map((row) => [row.nickname, row.status])).toEqual([['Aung', 'joined'], ['Su', 'joined']])
})

test('days to the start are whole days, also across months and leap days', () => {
  const start = (startDate: string, today: string) => view({ A: '' }, 1, { startDate, today })
  expect(start('2027-01-20', '2026-12-29').startLine).toBe('Starts Jan 20, in 22 days')
  expect(start('2028-03-01', '2028-02-28').startLine).toBe('Starts Mar 1, in 2 days')
  expect(start('2027-12-31', '2027-12-01').startDay).toBe('Dec 31')
})

test('the first day of a pact', () => {
  expect(view({ A: '', B: '' }, 1)).toMatchObject({ stage: 'active', day: 1, startLine: 'Started Jan 1' })
})

test.each([
  ['one member', { Aung: '' }],
  ['nobody', {}],
])('a pact that did not start: %s', (_name, lines) => {
  const pact = view(lines, 5)
  expect(pact).toMatchObject({
    stage: 'did-not-start',
    day: null,
    daysToStart: null,
    startDay: 'Jan 1',
    startLine: 'Didn’t start',
    result: null,
  })
  expect(pact.rows.map((row) => row.status)).toEqual(Object.keys(lines).map(() => 'joined'))
})

test('an empty member list before the start', () => {
  expect(view({}, 0, { createdBy: null })).toMatchObject({
    stage: 'waiting',
    you: null,
    rows: [],
    isFull: false,
    inviter: null,
  })
})

test('a pact is full at 20 people', () => {
  expect(view(crowd(19), 0).isFull).toBe(false)
  expect(view(crowd(20), 0).isFull).toBe(true)
})

test('the inviter is the creator, not the first person on the list', () => {
  expect(view({ Aung: '', Su: '' }, 0, { createdBy: '2' }).inviter).toBe('Su')
  expect(view({ Aung: '', Su: '' }, 0, { createdBy: null }).inviter).toBeNull()
})

test('after day 30, everyone still in made it', () => {
  const pact = view({ Aung: x(30), Su: `.${x(29)}`, May: `..${x(28)}`, 'Ko Ko': 'xxx...' }, 31)
  expect(pact).toMatchObject({
    stage: 'finished',
    day: null,
    startLine: 'Started Jan 1',
    result: { headline: 'Aung, Su and May won', subline: null },
    dareBand: { label: 'Ko Ko owes the dare:', text: 'sing karaoke at Siam' },
  })
  expect(pact.rows.map((row) => [row.status, row.owesDare])).toEqual([
    ['made-it', false],
    ['made-it', false],
    ['made-it', false],
    ['out', true],
  ])
})

test('only one person left after day 30 still made it', () => {
  const pact = view({ Aung: x(30), Su: x(27) }, 31)
  expect(pact.result).toEqual({ headline: 'Aung won', subline: null })
  expect(pact.rows.map((row) => row.status)).toEqual(['made-it', 'out'])
})

test('early, one person left', () => {
  const pact = view({ Aung: x(22), Su: x(19), 'Ko Ko': 'xxx...' }, 23)
  expect(pact.result).toEqual({ headline: 'Aung won', subline: 'It ended on day 22.' })
  expect(pact.rows.map((row) => row.status)).toEqual(['outlasted', 'out', 'out'])
  expect(pact.dareBand.label).toBe('Ko Ko owes the dare:')
})

test('early, nobody left: the last ones out win', () => {
  const pact = view({ 'Ko Ko': 'xxx...', May: x(11), Aung: x(19), Su: x(19) }, 23)
  expect(pact.result).toEqual({ headline: 'Aung and Su won', subline: 'It ended on day 22.' })
  expect(pact.rows.map((row) => [row.nickname, row.status, row.outOnDay, row.owesDare])).toEqual([
    ['Aung', 'won-out', 22, false],
    ['Su', 'won-out', 22, false],
    ['May', 'out', 14, false],
    ['Ko Ko', 'out', 6, true],
  ])
})

test('nobody left on day 30 itself is not an early end', () => {
  const pact = view({ Aung: x(27), Su: x(27), 'Ko Ko': 'xxx...' }, 31)
  expect(pact.result).toEqual({ headline: 'Aung and Su won', subline: null })
  expect(pact.rows.map((row) => row.status)).toEqual(['won-out', 'won-out', 'out'])
})

test('everyone out on the same day: nobody wins and everyone owes the dare', () => {
  const pact = view({ Aung: x(6), Su: x(6), May: x(6), 'Ko Ko': x(6) }, 10)
  expect(pact.result).toEqual({ headline: 'Nobody won', subline: 'Everyone went out on day 9.' })
  expect(pact.dareBand).toEqual({ label: 'Everyone owes the dare:', text: 'sing karaoke at Siam' })
  expect(pact.rows.map((row) => [row.status, row.owesDare])).toEqual(Array(4).fill(['out', false]))
})

test('nobody went out: everyone won and there is no dare', () => {
  const pact = view({ Aung: x(30), Su: x(30) }, 31)
  expect(pact.result).toEqual({ headline: 'Everyone won', subline: null })
  expect(pact.dareBand).toEqual({ label: 'Nobody went out:', text: 'no dare this time' })
})

test.each([
  ['3 winners', { ...crowd(3, x(30)) }, 'P1, P2 and P3 won'],
  ['4 winners', { ...crowd(4, x(30)) }, '4 people won'],
  ['14 winners', { ...crowd(14, x(30)) }, '14 people won'],
  ['24 characters in total', { ['a'.repeat(12)]: x(30), ['b'.repeat(12)]: x(30) }, `${'a'.repeat(12)} and ${'b'.repeat(12)} won`],
  ['25 characters in total', { ['a'.repeat(12)]: x(30), ['b'.repeat(13)]: x(30) }, '2 people won'],
  // The database allows 24 emoji in a name. In JavaScript their length is 48.
  ['one winner, longest name', { ['🍭'.repeat(24)]: x(30) }, `${'🍭'.repeat(24)} won`],
  ['emoji count once', { ['🍭'.repeat(12)]: x(30), Su: x(30) }, `${'🍭'.repeat(12)} and Su won`],
])('names or a count in the headline: %s', (_name, winners, headline) => {
  expect(view({ ...winners, Loser: '' }, 31).result?.headline).toBe(headline)
})

test.each([
  ['one', { Su: '' }, 'Su owes the dare:'],
  ['two', { Su: '', 'Ko Ko': '' }, 'Su and Ko Ko owe the dare:'],
  ['three', { Su: '', 'Ko Ko': '', May: '' }, '3 people owe the dare:'],
  ['five', crowd(5), '5 people owe the dare:'],
])('who owes the dare: %s', (_name, losers, label) => {
  const pact = view({ Aung: x(30), Min: x(30), ...losers }, 31)
  expect(pact.dareBand).toEqual({ label, text: 'sing karaoke at Siam' })
  expect(pact.rows.filter((row) => row.owesDare).map((row) => row.nickname)).toEqual(Object.keys(losers))
})

test('the share texts', () => {
  expect(shareText('invite', view({ Aung: '' }, -8))).toBe('No sugar, 30 days from Jan 1. You in?')
  expect(shareText('nudge', view(board, 12))).toBe('No sugar, day 12. Checked in yet?')
  expect(shareText('out', view(board, 12, { you: 'Ko Ko' }))).toBe("I'm out of No sugar. Day 6.")
  expect(shareText('result', view({ Aung: x(30), Su: x(30) }, 31))).toBe('No sugar is over. See who won.')
  expect(shareText('result', view({ Aung: x(6), Su: x(6) }, 10))).toBe('No sugar is over. Nobody won.')
  // A winner may call themselves Nobody.
  expect(shareText('result', view({ Nobody: x(30), Su: '' }, 31))).toBe('No sugar is over. See who won.')
})

test('Arabic and Hebrew names cannot turn the sentence around them', () => {
  // These two characters are invisible. They keep the direction of a name to itself.
  const alone = (name: string) => `\u2068${name}\u2069`
  const pact = view({ 'محمد': x(30), 'דנה': x(30), 'علي': '', 'Ko Ko': '' }, 31)
  expect(pact.result?.headline).toBe(`${alone('محمد')} and ${alone('דנה')} won`)
  expect(pact.dareBand.label).toBe(`${alone('علي')} and Ko Ko owe the dare:`)
  expect(pact.rows[0].nickname).toBe('محمد')
})

test('savedYesterday: did you check in yesterday?', () => {
  const saved = (line: string, today: number, you?: string) => view({ May: line, Su: x(9) }, today, { you }).savedYesterday
  expect(saved('xxx', 4, 'May')).toBe(true)
  expect(saved('xx.', 4, 'May')).toBe(false)
  expect(saved('xx.x', 4, 'May')).toBe(false) // today does not count
  expect(saved('xxx', 5, 'May')).toBe(false) // two days ago
  expect(saved('', 1, 'May')).toBe(false)
  expect(saved('xxx', 4)).toBe(false) // not a member, though May was there
})
