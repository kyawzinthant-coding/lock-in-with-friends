import { Board } from '../../../components/board'
import { BottomBar } from '../../../components/bottom-bar'
import { ButtonLink } from '../../../components/button'
import { DareBand } from '../../../components/dare-band'
import { GoogleButton } from '../../../components/google-button'
import { OpenInBrowser } from '../../../components/open-in-browser'
import { SignInNote } from '../../../components/sign-in-note'
import type { PactView } from '../../../lib/pact-view'
import { signIn } from '../../auth/actions'
import { DayHeader } from './day-header'

type Props = { view: PactView; signedIn: boolean; inApp: boolean }

/** The board of a running pact, for anyone who is not a signed-in member. They may still be a member. */
export function Watching({ view, signedIn, inApp }: Props) {
  const path = `/p/${view.slug}`
  return (
    <>
      <DayHeader view={view} />
      <Board rows={view.rows} />
      <DareBand {...view.dareBand} />
      <BottomBar>
        {signedIn ? (
          <>
            <p className="text-status leading-[1.35]">Too late to join, but you can watch.</p>
            <ButtonLink href="/new">Start a challenge</ButtonLink>
          </>
        ) : inApp ? (
          <OpenInBrowser title="Open in your browser to check in" path={path} />
        ) : (
          <>
            <SignInNote />
            <p className="text-status leading-[1.35]">In this challenge? Sign in to check in.</p>
            <form action={signIn.bind(null, path)}>
              <GoogleButton>Continue with Google</GoogleButton>
            </form>
          </>
        )}
      </BottomBar>
    </>
  )
}
