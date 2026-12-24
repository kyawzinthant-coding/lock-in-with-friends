'use client' // Next.js requires this for error pages

import { Lineup } from '../components/board'
import { BottomBar } from '../components/bottom-bar'
import { Button } from '../components/button'
import { Header } from '../components/header'
import { Screen } from '../components/screen'

export default function LoadError({ retry }: { retry: () => void }) {
  return (
    <Screen color="fog">
      <Header title="That didn’t load" />
      {/* "grow" takes the spare height, so the character stands on the bottom bar. */}
      <div className="flex grow flex-col">
        <Lineup crew={[{ place: 1, mood: 'waiting' }]} />
      </div>
      <BottomBar>
        <Button onClick={retry}>Try again</Button>
      </BottomBar>
    </Screen>
  )
}
