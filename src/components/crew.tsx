import type { Mood } from '../lib/status'

// Draws a member as a cartoon character. Ported as it is from design/mockups/crew.js.
//
// The drawing is one string and not hundreds of React elements: it is smaller to send, and nothing inside
// it ever changes by itself. That is safe, because only numbers and a fixed mood go in. Never add a name
// or any other text people typed.

const INK = '#1a1a1a'
const TONGUE = '#ff7a6b'

type Color = { body: string; lid: string; line?: string; outline?: boolean }
const COLORS: Color[] = [
  { body: '#ff5a36', lid: '#d63c1b' }, // tomato
  { body: '#3358ff', lid: '#2140cc', line: '#fff' }, // cobalt
  { body: '#ff8cc6', lid: '#e566a8' }, // pink
  { body: '#12a864', lid: '#0b854d' }, // green
  { body: '#ffffff', lid: '#cfd3d6', outline: true }, // white
  { body: '#1a1a1a', lid: '#4a4a4a', line: '#fff' }, // ink
  { body: '#c67a3a', lid: '#a05d25' }, // caramel
]

const round = (n: number) => Math.round(n * 10) / 10

type Point = [x: number, y: number]

/** Polygon with rounded corners. */
function soft(points: Point[], r: number) {
  const n = points.length
  let d = ''
  points.forEach((p, i) => {
    const a = points[(i + n - 1) % n]
    const b = points[(i + 1) % n]
    const toward = (q: Point) => {
      const len = Math.hypot(q[0] - p[0], q[1] - p[1])
      const t = Math.min(r / len, 0.5)
      return [round(p[0] + (q[0] - p[0]) * t), round(p[1] + (q[1] - p[1]) * t)]
    }
    d += `${i ? 'L' : 'M'}${toward(a)}Q${p.map(round)} ${toward(b)}`
  })
  return d + 'Z'
}

function star(points: number, outer: number, inner: number, r: number, cy: number) {
  const list: Point[] = []
  for (let i = 0; i < points * 2; i++) {
    const radius = i % 2 ? inner : outer
    const a = (Math.PI * i) / points - Math.PI / 2
    list.push([60 + radius * Math.cos(a), cy + radius * Math.sin(a)])
  }
  return soft(list, r)
}

function petals(n: number, ring: number, r: number) {
  let d = ''
  for (let i = 0; i <= n; i++) {
    const a = (Math.PI * 2 * i) / n - Math.PI / 2 - Math.PI / n
    const p = `${round(60 + ring * Math.cos(a))} ${round(57 + ring * Math.sin(a))}`
    d += i ? `A${r} ${r} 0 1 1 ${p}` : `M${p}`
  }
  return d + 'Z'
}

type Cut = [x: number, y: number, turn: number]
type Shape = {
  d: string // the body
  top: number // where a crown sits
  left: number // the left edge, which touches the floor when the member lies down
  fy: number // height of the face
  hw: number // half the width at the arms
  ay: number // height of the arms
  s?: number // size of the face
  cuts: Cut[] // where the first and second plaster go
}

const SHAPES: Shape[] = [
  // bean
  { top: 8, left: 12, d: 'M20 46C17 18 44 4 68 8c26 4 42 26 40 52-2 28-22 46-50 45C30 104 10 92 12 70c1-9 9-13 8-24Z', fy: 50, hw: 46, ay: 66, cuts: [[34, 22, -30], [88, 86, -24]] },
  // square
  { top: 10, left: 12, d: 'M24 13 95 9q10 0 11 10l2 73q0 12-12 12l-71 1q-12 0-12-11L12 25q0-12 12-12Z', fy: 50, hw: 46, ay: 66, cuts: [[31, 21, -28], [90, 86, -20]] },
  // flower
  { top: 9, left: 9, d: petals(6, 30, 17.5), fy: 56, hw: 44, ay: 72, cuts: [[29, 34, -50], [86, 90, -30]] },
  // star
  { top: 6, left: 8, d: star(5, 62, 34, 20, 64), fy: 64, hw: 30, ay: 82, s: 0.86, cuts: [[60, 20, 8], [80, 94, 24]] },
  // rice ball
  { top: 16, left: 13, d: soft([[60, -6], [122, 105], [-2, 105]], 46), fy: 62, hw: 40, ay: 74, s: 0.92, cuts: [[60, 24, 6], [94, 92, 14]] },
  // ball
  { top: 7, left: 11, d: 'M60 7a49 49 0 1 1 0 98 49 49 0 0 1 0-98Z', fy: 50, hw: 46, ay: 68, cuts: [[34, 21, -34], [88, 84, -30]] },
  // pill
  { top: 0, left: 26, d: 'M60 0c20 0 34 14 34 34v37c0 20-14 34-34 34S26 91 26 71V34C26 14 40 0 60 0Z', fy: 40, hw: 33, ay: 66, s: 0.95, cuts: [[60, 11, 8], [72, 87, -18]] },
  // burst
  { top: 0, left: 6, d: star(9, 58, 43, 13, 56), fy: 54, hw: 44, ay: 70, cuts: [[34, 23, -36], [86, 88, -26]] },
  // cloud
  { top: 20, left: 10, d: 'M32 105a24 24 0 0 1-10-45 25 25 0 0 1 24-38 27 27 0 0 1 46 12 25 25 0 0 1 9 28 23 23 0 0 1-9 43Z', fy: 60, hw: 46, ay: 80, cuts: [[60, 22, 8], [92, 90, -14]] },
  // ghost
  { top: 8, left: 12, d: 'M12 56a48 48 0 0 1 96 0v42q0 7-8 7t-12-7q-6-6-14 1-6 6-14 6t-14-6q-8-7-14-1-4 7-12 7t-8-7Z', fy: 48, hw: 46, ay: 66, cuts: [[34, 22, -34], [92, 82, -20]] },
]

/* ---------- Face ---------- */

type Eye = { x: number; y: number; r: number }
const L: Eye = { x: -14.5, y: -5, r: 15.5 }
const R: Eye = { x: 14.5, y: -7, r: 12.5 }

const eye = (e: Eye, px: number, py: number, pr: number) =>
  `<circle cx="${e.x}" cy="${e.y}" r="${e.r}" fill="#fff" stroke="${INK}" stroke-width="2.5"/>` +
  `<circle cx="${e.x + px}" cy="${e.y + py}" r="${pr}" fill="${INK}"/>`

/** An eyelid that covers the eye down to "drop" below its middle. */
function lid(e: Eye, drop: number, fill: string) {
  const r = e.r + 1.2
  const w = round(Math.sqrt(r * r - drop * drop))
  const y = e.y + drop
  return `<path d="M${e.x - w} ${y}A${r} ${r} 0 ${drop > 0 ? 1 : 0} 1 ${e.x + w} ${y}Z" fill="${fill}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`
}

const cross = (x: number, y: number, r: number, c: string) =>
  `<path d="M${x - r} ${y - r}l${2 * r} ${2 * r}m0 ${-2 * r}l${-2 * r} ${2 * r}" stroke="${c}" stroke-width="6.5" stroke-linecap="round" fill="none"/>`

function face(mood: Exclude<Mood, 'spot'>, place: number, color: Color) {
  const line = color.line || INK
  const stroke = `fill="none" stroke="${line}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"`
  switch (mood) {
    case 'done':
    case 'winner':
      return eye(L, 1, -4, 8) + eye(R, 0, -3, 6.5) +
        `<circle cx="-10.5" cy="-12" r="2.6" fill="#fff"/><circle cx="17" cy="-12.5" r="2.2" fill="#fff"/>` +
        `<path d="M-20 15H20C20 43.4-20 43.4-20 15Z" fill="${INK}" stroke="${line}" stroke-width="3.5" stroke-linejoin="round"/>` +
        `<path d="M-11 31.8Q0 22.4 11 31.8 0 39.8-11 31.8Z" fill="${TONGUE}"/>`
    case 'joined':
    case 'hold':
      return eye(L, 2, 1, 7) + eye(R, 0, 1, 6) + `<path d="M-15 17Q0 33 15 15" ${stroke}/>`
    case 'waiting': // half the crew is sleepy, the other half looks away, so a group does not look copied
      return place % 2 === 0
        ? eye(L, 0, 8, 6) + eye(R, 0, 6, 5) + lid(L, 6, color.lid) + lid(R, 4, color.lid) +
            `<ellipse cx="2" cy="21" rx="5" ry="6" fill="${INK}" stroke="${line}" stroke-width="3"/>`
        : eye(L, 7, 4, 6.5) + eye(R, 5.5, 3, 5.5) + lid(L, -2, color.lid) + lid(R, -2, color.lid) +
            `<path d="M-10 21 12 17" ${stroke}/>`
    case 'last':
      return eye({ ...L, r: 17 }, 0, 1, 4) + eye({ ...R, r: 14 }, 0, 1, 3.5) +
        `<path d="M-17 22q5-8 10 0t10 0 10 0" ${stroke}/>`
    case 'out':
      return cross(-15, -5, 8, line) + cross(14, -7, 7, line) +
        `<path d="M-7 18V27q0 9 9 9t9-9V18Z" fill="${TONGUE}" stroke="${line}" stroke-width="3"/><path d="M-18 19q5-5 10 0t10 0 10 0 10 0" ${stroke}/>`
  }
}

/* ---------- Body ---------- */

const limb = (d: string) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`
const hand = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="6.5" fill="${INK}"/>`

function arms(mood: Mood, { hw, ay }: Shape) {
  const l = 60 - hw + 3
  const r = 60 + hw - 3
  const downL = limb(`M${l} ${ay}q-13 8-9 25`) + hand(l - 9, ay + 26)
  const downR = limb(`M${r} ${ay}q13 8 9 25`) + hand(r + 9, ay + 26)
  const upL = limb(`M${l} ${ay}Q${l - 20} ${ay - 12} ${l - 14} ${ay - 44}`) + hand(l - 14, ay - 46)
  const upR = limb(`M${r} ${ay}Q${r + 20} ${ay - 12} ${r + 14} ${ay - 44}`) + hand(r + 14, ay - 46)
  if (mood === 'out') return upR
  if (mood === 'done' || mood === 'winner' || mood === 'hold') return upL + upR
  if (mood === 'joined') return downL + upR // waving
  return downL + downR
}

const shoe = (d: string) => `<path d="${d}" fill="${INK}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`
const LEGS = limb('M46 98V130') + limb('M74 98V130') + shoe('M27 138c0-9 8-13 24-13v13ZM69 138v-13c16 0 24 4 24 13Z')
const FLAT_LEGS =
  limb('M46 96C46 112 36 116 34 130') + limb('M74 96C74 112 66 116 64 130') +
  shoe('M15 138c0-9 8-13 24-13v13ZM45 138c0-9 8-13 24-13v13Z')

/** One plaster for each lost life. */
const plaster = ([x, y, turn]: Cut) =>
  `<g transform="translate(${x} ${y}) rotate(${turn})"><rect x="-14" y="-6" width="28" height="12" rx="6" fill="#fff" stroke="${INK}" stroke-width="2.5"/>` +
  `<path d="M-4-6V6M4-6V6" stroke="${INK}" stroke-width="2"/></g>`

const DROPS =
  `<path transform="translate(108 20)" d="M0-11C5-4 8 0 8 4A8 8 0 0 1-8 4C-8 0-5-4 0-11Z" fill="#fff" stroke="${INK}" stroke-width="2.5"/>` +
  `<path transform="translate(7 34) scale(.75)" d="M0-11C5-4 8 0 8 4A8 8 0 0 1-8 4C-8 0-5-4 0-11Z" fill="#fff" stroke="${INK}" stroke-width="3"/>`

const crown = ({ top }: Shape) =>
  `<path transform="translate(60 ${top + 7}) rotate(-6)" d="M-19 0-23-22-10-12 0-27 10-12 23-22 19 0Z" fill="#fff" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`

function draw(place: number, mood: Mood, lost: number): { viewBox: string; content: string } {
  // 10 shapes and 7 colors never line up twice before member 71, so 20 members are all different.
  const shape = SHAPES[place % SHAPES.length]
  const color = COLORS[place % COLORS.length]
  if (mood === 'spot') {
    return {
      viewBox: '0 0 120 140',
      content:
        `<path d="${shape.d}" fill="none" stroke="${INK}" stroke-width="4" stroke-dasharray="9 8" stroke-linecap="round"/>` +
        `<path d="M46 108V136M74 108V136" fill="none" stroke="${INK}" stroke-width="4" stroke-dasharray="1 9" stroke-linecap="round"/>` +
        `<path d="M47 45c0-19 27-18 27-2 0 11-13 11-13 23" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><circle cx="61" cy="81" r="6" fill="${INK}"/>`,
    }
  }

  const outline = color.outline ? ` stroke="${INK}" stroke-width="4"` : ''
  const figure =
    arms(mood, shape) + (mood === 'out' ? `<g transform="translate(${Math.max(0, shape.left - 14)} 0)">${FLAT_LEGS}</g>` : LEGS) +
    `<path d="${shape.d}" fill="${color.body}"${outline}/>` +
    (mood === 'out' ? '' : shape.cuts.slice(0, lost).map(plaster).join('')) +
    `<g transform="translate(60 ${shape.fy}) scale(${shape.s || 1})">${face(mood, place, color)}</g>` +
    (mood === 'last' ? DROPS : '') + (mood === 'winner' ? crown(shape) : '')
  // Someone who is out lies on their side, in a lower and wider picture.
  return mood === 'out'
    ? { viewBox: '-4 28 146 112', content: `<g transform="translate(1 ${8 + shape.left}) rotate(-90 60 70)">${figure}</g>` }
    : { viewBox: mood === 'winner' ? '0 -26 120 166' : '0 0 120 140', content: figure }
}

type Props = {
  place: number // MemberRow.place, which picks the shape and the color
  mood: Mood // from moodOf(). "hold" and "spot" are for the invite and for places nobody has taken
  lost?: number // how many lives are gone. It adds plasters
  className?: string // the size. As wide as the box around it if left out
}

/** A member as a character. Hidden from screen readers, so the words beside it must say the same. */
export function Crew({ place, mood, lost = 0, className = 'w-full' }: Props) {
  const { viewBox, content } = draw(place, mood, lost)
  return (
    <svg
      viewBox={viewBox}
      aria-hidden="true"
      focusable="false"
      className={`block overflow-visible ${className}`}
      dangerouslySetInnerHTML={{ __html: content }}
    />
  )
}
