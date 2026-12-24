import { headers } from 'next/headers'
import { Shelf } from '../components/board'
import { BottomBar } from '../components/bottom-bar'
import { ButtonLink } from '../components/button'
import { DareBand } from '../components/dare-band'
import { GoogleButton } from '../components/google-button'
import { Hearts } from '../components/hearts'
import { OpenInBrowser } from '../components/open-in-browser'
import { QuietLink } from '../components/quiet'
import { Screen } from '../components/screen'
import { SignInNote } from '../components/sign-in-note'
import { isInAppBrowser } from '../lib/in-app-browser'
import type { MemberRow } from '../lib/pact-view'
import { signIn } from './auth/actions'

const nobody = { isYou: false, outOnDay: null, owesDare: false }

// A made-up pact on day 12, to show what the app does.
const SAMPLE: MemberRow[] = [
  { ...nobody, id: '1', place: 0, nickname: 'Alex', checkIns: 12, lives: 3, status: 'done' },
  { ...nobody, id: '2', place: 2, nickname: 'Mia', checkIns: 9, lives: 1, status: 'not-yet' },
  { ...nobody, id: '3', place: 3, nickname: 'Sam', checkIns: 3, lives: 0, status: 'out', outOnDay: 6 },
]

export async function SignedOutHome() {
  const inApp = isInAppBrowser((await headers()).get('user-agent') ?? '')
  return (
    <Screen color="sun">
      <header className="px-side pt-[calc(14px+env(safe-area-inset-top))]">
        <AppName />
        <p className="mt-3.5 text-name leading-[1.3] font-bold text-pretty short:mt-2 short:text-base">
          Pick a goal. Check in every day for 30 days. You get{' '}
          <span className="whitespace-nowrap">
            3 lives <Hearts lives={3} size="sentence" />
          </span>{' '}
          and each missed day costs one. The first one out does a dare.
        </p>
      </header>

      <div className="mt-auto">
        {/* The negative margins take away the space above the shelf, so that the lives show on the smallest phones. */}
        <p className="-mb-0.5 px-side pt-3 font-extrabold short:-mb-1 short:pt-2">Like this one: No sugar, day 12</p>
        <Shelf rows={SAMPLE} label="Example" checkIns={false} />
      </div>
      <DareBand label="First one out:" text="sing karaoke at Siam" />

      <div className="px-side py-0.5">
        <QuietLink href="/privacy">Privacy</QuietLink>
      </div>

      <BottomBar>
        {inApp ? (
          <OpenInBrowser title="Open in your browser to start" path="/" />
        ) : (
          <>
            <SignInNote />
            <ButtonLink href="/new">Start a challenge</ButtonLink>
            <form action={signIn.bind(null, '/')}>
              <GoogleButton look="second">Sign in with Google</GoogleButton>
            </form>
          </>
        )}
      </BottomBar>
    </Screen>
  )
}

/** "Lock in with friends", as wide as the screen. The "o" looks around, so screen readers get the name from the label. */
function AppName() {
  return (
    <h1
      aria-label="Lock in with friends"
      className="font-display text-[min(27.4vw,131px)] leading-[0.82] font-normal tracking-[-0.01em] whitespace-nowrap short:text-[min(25vw,100px)]"
    >
      <span aria-hidden="true">
        L
        <svg viewBox="0 0 100 100" className="mx-[0.02em] inline-block w-[0.62em] align-[-0.05em]">
          <circle cx="50" cy="50" r="49" fill="#ff5a36" />
          <g transform="translate(50 47) scale(1.35)">
            <g fill="#fff" stroke="#1a1a1a" strokeWidth="2.5">
              <circle cx="-14.5" cy="0" r="15.5" />
              <circle cx="14.5" cy="-2" r="12.5" />
            </g>
            <circle cx="-10" cy="5" r="7" fill="#1a1a1a" />
            <circle cx="17" cy="2" r="6" fill="#1a1a1a" />
          </g>
        </svg>
        ck in
        <span className="mt-[0.1em] block text-[0.592em] leading-none">with friends</span>
      </span>
    </h1>
  )
}
