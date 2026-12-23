import type { Metadata, ResolvingMetadata } from 'next'
import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { RefreshOnReturn } from '../../../components/refresh-on-return'
import { Screen } from '../../../components/screen'
import { isInAppBrowser } from '../../../lib/in-app-browser'
import { getPactView, type PactData } from '../../../lib/pact-view'
import { getPact, getUser } from '../../../lib/pacts'
import { DidNotStart } from './did-not-start'
import { Full } from './full'
import { Invite } from './invite'
import { Join } from './join'
import { Started } from './started'
import { Waiting } from './waiting'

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

export default async function PactPage({ params }: Props) {
  const { slug } = await params
  const [pact, user] = await load(slug)
  if (!pact) notFound()

  return (
    <Screen>
      <RefreshOnReturn />
      <Stage pact={pact} user={user} />
    </Screen>
  )
}

// "Who sees what" in DESIGN.md. Each screen has its own file.
async function Stage({ pact, user }: { pact: PactData; user: { firstName: string } | null }) {
  const view = getPactView(pact)
  if (view.stage === 'did-not-start') return <DidNotStart view={view} />
  if (view.stage !== 'waiting') return <Started view={view} />
  if (view.you) return <Waiting view={view} />

  const inApp = isInAppBrowser((await headers()).get('user-agent') ?? '')
  if (view.isFull) return <Full view={view} signedIn={user !== null} inApp={inApp} />
  if (user) return <Join view={view} firstName={user.firstName} />
  return <Invite view={view} inApp={inApp} />
}
