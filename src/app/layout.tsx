import type { Metadata, Viewport } from 'next'
import { Bagel_Fat_One, Figtree, Noto_Sans_Myanmar, Noto_Sans_Thai } from 'next/font/google'
import { VisitorCount } from '../components/visitor-count'
import './globals.css'

const bagel = Bagel_Fat_One({ weight: '400', subsets: ['latin'], variable: '--font-bagel' })
const figtree = Figtree({ subsets: ['latin'], variable: '--font-figtree' })

// Without preload, the browser downloads these only when a page has Thai or Burmese text. One file has all weights.
const thai = Noto_Sans_Thai({ preload: false, variable: '--font-thai' })
const myanmar = Noto_Sans_Myanmar({ preload: false, variable: '--font-myanmar' })

const fonts = [bagel, figtree, thai, myanmar].map((font) => font.variable).join(' ')

// Vercel sets this to our real domain. Link previews need complete addresses.
const domain = process.env.VERCEL_PROJECT_PRODUCTION_URL

export const metadata: Metadata = {
  metadataBase: new URL(domain ? `https://${domain}` : 'http://localhost:3000'),
  title: 'Lock in with friends',
}

export const viewport: Viewport = {
  viewportFit: 'cover', // lets the page color run behind the phone's status bar
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fonts}>
      <body className="leading-[1.35] font-semibold text-ink">
        {children}
        {domain && <VisitorCount />}
      </body>
    </html>
  )
}
