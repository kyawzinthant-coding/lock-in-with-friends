import { BottomBar } from '../../../components/bottom-bar'
import { Crew } from '../../../components/crew'
import { DareBand } from '../../../components/dare-band'
import { GoogleButton } from '../../../components/google-button'
import { HeaderBand, Title } from '../../../components/header'
import { Hearts } from '../../../components/hearts'
import { JoinedList } from '../../../components/joined-list'
import { Name } from '../../../components/name'
import { OpenInBrowser } from '../../../components/open-in-browser'
import { QuietLink } from '../../../components/quiet'
import { SignInNote } from '../../../components/sign-in-note'
import { needsTallLines } from '../../../lib/goal-size'
import type { MemberRow, PactView } from '../../../lib/pact-view'
import type { Mood } from '../../../lib/status'
import { signIn } from '../../auth/actions'

const HOLDERS = 2 // the first who joined hold up the sign

type Props = { view: PactView; inApp: boolean; typedNickname?: string }

/** Before the start, for someone who is signed out. */
export function Invite({ view, inApp, typedNickname }: Props) {
  const { rows } = view
  const path = `/p/${view.slug}`
  const afterSignIn = typedNickname ? `${path}?${new URLSearchParams({ nickname: typedNickname })}` : path
  return (
    <>
      <HeaderBand>
        <InvitedBy name={view.inviter} />
      </HeaderBand>
      <section className="relative z-0 mx-3 mt-auto -rotate-2 rounded-tag border-4 border-ink bg-white px-4 pt-3.5 pb-4 text-center short:border-[3.5px] short:px-3 short:pt-[7px] short:pb-[9px]">
        <Title text={view.goal} look="sign" />
        <p className="mt-2 text-lead font-extrabold short:mt-1 short:text-base">{view.startLine}</p>
      </section>
      <Holders rows={rows.slice(0, HOLDERS)} nextPlace={rows.length} />
      <DareBand {...view.dareBand} />
      <p className="px-side py-3.5 text-lead leading-[1.3] font-bold text-pretty short:py-2 short:text-note">
        Check in every day for 30 days. You get{' '}
        <span className="whitespace-nowrap">
          3 lives <Hearts lives={3} size="sentence" />
        </span>{' '}
        and each missed day costs one. Lose all 3 and you’re out.
      </p>
      <JoinedList title="Also in" rows={rows.slice(HOLDERS)} />
      <div className="px-side py-0.5">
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
  const look = 'pt-3.5 pb-5 font-display wrap-anywhere text-balance short:pt-2 short:pb-[9px]'
  const big = 'text-[length:min(15.4vw,74px)] short:text-[length:min(10.3vw,42px)]'
  if (name === null) {
    return <p className={`${look} ${big} leading-[0.94] font-normal small:text-[1.75rem]!`}>Your friends want you in</p>
  }
  const isLong = [...name].length > 8 // [...text] counts an emoji as one character
  const lines = needsTallLines(name)
    ? 'leading-normal font-black'
    : `font-normal ${isLong ? 'leading-[1.05]' : 'leading-[0.94]'}`
  return (
    <p className={`${look} ${isLong ? 'text-[2rem]' : big} ${lines}`}>
      <bdi>{name}</bdi> wants you in
    </p>
  )
}

/** The first who joined, with their hands on the sign, and a dotted spot for whoever opened the link. */
function Holders({ rows, nextPlace }: { rows: MemberRow[]; nextPlace: number }) {
  return (
    // Takes the height that is left, so everything above the button fits on a short phone.
    <ul
      aria-label="Joined"
      className="relative z-1 -mt-2.5 flex max-h-44 flex-[1_0_150px] justify-center gap-x-2.5 px-side short:basis-[90px]"
    >
      {rows.map((row) => (
        <Holder key={row.id} name={row.nickname} place={row.place} mood="hold" />
      ))}
      {/* Hidden from screen readers, because nobody has joined there. */}
      <Holder name="You?" place={nextPlace} mood="spot" hidden />
    </ul>
  )
}

function Holder({ name, place, mood, hidden }: { name: string; place: number; mood: Mood; hidden?: boolean }) {
  return (
    <li aria-hidden={hidden} className="flex min-w-0 flex-[0_1_33.33%] flex-col text-center">
      {/* The drawing fills this box, so a long name below never makes it smaller than 56px. */}
      <div className="relative min-h-14 flex-1">
        <Crew place={place} mood={mood} className="absolute inset-0 size-full" />
      </div>
      <div className="pt-[5px] pb-2 short:pt-[3px] short:pb-[5px]">
        <Name name={name} />
      </div>
    </li>
  )
}
