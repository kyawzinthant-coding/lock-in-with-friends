import { expect, test } from 'vitest'
import { goalSize, needsTallLines } from './goal-size'

test.each(['No sugar', 'Read', 'Sleep early', 'abcdef ghijkl', ' No  sugar ', 'Café', 'Cafe\u0301 creme\u0301'])(
  'huge: %s',
  (goal) => expect(goalSize(goal)).toBe('huge'),
)

test.each([
  'No smoking', // 7 letters
  'Up by six', // 3 words
  'Run 5k', // not only letters
  'No-sugar',
  'No 🍭',
  'ไม่กิน',
  'သကြား',
  'No ชา',
  'Без сна',
])('big: %s', (goal) => expect(goalSize(goal)).toBe('big'))

test('Thai and Burmese need tall lines, also inside other text', () => {
  expect(needsTallLines('ไม่กินน้ำตาล')).toBe(true)
  expect(needsTallLines('သကြားမစားရ')).toBe(true)
  expect(needsTallLines('No ชา')).toBe(true)
  expect(needsTallLines('No sugar, café 🍭')).toBe(false)
})
