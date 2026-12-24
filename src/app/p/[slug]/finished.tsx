import { Board } from '../../../components/board'
import { BottomBar } from '../../../components/bottom-bar'
import { ButtonLink } from '../../../components/button'
import { DareBand } from '../../../components/dare-band'
import { Header, Lead } from '../../../components/header'
import { OpenInBrowser } from '../../../components/open-in-browser'
import { ShareButton } from '../../../components/share-button'
import { createPath } from '../../../lib/create-path'
import { needsTallLines } from '../../../lib/goal-size'
import { shareText, type PactView } from '../../../lib/pact-view'

type Props = { view: PactView; signedIn: boolean; inApp: boolean }

/** A pact that is over. Everyone sees the same page, only the buttons differ. */
export function Finished({ view, signedIn, inApp }: Props) {
  const path = `/p/${view.slug}`
  const { headline, subline } = view.result! // only null before the end
  const lines = needsTallLines(headline) ? 'leading-normal font-black' : 'leading-[0.98] font-normal'
  return (
    <>
      <Header title={view.goal} look="line" linkHome>
        <h2 className={`mt-2.5 font-display text-[min(13.4vw,64px)] wrap-anywhere text-balance short:text-[min(12vw,48px)] ${lines}`}>
          {headline}
        </h2>
        {subline && <Lead>{subline}</Lead>}
      </Header>
      <Board rows={view.rows} label="Winners" />
      <DareBand {...view.dareBand} />
      <BottomBar pair={view.you !== null}>
        {view.you ? (
          <>
            <ButtonLink href={createPath({ goal: view.goal, dare: view.dare })}>Run it back?</ButtonLink>
            <ShareButton look="second" path={path} text={shareText('result', view)}>
              Share the result
            </ShareButton>
          </>
        ) : inApp && !signedIn ? (
          <OpenInBrowser title="Open in your browser to start" path={path} />
        ) : (
          <ButtonLink href="/new">Start a challenge</ButtonLink>
        )}
      </BottomBar>
    </>
  )
}
