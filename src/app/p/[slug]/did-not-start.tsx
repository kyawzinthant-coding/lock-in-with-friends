import { Lineup } from '../../../components/board'
import { BottomBar } from '../../../components/bottom-bar'
import { ButtonLink } from '../../../components/button'
import { Header } from '../../../components/header'
import { Message } from '../../../components/message'
import type { PactView } from '../../../lib/pact-view'

/** The start day came with fewer than 2 members. The same for everyone. */
export function DidNotStart({ view }: { view: PactView }) {
  const [only] = view.rows // undefined if nobody joined at all
  return (
    <>
      <Header title={view.goal} look="goal" linkHome />
      <Lineup crew={[{ place: 0, mood: only ? 'waiting' : 'spot' }]} />
      <Message title="This challenge didn’t start">
        <p className="wrap-anywhere">
          {only ? (
            <>
              Only <bdi>{only.nickname}</bdi>
            </>
          ) : (
            'Nobody'
          )}{' '}
          joined before {view.startDay}, and a challenge needs 2 people.
        </p>
      </Message>
      <BottomBar>
        <ButtonLink href="/new">Start a challenge</ButtonLink>
      </BottomBar>
    </>
  )
}
