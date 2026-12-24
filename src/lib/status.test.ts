import { expect, test } from 'vitest'
import type { MemberRow, PactView } from './pact-view'
import { dayCount, livesText, memberStatus, moodOf, pactStatus, pageColor, panelText } from './status'

const row = (status: MemberRow['status'], outOnDay: number | null = null) => ({ status, outOnDay }) as MemberRow
const pact = (view: Partial<PactView>) => view as PactView

test('a member on the board', () => {
  expect(memberStatus(row('done'))).toEqual({ text: 'Done today', icon: 'done' })
  expect(memberStatus(row('not-yet'))).toEqual({ text: 'Not yet today', icon: 'not-yet' })
  expect(memberStatus(row('out', 6))).toEqual({ text: 'Out on day 6' })
  expect(memberStatus(row('made-it'))).toMatchObject({ text: 'Made it' })
  expect(memberStatus(row('outlasted'))).toMatchObject({ text: 'Outlasted everyone' })
  expect(memberStatus(row('won-out', 22))).toMatchObject({ text: 'Won. Out\u00A0on\u00A0day\u00A022' })
})

test('a pact on Home', () => {
  expect(pactStatus(pact({ stage: 'waiting', startDay: 'Jan 20' }))).toEqual({ text: 'Starts Jan 20' })
  expect(pactStatus(pact({ stage: 'did-not-start' }))).toEqual({ text: 'Didn’t start' })
  expect(pactStatus(pact({ stage: 'active', you: row('not-yet') }))).toEqual({ text: 'Not yet today', icon: 'not-yet' })
  expect(pactStatus(pact({ stage: 'active', you: row('done') }))).toEqual({ text: 'Done today', icon: 'done' })
  expect(pactStatus(pact({ stage: 'active', you: row('out', 6) }))).toEqual({ text: 'You’re out' })
  for (const you of [row('made-it'), row('outlasted'), row('won-out', 22)]) {
    expect(pactStatus(pact({ stage: 'finished', you }))).toEqual({ text: 'Finished. You won' })
  }
  expect(pactStatus(pact({ stage: 'finished', you: row('out', 6) }))).toEqual({ text: 'Finished' })
})

test('lives are always written in words', () => {
  expect([3, 2, 1, 0].map(livesText)).toEqual(['3 lives left', '2 lives left', '1 life left', 'No lives left'])
})

test('the face of a character', () => {
  const mood = (status: MemberRow['status'], lives = 3) => moodOf({ status, lives })
  expect(mood('joined')).toBe('joined')
  expect(mood('done')).toBe('done')
  expect(mood('done', 1)).toBe('done')
  expect(mood('not-yet', 3)).toBe('waiting')
  expect(mood('not-yet', 2)).toBe('waiting')
  expect(mood('not-yet', 1)).toBe('last')
  expect(mood('out', 0)).toBe('out')
  expect(mood('made-it', 1)).toBe('winner')
  expect(mood('outlasted')).toBe('winner')
  expect(mood('won-out', 0)).toBe('winner')
})

test('the page color says where you stand', () => {
  const color = (view: Partial<PactView>) => pageColor(pact({ you: null, rows: [], ...view }))
  expect(color({ stage: 'waiting', you: row('joined') })).toBe('sky')
  expect(color({ stage: 'did-not-start' })).toBe('fog')
  expect(color({ stage: 'active', you: row('not-yet') })).toBe('sky')
  expect(color({ stage: 'active', you: row('done') })).toBe('sun')
  expect(color({ stage: 'active', you: row('out', 6) })).toBe('fog')
  expect(color({ stage: 'active', rows: [row('done')] })).toBe('sky') // only watching
  expect(color({ stage: 'finished', rows: [row('made-it'), row('out', 6)] })).toBe('sun')
  expect(color({ stage: 'finished', you: row('out', 6), rows: [row('made-it'), row('out', 6)] })).toBe('sun')
  expect(color({ stage: 'finished', rows: [row('out', 9), row('out', 9)] })).toBe('fog') // nobody won
})

test('the words in your panel', () => {
  const words = (status: MemberRow['status'], lives: number, day: number | null = 12, outOnDay: number | null = null) =>
    panelText({ ...row(status, outOnDay), lives }, pact({ day, startDay: 'Jan 1' }))

  expect(words('not-yet', 3)).toEqual({ status: 'Not yet today', line: 'Miss today and you lose one', otherLine: 'Safe until tomorrow' })
  expect(words('not-yet', 2).line).toBe('Miss today and you lose one')
  expect(words('not-yet', 1).line).toBe('One more miss and you’re out')
  // "otherLine" is the line from the other side of a check-in. It is invisible, and keeps the height equal.
  expect(words('done', 3)).toEqual({ status: 'Done today', line: 'Safe until tomorrow', otherLine: 'Miss today and you lose one' })
  expect(words('done', 1).otherLine).toBe('One more miss and you’re out')
  expect(words('out', 0, 15, 14)).toEqual({ status: 'Game over', line: 'Out on day 14' })
  expect(words('joined', 3, null)).toEqual({ status: 'You’re in', line: 'First check-in: Jan 1' })
})

test('on the last day, a check-in is not "safe until tomorrow"', () => {
  const last = (status: MemberRow['status'], day: number) => panelText({ ...row(status), lives: 3 }, pact({ day }))
  expect(last('done', 30).line).toBe('That was the last day')
  expect(last('not-yet', 30).otherLine).toBe('That was the last day')
  expect(last('done', 29).line).toBe('Safe until tomorrow')
})

test('the number beside a pact on Home', () => {
  expect(dayCount(pact({ day: 12, daysToStart: null }))).toEqual({ number: 12, label: 'of 30 days' })
  expect(dayCount(pact({ day: null, daysToStart: 8 }))).toEqual({ number: 8, label: 'days to go' })
  expect(dayCount(pact({ day: null, daysToStart: 1 }))).toEqual({ number: 1, label: 'day to go' })
  expect(dayCount(pact({ day: null, daysToStart: null }))).toBeNull()
})
