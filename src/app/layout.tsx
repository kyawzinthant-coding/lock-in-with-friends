import type { Metadata, Viewport } from 'next'
import {
  Bricolage_Grotesque,
  Instrument_Sans,
  Noto_Sans_Myanmar,
  Noto_Sans_Thai,
} from 'next/font/google'
import './globals.css'

const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  axes: ['opsz', 'wdth'],
  variable: '--font-bricolage',
})
const instrument = Instrument_Sans({ subsets: ['latin'], variable: '--font-instrument' })

// Without preload, the browser downloads these only when a page has Thai or Burmese text.
const thai = Noto_Sans_Thai({ preload: false, variable: '--font-thai' })
const myanmar = Noto_Sans_Myanmar({ preload: false, variable: '--font-myanmar' })

const fonts = [bricolage, instrument, thai, myanmar].map((font) => font.variable).join(' ')

// Vercel sets this to our real domain. Link previews need complete addresses.
const domain = process.env.VERCEL_PROJECT_PRODUCTION_URL

export const metadata: Metadata = {
  metadataBase: new URL(domain ? `https://${domain}` : 'http://localhost:3000'),
  title: 'Lock in with friends',
}

export const viewport: Viewport = {
  themeColor: '#ffd23f',
  viewportFit: 'cover', // lets the yellow header run behind the phone's status bar
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fonts}>
      <body className="bg-white leading-[1.4] text-ink min-[520px]:bg-gray">{children}</body>
    </html>
  )
}
