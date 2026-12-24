import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { Lineup } from '../../components/board'
import { BottomBar, Note } from '../../components/bottom-bar'
import { CleanAddress } from '../../components/clean-address'
import { Crew } from '../../components/crew'
import { GoogleButton } from '../../components/google-button'
import { Header, Lead } from '../../components/header'
import { OpenInBrowser } from '../../components/open-in-browser'
import { Screen } from '../../components/screen'
import { SignInNote } from '../../components/sign-in-note'
import { createPath, type CreateFields } from '../../lib/create-path'
import { isInAppBrowser } from '../../lib/in-app-browser'
import { formatDay } from '../../lib/pact-view'
import { getUser } from '../../lib/pacts'
import { startDates } from '../../lib/start-dates'
import { signIn } from '../auth/actions'
import { CreateForm } from './create-form'

export const metadata: Metadata = { title: 'Start a challenge' }

// The address can fill in the fields: "Run it back?" uses that, and so does signing in halfway.
export default async function CreatePage({ searchParams }: PageProps<'/new'>) {
  const { goal, dare, start, nickname, signin } = await searchParams
  const typed: CreateFields = { goal: one(goal), dare: one(dare), start: one(start), nickname: one(nickname) }
  const user = await getUser()
  // The form sends people here with "expired" when Supabase refused their sign-in. It can still look fine to
  // us, also after a cancelled try with Google ("failed"), so the form would only be refused again.
  const mustSignIn = !user || signin === 'expired' || signin === 'failed'

  return (
    <Screen color="sky">
      <CleanAddress part="signin" />
      {/* You will be the first who joins, so you have place 0. */}
      <Header title="Start a challenge" beside={!mustSignIn && <Crew place={0} mood="joined" />}>
        <Lead>30 days. 3 lives each.</Lead>
      </Header>
      {mustSignIn ? <SignInBar path={createPath(typed)} /> : <Form typed={typed} firstName={user.firstName} />}
    </Screen>
  )
}

function Form({ typed, firstName }: { typed: CreateFields; firstName: string }) {
  const { first, last, preset } = startDates(new Date())
  return (
    <CreateForm
      filled={{ ...typed, start: typed.start ?? preset, nickname: typed.nickname ?? firstName }}
      first={{ date: first, label: formatDay(first) }}
      last={{ date: last, label: formatDay(last) }}
    />
  )
}

async function SignInBar({ path }: { path: string }) {
  const inApp = isInAppBrowser((await headers()).get('user-agent') ?? '')
  return (
    <>
      {/* There is no form to stand on, so your character stands on the bottom bar. */}
      <div className="flex grow flex-col">
        <Lineup crew={[{ place: 0, mood: 'joined' }]} />
      </div>
      <BottomBar>
        {inApp ? (
          <OpenInBrowser title="Open in your browser to start" path={path} />
        ) : (
          <>
            <SignInNote />
            <Note>Sign in to start your challenge.</Note>
            <form action={signIn.bind(null, path)}>
              <GoogleButton>Continue with Google</GoogleButton>
            </form>
          </>
        )}
      </BottomBar>
    </>
  )
}

// "?goal=a&goal=b" gives a list. That is never one of our links, so ignore it.
function one(value: string | string[] | undefined) {
  return typeof value === 'string' ? value : undefined
}
