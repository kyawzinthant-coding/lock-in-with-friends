import { expect, test } from 'vitest'
import { goalSize, needsTallLines } from './goal-size'

test.each([
  'No sugar',
  'Runner',
  'Read',
  'Warm up',
  ' No  sugar ',
  'Up by six', // 3 words, but still one line
  'Run 5k',
  'HAPPY',
  'Café',
  'Cafe\u0301',
])('huge: %s', (goal) => expect(goalSize(goal)).toBe('huge'))

test.each([
  'Sleep early', // too long for one line
  'No smoking',
  'MMMMMM', // as many letters as "Runner", but wide ones
  'Ngừng', // two marks on one letter would touch the line above
  'Kein Öl', // so would a mark on a capital
  'No-sugar', // only letters and digits
  'No 🍭',
  'ไม่กิน', // Thai and Burmese are never huge
  'သကြား',
  'No ชา',
  'Без сна',
  'x'.repeat(24),
  '🍭'.repeat(24), // 24 characters, although "length" says 48
])('normal: %s', (goal) => expect(goalSize(goal)).toBe('normal'))

test.each(['No bubble tea, no soda and no dessert after dinner till July', 'x'.repeat(25), 'i'.repeat(25), 'ไม่กินน้ำตาลทุกวันจนถึงสิ้นเดือน'])(
  'small: %s',
  (goal) => expect(goalSize(goal)).toBe('small'),
)

test('Thai and Burmese need tall lines, also inside other text', () => {
  expect(needsTallLines('ไม่กินน้ำตาล')).toBe(true)
  expect(needsTallLines('သကြားမစားရ')).toBe(true)
  expect(needsTallLines('No ชา')).toBe(true)
  expect(needsTallLines('No sugar, café 🍭')).toBe(false)
})
