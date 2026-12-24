import type { PageColor } from '../lib/status'

// The same values as in globals.css. A browser reads "theme-color" from the HTML, where CSS variables do not work.
const themeColors = { sky: '#aee0ff', sun: '#ffd21f', fog: '#d9dde0' }

/** A place on the screen, in pixels: where you landed after a check-in. */
export type Spot = { x: number; y: number }

type Props = {
  color: PageColor
  flood?: Spot | null // only for the check-in moment: sun spreads over "color" from here
  children: React.ReactNode
}

/**
 * The page shell: one column, 480px at most, in the page color. The color fills the whole page, the panel at
 * the bottom and the browser's own bars. How it reaches them is in globals.css, at "--page".
 */
export function Screen({ color, flood, children }: Props) {
  return (
    <>
      {/* React moves this into the <head>, and changes it there together with the page. */}
      <meta name="theme-color" content={themeColors[flood ? 'sun' : color]} />
      {flood && <Flood from={flood} className="fixed" />}
      {/* "overflow-x-clip" keeps the check-in moment from adding a sideways scroll. */}
      <main
        data-color={color}
        className="relative z-1 mx-auto flex min-h-dvh max-w-column flex-col overflow-x-clip"
      >
        {children}
      </main>
    </>
  )
}

/** A growing circle of sun that fills the box around it, or with "fixed" the whole window. */
export function Flood({ from, className }: { from: Spot; className: string }) {
  const place = { '--x': `${from.x}px`, '--y': `${from.y}px` } as React.CSSProperties
  return <div style={place} className={`inset-0 animate-flood bg-sun ${className}`} />
}
