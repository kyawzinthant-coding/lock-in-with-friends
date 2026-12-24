import { livesText } from '../lib/status'

// Ported from design/mockups/crew.js, like src/components/crew.tsx. Only a number goes into these strings.

const INK = '#1a1a1a'
const RED = '#ff3b45' // only for hearts
const HEART = 'M12 20.6C6.4 16.8 2 12.8 2 8.2 2 5 4.4 2.6 7.3 2.6c2 0 3.7 1 4.7 2.8 1-1.8 2.7-2.8 4.7-2.8C19.6 2.6 22 5 22 8.2c0 4.6-4.4 8.6-10 12.4Z'
const RED_HEART = `<path d="${HEART}" fill="${RED}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>`

const HEARTS = {
  full: RED_HEART + `<path d="M6 8.4c0-1.4.8-2.2 2-2.3" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`,
  // The last one has eyes, like the crew.
  last: RED_HEART + `<circle cx="8" cy="9" r="3.9" fill="#fff"/><circle cx="16" cy="9" r="3.4" fill="#fff"/><circle cx="8.6" cy="9.6" r="1.9" fill="${INK}"/><circle cx="15.6" cy="9.4" r="1.7" fill="${INK}"/>`,
  lost: `<path d="${HEART}" fill="none" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`,
}

/** Three hearts. They empty from the right. */
const hearts = (left: number) =>
  [0, 1, 2].map((i) => `<svg viewBox="0 0 24 23">${HEARTS[i >= left ? 'lost' : left === 1 ? 'last' : 'full']}</svg>`).join('')

const sizes = {
  normal: 'gap-0.5 *:w-4.5',
  panel: 'gap-0.5 *:w-5.5 short:*:w-5', // your own, in the bottom panel
  crowd: 'gap-px *:w-4 small:*:w-[15px]',
  sentence: 'mx-0.5 gap-0.5 align-[-3px] *:w-4.5',
}

/** Only the hearts, hidden from screen readers. Write how many lives are left in words beside them. */
export function Hearts({ lives, size = 'normal' }: { lives: number; size?: keyof typeof sizes }) {
  return <span aria-hidden="true" className={`inline-flex ${sizes[size]}`} dangerouslySetInnerHTML={{ __html: hearts(lives) }} />
}

/** The hearts with the number in words, such as "2 lives left". The text size and the direction come from "className". */
export function Lives({ lives, size, className = '' }: { lives: number; size?: 'normal' | 'panel'; className?: string }) {
  return (
    <p className={`flex flex-wrap items-center gap-x-[7px] gap-y-px leading-[1.3] ${className}`}>
      <Hearts lives={lives} size={size} />
      {livesText(lives)}
    </p>
  )
}
