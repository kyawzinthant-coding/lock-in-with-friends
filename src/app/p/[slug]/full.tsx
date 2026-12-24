import { BottomBar } from '../../../components/bottom-bar'
import { ButtonLink } from '../../../components/button'
import { CopyLink } from '../../../components/copy-link'
import { GoogleButton } from '../../../components/google-button'
import { Header, StartLine } from '../../../components/header'
import { Message } from '../../../components/message'
import { SignInNote } from '../../../components/sign-in-note'
import type { PactView } from '../../../lib/pact-view'
import { signIn } from '../../auth/actions'

type Props = { view: PactView; signedIn: boolean; inApp: boolean }

/** Before the start, when all spots are taken, for anyone who is not a signed-in member. */
export function Full({ view, signedIn, inApp }: Props) {
  return (
    <>
      <Header title={view.goal} linkHome>
        <StartLine>{view.startLine}</StartLine>
      </Header>
      <Message title="This challenge is full">
        <p>All {view.rows.length} spots are taken. You can start your own.</p>
      </Message>
      <BottomBar>
        {signedIn ? <StartYourOwn /> : inApp ? <OpenElsewhere slug={view.slug} /> : <SignIn slug={view.slug} />}
      </BottomBar>
    </>
  )
}

function StartYourOwn() {
  return <ButtonLink href="/new">Start a challenge</ButtonLink>
}

function SignIn({ slug }: { slug: string }) {
  return (
    <>
      <SignInNote />
      <StartYourOwn />
      <p className="text-status leading-[1.35]">Already in? Sign in.</p>
      <form action={signIn.bind(null, `/p/${slug}`)}>
        <GoogleButton look="second">Continue with Google</GoogleButton>
      </form>
    </>
  )
}

// Google refuses sign-in inside other apps.
function OpenElsewhere({ slug }: { slug: string }) {
  return (
    <>
      <p className="text-status leading-[1.35]">Already in? Open in your browser.</p>
      <CopyLink path={`/p/${slug}`} />
    </>
  )
}
