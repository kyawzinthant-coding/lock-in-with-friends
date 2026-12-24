import Link from 'next/link'
import { Lineup } from '../components/board'
import { BottomBar } from '../components/bottom-bar'
import { ButtonLink } from '../components/button'
import { Crew } from '../components/crew'
import { Header } from '../components/header'
import { Lives } from '../components/hearts'
import { LoadingBoard } from '../components/loading-board'
import { Message } from '../components/message'
import { QuietButton, QuietLink } from '../components/quiet'
import { RefreshOnReturn } from '../components/refresh-on-return'
import { Screen } from '../components/screen'
import { StatusLine } from '../components/status-line'
import { needsTallLines } from '../lib/goal-size'
import { MAX_MISSES } from '../lib/pact-rules'
import { getPactView, type PactView } from '../lib/pact-view'
import { getMyPacts } from '../lib/pacts'
import { dayCount, moodOf, pactStatus, pageColor } from '../lib/status'
import { signOut } from './auth/actions'

export async function SignedInHome() {
  const pacts = (await getMyPacts()).map(getPactView)
  const isEmpty = pacts.length === 0
  return (
    <Screen color="sky">
      <RefreshOnReturn />
      <div className="pb-3.5">
        <Header title="Your challenges" />
      </div>
      {isEmpty ? <NoPacts /> : <PactList pacts={pacts} />}

      {/* "grow" and not "mt-auto", which would share the spare height with the bottom bar and leave a gap above it.
          The white under "No challenges yet" goes all the way down. */}
      <div className={`flex grow items-end gap-6 px-side pb-2 ${isEmpty ? 'bg-white' : ''}`}>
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
    // The line below the last band is for its character to stand on, because the page can have the same blue.
    <ul aria-label="Your challenges" className="border-b-6 border-white">
      {pacts.map((pact) => (
        <li key={pact.slug}>
          <PactLink pact={pact} />
        </li>
      ))}
    </ul>
  )
}

/** A band in the color the pact's own page has, with your character. */
function PactLink({ pact }: { pact: PactView }) {
  const you = pact.you! // these are your own pacts
  const days = dayCount(pact)
  const lines = needsTallLines(pact.goal) ? 'leading-normal font-black' : 'leading-[1.05] font-normal'
  return (
    <Link
      href={`/p/${pact.slug}`}
      data-color={pageColor(pact)}
      // The focus ring goes inside, because the screen cuts off what is beside a band.
      className="grid min-h-26 grid-cols-[84px_minmax(0,1fr)_auto] items-end gap-x-3.5 border-t-6 border-white bg-page px-side pt-2.5 -outline-offset-3"
    >
      {/* Nobody is happy when it didn’t start: the same sleepy face as on that page. */}
      <Crew
        place={you.place}
        mood={pact.stage === 'did-not-start' ? 'waiting' : moodOf(you)}
        lost={MAX_MISSES - you.lives}
      />
      <div className="self-center pb-3">
        <p className={`mb-1 font-display text-2xl wrap-anywhere ${lines}`}>
          <bdi>{pact.goal}</bdi>
        </p>
        <StatusLine status={pactStatus(pact)} />
        {pact.stage === 'active' && <Lives lives={you.lives} className="mt-0.5 text-sm font-bold" />}
      </div>
      {days && (
        <div className="self-center pb-3 text-right text-label leading-[1.2]">
          <div className="font-display text-4xl leading-none font-normal">{days.number}</div>
          {days.label}
        </div>
      )}
      <LoadingBoard />
    </Link>
  )
}

function NoPacts() {
  return (
    <>
      <Lineup
        crew={[
          { place: 1, mood: 'spot' },
          { place: 0, mood: 'joined' },
          { place: 2, mood: 'spot' },
        ]}
      />
      <Message title="No challenges yet">
        <p>Start one and send it to your group chat.</p>
        <p>Got a link from a friend? Open it to join.</p>
      </Message>
    </>
  )
}
