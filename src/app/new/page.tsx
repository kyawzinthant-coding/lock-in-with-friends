import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { BottomBar } from '../../components/bottom-bar'
import { SignedOut, SignInFailed } from '../../components/error-note'
import { GoogleButton } from '../../components/google-button'
import { Header } from '../../components/header'
import { OpenInBrowser } from '../../components/open-in-browser'
import { Screen } from '../../components/screen'
import { createPath, type CreateFields } from '../../lib/create-path'
import { isInAppBrowser } from '../../lib/in-app-browser'
import { formatDay } from '../../lib/pact-view'
import { getUser } from '../../lib/pacts'
import { startDates } from '../../lib/start-dates'
import { signIn } from '../auth/actions'
import { CreateForm } from './create-form'

export const metadata: Metadata = { title: 'Start a pact' }

// The address can fill in the fields: "Run it back?" uses that, and so does signing in halfway.
export default async function CreatePage({ searchParams }: PageProps<'/new'>) {
  const { goal, dare, start, nickname, signin } = await searchParams
  const typed: CreateFields = { goal: one(goal), dare: one(dare), start: one(start), nickname: one(nickname) }
  const user = await getUser()

  return (
    <Screen>
      <Header title="Start a pact">
        <p className="mt-2 text-button leading-[1.35] font-semibold text-balance">30 days. Miss 3 and you’re out.</p>
      </Header>
      {/* "expired" comes from the form. Supabase refused the sign-in, even if it still looks fine here. */}
      {user && signin !== 'expired' ? (
        <Form typed={typed} firstName={user.firstName} />
      ) : (
        <SignInBar path={createPath(typed)} signin={one(signin)} />
      )}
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

async function SignInBar({ path, signin }: { path: string; signin?: string }) {
  const inApp = isInAppBrowser((await headers()).get('user-agent') ?? '')
  return (
    <BottomBar>
      {inApp ? (
        <OpenInBrowser title="Open in your browser to start" path={path} />
      ) : (
        <>
          {signin === 'failed' && <SignInFailed />}
          {signin === 'expired' && <SignedOut />}
          <form action={signIn.bind(null, path)}>
            <GoogleButton>Continue with Google</GoogleButton>
          </form>
        </>
      )}
    </BottomBar>
  )
}

// "?goal=a&goal=b" gives a list. That is never one of our links, so ignore it.
function one(value: string | string[] | undefined) {
  return typeof value === 'string' ? value : undefined
}
