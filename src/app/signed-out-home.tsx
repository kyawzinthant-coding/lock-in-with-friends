import { headers } from 'next/headers'
import { Board } from '../components/board'
import { BottomBar } from '../components/bottom-bar'
import { ButtonLink } from '../components/button'
import { DareBand } from '../components/dare-band'
import { SignInFailed } from '../components/error-note'
import { GoogleButton } from '../components/google-button'
import { OpenInBrowser } from '../components/open-in-browser'
import { QuietLink } from '../components/quiet'
import { Screen } from '../components/screen'
import { isInAppBrowser } from '../lib/in-app-browser'
import type { MemberRow } from '../lib/pact-view'
import { signIn } from './auth/actions'

const nobody = { isYou: false, outOnDay: null, lastChance: false, owesDare: false }

// A made-up pact on day 12, to show what the app does.
const SAMPLE: MemberRow[] = [
  { ...nobody, id: '1', nickname: 'Aung', checkIns: 12, misses: 0, status: 'done' },
  { ...nobody, id: '2', nickname: 'May', checkIns: 9, misses: 2, status: 'not-yet' },
  { ...nobody, id: '3', nickname: 'Ko Ko', checkIns: 3, misses: 3, status: 'out', outOnDay: 6, owesDare: true },
]

export async function SignedOutHome({ signInFailed }: { signInFailed: boolean }) {
  const inApp = isInAppBrowser((await headers()).get('user-agent') ?? '')
  return (
    <Screen>
      <header className="bg-yellow px-5 pt-[calc(12px+env(safe-area-inset-top))] pb-5">
        <h1 className="mt-4 font-display text-app-name leading-[0.86] font-extrabold tracking-[-0.01em] font-stretch-75%">
          Lock in <br />
          with friends
        </h1>
        <p className="mt-5 text-button leading-[1.35] font-semibold text-balance">
          Make a 30-day pact. Check in daily. Miss 3 and you’re out. The first one out does a dare.
        </p>
      </header>

      <h2 className="px-5 pt-4 font-display text-xl leading-[1.2] font-extrabold">No sugar, day 12 of 30</h2>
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
            {signInFailed && <SignInFailed />}
            <ButtonLink href="/new">Start a pact</ButtonLink>
            <form action={signIn.bind(null, '/')}>
              <GoogleButton look="second">Sign in with Google</GoogleButton>
            </form>
          </>
        )}
      </BottomBar>
    </Screen>
  )
}
