import type { APIRequestContext, Page } from '@playwright/test'
import { people } from './fake-supabase'
import { expect, test } from './test'

const SITE = 'https://pact.example.com' // from playwright.config.ts

// What chat apps call themselves. Next.js does not know the first one, and the second looks like a browser.
const CHAT_APPS = ['SomeChatApp/1.0', 'Mozilla/5.0 (Macintosh) Safari/601.2.4 facebookexternalhit/1.1 Facebot']

// Reads the page like a chat app: only the first HTML, no JavaScript.
async function preview(request: APIRequestContext, path: string, chatApp = CHAT_APPS[0]) {
  const response = await request.get(path, { headers: { 'user-agent': chatApp } })
  const html = await response.text()
  const head = html.slice(0, html.indexOf('</head>'))
  const meta = Object.fromEntries(
    [...head.matchAll(/<meta (?:name|property)="([^"]+)" content="([^"]*)"/g)].map(([, name, content]) => [name, content]),
  )
  return { status: response.status(), title: head.match(/<title>(.*?)<\/title>/)?.[1], meta }
}

for (const chatApp of CHAT_APPS) {
  test(`a pact link has its goal, start line, dare and picture (${chatApp})`, async ({ request, supabase }) => {
    await supabase.setToday('2026-12-23')
    const input = { goal: 'No sugar', dare: 'sing karaoke!', start_date: '2027-01-01', nickname: 'Ko Aung' }
    const pact = `/p/${await supabase.as<string>(people.aung, 'create_pact', input)}`

    const { status, title, meta } = await preview(request, `${pact}?fbclid=1`, chatApp)
    expect(status).toBe(200)
    expect(title).toBe('No sugar')
    const description = 'Starts Jan 1. First one out: sing karaoke!'
    expect(meta).toMatchObject({
      description,
      robots: 'noindex',
      'og:title': 'No sugar',
      'og:description': description,
      'og:url': `${SITE}${pact}`,
      'og:image:width': '1200',
      'og:image:height': '630',
      'og:image:alt': 'Lock in with friends',
      'twitter:card': 'summary_large_image',
      'twitter:title': 'No sugar',
    })

    const image = new URL(meta['og:image'])
    expect(image.origin).toBe(SITE)
    const picture = await request.get(image.pathname + image.search)
    expect(picture.headers()['content-type']).toBe('image/png')
    expect((await picture.body()).length).toBeLessThan(300_000)
  })
}

/** Draws a picture in the browser and reads its size and pixels. */
async function look(page: Page, src: string) {
  await page.goto('/privacy') // any page of our site, because a browser does not let others read the pixels
  return page.evaluate(async (src) => {
    const image = new Image()
    image.src = src
    await image.decode()
    const { naturalWidth: width, naturalHeight: height } = image
    const canvas = new OffscreenCanvas(width, height)
    const context = canvas.getContext('2d')!
    context.drawImage(image, 0, 0)
    const { data } = context.getImageData(0, 0, width, height)
    const hex = (i: number) => '#' + [...data.slice(i, i + 3)].map((part) => part.toString(16).padStart(2, '0')).join('')
    const corner = hex(0)
    let transparent = 0
    let farthest = 0 // from the middle, of everything that is not the background
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] !== 255) transparent++
      const pixel = i / 4
      const isBackground = [0, 1, 2].every((part) => Math.abs(data[i + part] - data[part]) < 8)
      if (!isBackground) farthest = Math.max(farthest, Math.hypot((pixel % width) - width / 2, Math.floor(pixel / width) - height / 2))
    }
    return { width, height, corner, transparent, farthest, middle: hex((Math.floor(height * 0.62) * width + width / 2) * 4) }
  }, src)
}

test('the pictures have the new yellow, and are never see-through', async ({ page, request }) => {
  const { meta } = await preview(request, '/')
  const { pathname, search } = new URL(meta['og:image'])
  expect(await look(page, pathname + search)).toMatchObject({ width: 1200, height: 630, corner: '#ffd21f', transparent: 0 })
})

test('the icons are the heart, and Android can crop them to a circle', async ({ page, request }) => {
  const manifest = await (await request.get('/manifest.webmanifest')).json()
  expect(manifest.icons.map(({ src }: { src: string }) => src)).toEqual(['/icon.svg', '/apple-icon.png'])
  for (const { src, sizes } of manifest.icons) {
    const icon = await look(page, src)
    expect(icon, src).toMatchObject({ corner: manifest.background_color, middle: '#ff3b45', transparent: 0 })
    expect(icon.farthest, src).toBeLessThanOrEqual(icon.width * 0.4) // a circle 80% as wide
    if (sizes !== 'any') expect(`${icon.width}x${icon.height}`).toBe(sizes)
  }
})

test('Home has the picture too, and search engines may show it', async ({ request }) => {
  const { meta } = await preview(request, '/')
  expect(meta['og:image']).toContain(SITE)
  expect(meta['og:title']).toBe('Lock in with friends')
  expect(meta.robots).toBeUndefined()
})

test('no such pact: still a 404 page with a picture', async ({ request }) => {
  const { status, title, meta } = await preview(request, '/p/0000000000000000')
  expect(status).toBe(404)
  expect(title).toBe('Lock in with friends')
  expect(meta['og:image']).toContain(SITE)
  expect(meta.robots).toContain('noindex')
})

test('Supabase is down: the preview falls back to the app name', async ({ request, supabase }) => {
  supabase.failing = /get_pact/
  const { title, meta } = await preview(request, '/p/0000000000000000')
  expect(title).toBe('Lock in with friends')
  expect(meta['og:image']).toContain(SITE)
  expect(meta.robots).toContain('noindex')
})

test('chat apps are not told to stay away', async ({ request }) => {
  const response = await request.get('/robots.txt')
  if (response.ok()) expect(await response.text()).not.toMatch(/disallow: *\/\w*/i)
})
