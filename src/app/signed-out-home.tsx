import { headers } from 'next/headers'
import { Board } from '../components/board'
import { BottomBar } from '../components/bottom-bar'
import { ButtonLink } from '../components/button'
import { DareBand } from '../components/dare-band'
import { GoogleButton } from '../components/google-button'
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
  { ...nobody, id: '3', place: 3, nickname: 'Sam', checkIns: 3, lives: 0, status: 'out', outOnDay: 6, owesDare: true },
]

export async function SignedOutHome() {
  const inApp = isInAppBrowser((await headers()).get('user-agent') ?? '')
  return (
    <Screen color="sun">
      <header className="px-side pt-[calc(12px+env(safe-area-inset-top))] pb-5">
        <h1 className="mt-4 font-display text-[min(16vw,77px)] leading-[0.86] font-normal">
          Lock in <br />
          with friends
        </h1>
        <p className="mt-5 text-name font-bold text-balance">
          Start a 30-day challenge. Check in daily. Miss 3 and you’re out. The first one out does a dare.
        </p>
      </header>

      <h2 className="px-5 pt-4 font-display text-xl leading-[1.2] font-normal">No sugar, day 12 of 30</h2>
      <Board rows={SAMPLE} />
      <DareBand label="First one out:" text="sing karaoke at Siam" />

      <div className="px-5 py-1">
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
