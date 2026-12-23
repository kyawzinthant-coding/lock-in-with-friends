import { expect, test } from 'vitest'
import { goalSize, needsTallLines } from './goal-size'

test.each(['No sugar', 'Read', 'Sleep early', 'Swim', 'Warm up', 'No www', 'Til fifty', ' No  sugar ', 'Café', 'Cafe\u0301'])(
  'huge: %s',
  (goal) => expect(goalSize(goal)).toBe('huge'),
)

test.each([
  'No smoking',
  'Mommy', // "m" is wide
  'Runner',
  'HAPPY', // capitals are wider
  'Ngừng', // two marks on one letter would touch the line above
  'Kein Öl', // so would a mark on a capital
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
