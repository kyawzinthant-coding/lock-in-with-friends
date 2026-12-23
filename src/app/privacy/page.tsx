import type { Metadata } from 'next'
import Link from 'next/link'
import { Header } from '../../components/header'
import { Screen } from '../../components/screen'

// Placeholder. The app cannot launch until this is a real address.
const CONTACT_ADDRESS = '[contact address]'

export const metadata: Metadata = { title: 'Privacy' }

export default function PrivacyPage() {
  return (
    <Screen>
      <Header title="Privacy">
        <p className="mt-2 text-button leading-[1.35] font-semibold text-balance">
          Friends see your nickname. They never see your email or photo.
        </p>
      </Header>

      <div className="px-5 pt-1 pb-6">
        <Section title="What we store">
          <ul>
            <Item title="From Google:">
              your name, your email address, your Google account ID and a link to your profile photo.
              We use them to sign you in and suggest a nickname.
            </Item>
            <Item title="From you:">your nickname, and the goals and dares you write.</Item>
            <Item title="Your check-ins:">which days you checked in, for each pact.</Item>
            <Item title="In your browser:">a cookie that keeps you signed in.</Item>
          </ul>
        </Section>

        <Section title="Who can see a pact">
          <p className="mt-2">
            Anyone with its link. They see the goal, the dare, the nicknames, the check-ins and the
            misses. We ask search engines not to list pact pages.
          </p>
        </Section>

        <Section title="Where it is kept">
          <p className="mt-2">
            Supabase runs our database and sign-in. Vercel runs the website. Both may keep
            short-term technical logs, such as IP addresses.
          </p>
        </Section>

        <Section title="How to delete it">
          <p className="mt-2">
            Write to {CONTACT_ADDRESS} from the email you sign in with. Ask us to delete your
            account, and we’ll remove your sign-in details, nicknames and check-ins. Goals and dares
            you wrote stay in the pact for your friends, but are no longer linked to you.
          </p>
        </Section>
      </div>

      <div className="px-5 py-1">
        <Link
          href="/"
          className="inline-flex min-h-12 items-center text-status leading-[1.3] text-muted underline underline-offset-3"
        >
          Back to home
        </Link>
      </div>
    </Screen>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mt-6 font-display text-[1.375rem] leading-[1.2] font-extrabold">{title}</h2>
      {children}
    </section>
  )
}

function Item({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <li className="mt-2 border-t border-line pt-2">
      <b>{title}</b> {children}
    </li>
  )
}
