import { BottomBar } from '../../../components/bottom-bar'
import { DareBand } from '../../../components/dare-band'
import { GoogleButton } from '../../../components/google-button'
import { HeaderBand, StartLine } from '../../../components/header'
import { JoinedList } from '../../../components/joined-list'
import { OpenInBrowser } from '../../../components/open-in-browser'
import { QuietLink } from '../../../components/quiet'
import { SignInNote } from '../../../components/sign-in-note'
import { goalSize, needsTallLines } from '../../../lib/goal-size'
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
        <BigGoal goal={view.goal} />
        <StartLine>{view.startLine}</StartLine>
        <p className="mt-2 text-button leading-[1.35] font-semibold text-balance">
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
  const look = 'mt-4 font-display font-bold wrap-anywhere'
  if (name === null) {
    // Smaller on small phones, so it stays on one line.
    return <p className={`${look} text-[1.625rem] leading-[1.1] max-[359px]:text-[23px]`}>Your friends want you in</p>
  }
  return (
    <p className={`${look} text-[1.625rem] ${needsTallLines(name) ? 'leading-normal' : 'leading-[1.1]'}`}>
      <bdi>{name}</bdi> wants you in
    </p>
  )
}

function BigGoal({ goal }: { goal: string }) {
  let look = 'text-big leading-none tracking-[-0.02em]'
  if (goalSize(goal) === 'huge') look = 'text-huge leading-[0.75] tracking-[-0.01em] font-stretch-75%'
  else if (needsTallLines(goal)) look = 'text-big leading-normal'
  return (
    <h1 className={`mt-2 font-display font-extrabold wrap-anywhere text-balance ${look}`}>
      <bdi>{goal}</bdi>
    </h1>
  )
}
