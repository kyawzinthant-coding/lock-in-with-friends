import { Board } from '../../../components/board'
import { BottomBar } from '../../../components/bottom-bar'
import { ButtonLink } from '../../../components/button'
import { DareBand } from '../../../components/dare-band'
import { Header } from '../../../components/header'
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
  const lines = needsTallLines(headline) ? 'leading-normal' : 'leading-[0.9] tracking-[-0.01em]'
  return (
    <>
      <Header title={view.goal} linkHome>
        <h2 className={`mt-4 font-display text-result font-extrabold wrap-anywhere text-balance font-stretch-75% ${lines}`}>
          {headline}
        </h2>
        {subline && <p className="mt-2 text-button leading-[1.35] font-semibold text-balance">{subline}</p>}
      </Header>
      <Board rows={view.rows} />
      <DareBand {...view.dareBand} />
      <BottomBar>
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
