import { Lineup } from '../components/board'
import { BottomBar } from '../components/bottom-bar'
import { ButtonLink } from '../components/button'
import { Header } from '../components/header'
import { Message } from '../components/message'
import { Screen } from '../components/screen'

export default function NotFound() {
  return (
    <Screen color="sky">
      <Header title="No challenge here" />
      <Lineup crew={[{ place: 5, mood: 'spot' }]} />
      <Message title="Check the link">
        <p>Part of it may be missing. Ask your friend to send it again.</p>
      </Message>
      <BottomBar>
        <ButtonLink href="/new">Start a challenge</ButtonLink>
      </BottomBar>
    </Screen>
  )
}
