import { expect, test } from 'vitest'
import type { MemberRow, PactView } from './pact-view'
import { dayCount, memberStatus, pactStatus } from './status'

const row = (status: MemberRow['status'], outOnDay: number | null = null) => ({ status, outOnDay }) as MemberRow
const pact = (view: Partial<PactView>) => view as PactView

test('a member on the board', () => {
  expect(memberStatus(row('done'))).toEqual({ text: 'Done today', look: 'done' })
  expect(memberStatus(row('not-yet'))).toEqual({ text: 'Not yet today', look: 'not-yet' })
  expect(memberStatus(row('out', 6))).toEqual({ text: 'Out on day 6', look: 'quiet' })
  expect(memberStatus(row('made-it'))).toMatchObject({ text: 'Made it' })
  expect(memberStatus(row('outlasted'))).toMatchObject({ text: 'Outlasted everyone' })
  expect(memberStatus(row('won-out', 22))).toMatchObject({ text: 'Won. Out\u00A0on\u00A0day\u00A022' })
})

test('a pact on Home', () => {
  expect(pactStatus(pact({ stage: 'waiting', startDay: 'Jan 20' }))).toEqual({ text: 'Starts Jan 20', look: 'quiet' })
  expect(pactStatus(pact({ stage: 'did-not-start' }))).toEqual({ text: 'Didn’t start', look: 'quiet' })
  expect(pactStatus(pact({ stage: 'active', you: row('not-yet') }))).toEqual({ text: 'Not yet today', look: 'not-yet' })
  expect(pactStatus(pact({ stage: 'active', you: row('done') }))).toEqual({ text: 'Done today', look: 'done' })
  expect(pactStatus(pact({ stage: 'active', you: row('out', 6) }))).toEqual({ text: 'You’re out', look: 'out' })
  for (const you of [row('made-it'), row('outlasted'), row('won-out', 22)]) {
    expect(pactStatus(pact({ stage: 'finished', you }))).toEqual({ text: 'Finished. You won', look: 'won' })
  }
  expect(pactStatus(pact({ stage: 'finished', you: row('out', 6) }))).toEqual({ text: 'Finished', look: 'quiet' })
})

test('the number beside a pact on Home', () => {
  expect(dayCount(pact({ day: 12, daysToStart: null }))).toEqual({ number: 12, label: 'of 30 days' })
  expect(dayCount(pact({ day: null, daysToStart: 8 }))).toEqual({ number: 8, label: 'days to go' })
  expect(dayCount(pact({ day: null, daysToStart: 1 }))).toEqual({ number: 1, label: 'day to go' })
  expect(dayCount(pact({ day: null, daysToStart: null }))).toBeNull()
})
