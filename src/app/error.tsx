'use client' // Next.js requires this for error pages

import { BottomBar } from '../components/bottom-bar'
import { Button } from '../components/button'
import { Header } from '../components/header'
import { Screen } from '../components/screen'

export default function LoadError({ retry }: { retry: () => void }) {
  return (
    <Screen color="fog">
      <Header title="That didn’t load" />
      <BottomBar>
        <Button onClick={retry}>Try again</Button>
      </BottomBar>
    </Screen>
  )
}
