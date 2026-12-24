import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { Spot } from '../../../components/screen'

// The table under "Motion" in DESIGN.md, in milliseconds.
const HAPPY_FACE = 220
const LANDING = 510
const END = 990

type Step = 'jumping' | 'happy' | 'landed' | 'over'
type Landing = { page: Spot; panel: Spot } // the same feet, measured from the corner of the window and of the panel

/**
 * Times the jump and the yellow after a check-in. "saved" is true once the server says so, and only after a tap
 * on this screen. Until the landing, the board must still show how it was before.
 * Call "reset" on every tap, so the next check-in, tomorrow, gets its moment too.
 */
export function useCheckInMoment(saved: boolean) {
  const figure = useRef<HTMLDivElement>(null)
  const [step, setStep] = useState<Step>('jumping')
  const [landing, setLanding] = useState<Landing | null>(null)
  const wantsLessMotion = useSyncExternalStore(watchMotion, () => matchMedia(LESS_MOTION).matches, () => false)
  // Worked out while rendering and not in the effect, so "Done today" never shows for a moment before the jump.
  const isPlaying = saved && step !== 'over' && !wantsLessMotion
  // Skipped, not postponed: it must not play when the setting is turned off later.
  if (saved && wantsLessMotion && step !== 'over') setStep('over')

  useEffect(() => {
    if (!isPlaying) return
    const timers = [
      window.setTimeout(() => setStep('happy'), HAPPY_FACE),
      window.setTimeout(() => {
        setLanding(findFeet(figure.current!))
        setStep('landed')
      }, LANDING),
      window.setTimeout(() => setStep('over'), END),
    ]
    return () => timers.forEach((timer) => window.clearTimeout(timer))
  }, [isPlaying])

  return {
    figure,
    isPlaying,
    isHappy: isPlaying && step !== 'jumping',
    isInAir: isPlaying && step !== 'landed', // so nothing may say "done" yet
    landing: isPlaying && step === 'landed' ? landing : null,
    reset: () => setStep('jumping'),
  }
}

function findFeet(figure: HTMLElement): Landing {
  const { left, width, bottom } = figure.getBoundingClientRect()
  const panel = figure.closest('section')!.getBoundingClientRect()
  const x = left + width / 2
  return { page: { x, y: bottom }, panel: { x: x - panel.left, y: bottom - panel.top } }
}

const LESS_MOTION = '(prefers-reduced-motion: reduce)'

function watchMotion(onChange: () => void) {
  const query = matchMedia(LESS_MOTION)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}
