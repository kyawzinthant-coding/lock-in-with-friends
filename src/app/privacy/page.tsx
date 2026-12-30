import type { Metadata } from 'next'
import { Header, Lead } from '../../components/header'
import { QuietLink } from '../../components/quiet'
import { Screen } from '../../components/screen'

export const metadata: Metadata = { title: 'Privacy' }

// Where people ask us to delete their data. Brian reads it.
const CONTACT = 'kyawthant035@gmail.com'

export default function PrivacyPage() {
  return (
    <Screen color="sky">
      <Header title="Privacy">
        <Lead>Friends see your nickname. They never see your email or photo.</Lead>
      </Header>

      <div className="mt-4.5 grow bg-white px-side pt-1 pb-6 leading-[1.45] font-medium">
        <Section title="What we store">
          <ul>
            <Item title="From Google:">
              your name, your email address, your Google account ID and a link to your profile photo.
              We use them to sign you in and suggest a nickname.
            </Item>
            <Item title="From you:">your nickname, and the goals and dares you write.</Item>
            <Item title="Your check-ins:">which days you checked in, for each challenge.</Item>
            <Item title="In your browser:">a cookie that keeps you signed in.</Item>
          </ul>
        </Section>

        <Section title="Who can see a challenge">
          <p className="mt-2">
            Anyone with its link. They see the goal, the dare, the nicknames, the check-ins and the
            lives left. We ask search engines not to list challenge pages.
          </p>
        </Section>

        <Section title="Where it is kept">
          <p className="mt-2">
            Supabase runs our database and sign-in. Vercel runs the website. Both may keep
            short-term technical logs, such as IP addresses.
          </p>
          <p className="mt-2">
            Vercel also counts visits, without cookies. We see which page was opened, the country, the
            kind of device and the site people came from, but not which challenge or who it was.
          </p>
        </Section>

        <Section title="How to delete it">
          <p className="mt-2">Write to us from the email you sign in with:</p>
          <a className="inline-flex min-h-11 items-center underline underline-offset-3" href={`mailto:${CONTACT}`}>
            {CONTACT}
          </a>
          <p>
            We’ll remove your sign-in details, nicknames and check-ins. Goals and dares you wrote
            stay in the challenge for your friends, but are no longer linked to you.
          </p>
        </Section>

        <p className="mt-4">
          <QuietLink href="/">Back to home</QuietLink>
        </p>
      </div>
    </Screen>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mt-5.5 font-display text-[1.375rem] leading-[1.15] font-normal">{title}</h2>
      {children}
    </section>
  )
}

function Item({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <li className="mt-2">
      <b>{title}</b> {children}
    </li>
  )
}
