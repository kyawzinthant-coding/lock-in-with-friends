import type { MetadataRoute } from 'next'

// What a phone uses when someone adds the app to their home screen.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Lock in with friends',
    short_name: 'Lock in',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffd23f',
    theme_color: '#ffd23f',
    icons: [
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
      // "maskable" lets Android crop it to a circle.
      { src: '/apple-icon.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
