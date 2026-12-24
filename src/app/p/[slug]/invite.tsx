import { BottomBar } from '../../../components/bottom-bar'
import { DareBand } from '../../../components/dare-band'
import { GoogleButton } from '../../../components/google-button'
import { DayLine, HeaderBand, Title } from '../../../components/header'
import { JoinedList } from '../../../components/joined-list'
import { OpenInBrowser } from '../../../components/open-in-browser'
import { QuietLink } from '../../../components/quiet'
import { SignInNote } from '../../../components/sign-in-note'
import { needsTallLines } from '../../../lib/goal-size'
import type { PactView } from '../../../lib/pact-view'
import { signIn } from '../../auth/actions'

type Props = { view: PactView; inApp: boolean; typedNickname?: string }

/** Before the start, for someone who is signed out. */
export function Invite({ view, inApp, typedNickname }: Props) {
  const path = `/p/${view.slug}`
  const afterSignIn = typedNickname ? `${path}?${new URLSearchParams({ nickname: typedNickname })}` : path
  return (
    <>
      <HeaderBand>
        <InvitedBy name={view.inviter} />
        <Title text={view.goal} look="goal" />
        <DayLine>{view.startLine}</DayLine>
        <p className="mt-2 mb-4 text-lead font-bold text-balance">
          Check in daily for 30 days. Miss 3 and you’re out.
        </p>
      </HeaderBand>
      <DareBand {...view.dareBand} />
      <JoinedList rows={view.rows} />
      <div className="px-5 py-1">
        <QuietLink href="/privacy">Privacy</QuietLink>
      </div>
      <BottomBar>
        {inApp ? (
          <OpenInBrowser title="Open in your browser to join" path={path} />
        ) : (
          <>
            <SignInNote />
            <form action={signIn.bind(null, afterSignIn)}>
              <GoogleButton>Continue with Google</GoogleButton>
            </form>
          </>
        )}
      </BottomBar>
    </>
  )
}

function InvitedBy({ name }: { name: string | null }) {
  const look = 'mt-4 font-display font-normal wrap-anywhere'
  if (name === null) return <p className={`${look} text-[1.625rem] leading-[1.1]`}>Your friends want you in</p>
  return (
    <p className={`${look} text-[1.625rem] ${needsTallLines(name) ? 'leading-normal' : 'leading-[1.1]'}`}>
      <bdi>{name}</bdi> wants you in
    </p>
  )
}
