import { BottomBar } from '../components/bottom-bar'
import { ButtonLink } from '../components/button'
import { Header } from '../components/header'
import { Screen } from '../components/screen'

export default function NotFound() {
  return (
    <Screen>
      <Header title="No pact here" />
      <section className="px-5 pt-5 pb-6">
        <h2 className="font-display text-[1.75rem] leading-[1.1] font-extrabold text-balance">
          Check the link
        </h2>
        <p className="mt-2 text-[1.0625rem] text-pretty">
          Part of it may be missing. Ask your friend to send it again.
        </p>
      </section>
      <BottomBar>
        <ButtonLink href="/new">Start a pact</ButtonLink>
      </BottomBar>
    </Screen>
  )
}
