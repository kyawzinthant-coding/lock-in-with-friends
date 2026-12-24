import { expect, test } from 'vitest'
import { textError } from './text-error'

test.each([
  ['', 'Add a goal'],
  ['  ', 'Add a goal'],
  ['x'.repeat(61), 'Use 60 characters or fewer'],
  ['🍭'.repeat(60), 'Some characters can’t be used. Type it again.'], // 60, counted like the database does
  ['No\u202Esugar', 'Some characters can’t be used. Type it again.'],
])('%j: %s', (text, message) => expect(textError(text, 'goal', 60)).toBe(message))
