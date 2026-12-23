import { expect, test } from 'vitest'
import { safePath } from './safe-path'

test.each([
  '/',
  '/p/abc?x=1',
  '/p/0a1b2c3d4e5f6071',
  '/new?goal=No%20sugar&dare=24%2F7%20karaoke',
  '/new?goal=a//b.com',
])('kept: %s', (path) => expect(safePath(path)).toBe(path))

test('other letters in the query are encoded, so they are safe in a redirect', () => {
  expect(safePath('/new?goal=No sugar ชา')).toBe('/new?goal=No%20sugar%20%E0%B8%8A%E0%B8%B2')
})

test.each([
  null,
  '',
  'https://evil.com',
  '//evil.com',
  '///evil.com',
  '/\\evil.com',
  '\\\\evil.com',
  '\\/evil.com',
  '/\t/evil.com',
  '/\n/evil.com',
  '\t//evil.com',
  ' //evil.com',
  '/\r\n\\evil.com',
  '/%2Fevil.com',
  '/%2f%2fevil.com',
  '/%5Cevil.com',
  '/%09/evil.com',
  '/.//evil.com',
  '/p/..//evil.com',
  '/p/%2e%2e//evil.com',
  '/@evil.com',
  'javascript:alert(1)',
  'evil.com',
  '?next=//evil.com',
])('becomes "/": %j', (next) => expect(safePath(next)).toBe('/'))

test('no mix of these pieces leads to another site, even if it is decoded once more', () => {
  const site = 'https://ours.test'
  const pieces = ['/', '\\', '\t', '\n', '\r', ' ', '.', '%2f', '%5C', '%09', '@', ':', '?', '#', 'p', 'https:', 'evil.com']
  let mixes = ['']
  for (let length = 1; length <= 4; length++) {
    mixes = mixes.flatMap((mix) => pieces.map((piece) => mix + piece))
    for (const mix of mixes) {
      const path = safePath(mix)
      const urls = [new URL(path, site), new URL(decodeURIComponent(path), site)]
      // Reading only the path of the result and using it again must be safe too.
      urls.push(new URL(urls[1].pathname, site))
      if (urls.some((url) => url.origin !== site)) expect.fail(`${JSON.stringify(mix)} became ${path}`)
    }
  }
})
