import type { Metadata, ResolvingMetadata } from 'next'
import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { CleanAddress } from '../../../components/clean-address'
import { RefreshOnReturn } from '../../../components/refresh-on-return'
import { Screen } from '../../../components/screen'
import { isInAppBrowser } from '../../../lib/in-app-browser'
import { getPactView, type PactView } from '../../../lib/pact-view'
import { getPact, getUser } from '../../../lib/pacts'
import { pageColor } from '../../../lib/status'
import { DidNotStart } from './did-not-start'
import { Finished } from './finished'
import { Full } from './full'
import { Invite } from './invite'
import { Join } from './join'
import { Playing } from './playing'
import { Waiting } from './waiting'
import { Watching } from './watching'

type Props = PageProps<'/p/[slug]'>

// The preview and the page share this, so it runs once, and the preview never waits longer than the page.
const load = cache((slug: string) => Promise.all([getPact(slug), getUser()]))

/** What chat apps show for a link to this pact. The picture is src/app/opengraph-image.png. */
export async function generateMetadata({ params }: Props, parent: ResolvingMetadata): Promise<Metadata> {
  const robots = { index: false } // for search engines. Chat apps still make a preview
  const { slug } = await params
  // Without a pact, the preview has only the app name. The page itself says what went wrong.
  const [pact] = await load(slug).catch(() => [null])
  if (!pact) return { robots }

  const { goal, stage, startDay, startLine, dareBand } = getPactView(pact)
  // Chat apps keep the preview for days, so it must not count them: "in 9 days" would soon be wrong.
  const start = stage === 'waiting' ? `Starts ${startDay}` : startLine
  const description = `${start}. ${dareBand.label} ${dareBand.text}`
  const images = (await parent).openGraph?.images // "openGraph" below replaces everything, also the picture
  return { title: goal, description, robots, openGraph: { title: goal, description, images, url: `/p/${slug}` } }
}

export default async function PactPage({ params, searchParams }: Props) {
  const { slug } = await params
  const { nickname } = await searchParams
  const [pact, user] = await load(slug)
  if (!pact) notFound()

  return (
    <>
      <RefreshOnReturn />
      <CleanAddress part="signin" />
      {user && <CleanAddress part="nickname" />}
      <Stage view={getPactView(pact)} user={user} typedNickname={typeof nickname === 'string' ? nickname : undefined} />
    </>
  )
}

type StageProps = {
  view: PactView
  user: { firstName: string } | null
  typedNickname?: string // typed before the sign-in expired, see useShowNewState
}

function Stage(props: StageProps) {
  const { view } = props
  // This one has its own <Screen>, because its color changes in the browser when you check in.
  if (view.stage === 'active' && view.you) return <Playing view={view} you={view.you} />
  return (
    <Screen color={pageColor(view)}>
      <StageContent {...props} />
    </Screen>
  )
}

// "Who sees what" in DESIGN.md. Each screen has its own file.
async function StageContent({ view, user, typedNickname }: StageProps) {
  if (view.stage === 'did-not-start') return <DidNotStart view={view} />

  const inApp = isInAppBrowser((await headers()).get('user-agent') ?? '')
  if (view.stage === 'finished') return <Finished view={view} signedIn={user !== null} inApp={inApp} />
  if (view.you) return <Waiting view={view} you={view.you} />
  if (view.stage === 'active') return <Watching view={view} signedIn={user !== null} inApp={inApp} />
  if (view.isFull) return <Full view={view} signedIn={user !== null} inApp={inApp} />
  if (user) return <Join view={view} nickname={typedNickname ?? user.firstName} />
  return <Invite view={view} inApp={inApp} typedNickname={typedNickname} />
}
