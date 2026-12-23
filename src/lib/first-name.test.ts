import { expect, test } from 'vitest'
import { firstName } from './first-name'

test.each([
  [{ full_name: 'Aung Kyaw', name: 'Someone Else' }, 'Aung'],
  [{ name: 'May' }, 'May'],
  [{ full_name: '', name: 'May Thu' }, 'May'],
  [{ full_name: '  Su \u00A0 Su ' }, 'Su'],
  [{ full_name: 'အောင်ကျော်' }, 'အောင်ကျော်'],
])('%j gives %j', (google, name) => expect(firstName(google)).toBe(name))

test('is cut to 24 characters, counted like the database does, so an emoji is never cut in half', () => {
  expect(firstName({ name: 'a'.repeat(30) })).toBe('a'.repeat(24))
  expect(firstName({ name: '😀'.repeat(30) })).toBe('😀'.repeat(24))
})

// People can change this data in their own account, so it can hold anything.
test.each([undefined, {}, { name: '   ' }, { full_name: 42 }, { full_name: { a: 1 }, name: null }])(
  '%j gives an empty name',
  (google) => expect(firstName(google)).toBe(''),
)
