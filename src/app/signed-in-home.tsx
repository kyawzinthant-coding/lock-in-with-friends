import Link from 'next/link'
import { BottomBar } from '../components/bottom-bar'
import { ButtonLink } from '../components/button'
import { Count } from '../components/count'
import { Header } from '../components/header'
import { LoadingBoard } from '../components/loading-board'
import { Message } from '../components/message'
import { QuietButton, QuietLink } from '../components/quiet'
import { RefreshOnReturn } from '../components/refresh-on-return'
import { Screen } from '../components/screen'
import { StatusLine } from '../components/status-line'
import { needsTallLines } from '../lib/goal-size'
import { getPactView, type PactView } from '../lib/pact-view'
import { getMyPacts } from '../lib/pacts'
import { dayCount, pactStatus } from '../lib/status'
import { signOut } from './auth/actions'

export async function SignedInHome() {
  const pacts = (await getMyPacts()).map(getPactView)
  return (
    <Screen>
      <RefreshOnReturn />
      <Header title="Your challenges" />

      {/* "grow" takes the spare height, so the quiet links sit just above the bottom bar. */}
      <div className="grow">{pacts.length > 0 ? <PactList pacts={pacts} /> : <NoPacts />}</div>

      <div className="flex gap-6 px-5 py-1">
        <QuietLink href="/privacy">Privacy</QuietLink>
        <form action={signOut}>
          <QuietButton>Sign out</QuietButton>
        </form>
      </div>
      <BottomBar>
        <ButtonLink href="/new">Start a challenge</ButtonLink>
      </BottomBar>
    </Screen>
  )
}

function PactList({ pacts }: { pacts: PactView[] }) {
  return (
    <ul aria-label="Your challenges" className="px-5 pt-3">
      {pacts.map((pact) => (
        <li key={pact.slug}>
          <PactLink pact={pact} />
        </li>
      ))}
    </ul>
  )
}

function PactLink({ pact }: { pact: PactView }) {
  const days = dayCount(pact)
  const lines = needsTallLines(pact.goal) ? 'leading-normal' : 'leading-[1.15]'
  return (
    <Link
      href={`/p/${pact.slug}`}
      className="grid min-h-20 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 border-b border-line py-3 active:bg-gray"
    >
      <div>
        <p className={`mb-0.5 font-display text-2xl font-extrabold wrap-anywhere ${lines}`}>
          <bdi>{pact.goal}</bdi>
        </p>
        <StatusLine status={pactStatus(pact)} />
      </div>
      {days && (
        <div className="text-right text-label text-muted">
          <div className="text-ink">
            <Count>{days.number}</Count>
          </div>
          {days.label}
        </div>
      )}
      <LoadingBoard />
    </Link>
  )
}

function NoPacts() {
  return (
    <Message title="No challenges yet">
      <p>Start one and send it to your group chat.</p>
      <p>Got a link from a friend? Open it to join.</p>
    </Message>
  )
}
