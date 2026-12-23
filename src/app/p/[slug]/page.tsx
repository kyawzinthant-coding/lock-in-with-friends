import { notFound } from 'next/navigation'
import { GoogleButton } from '../../../components/google-button'
import { getPact, getUser } from '../../../lib/pacts'
import { signIn, signOut } from '../../auth/actions'

// A plain placeholder. The real pact page replaces it.
export default async function PactPage({ params, searchParams }: PageProps<'/p/[slug]'>) {
  const { slug } = await params
  const { signin } = await searchParams
  const [pact, user] = await Promise.all([getPact(slug), getUser()])
  if (!pact) notFound()

  return (
    <main>
      <h1>
        <bdi>{pact.goal}</bdi>
      </h1>
      <p>
        Dare: <bdi>{pact.dare}</bdi>
      </p>
      <ul>
        {pact.members.map((member) => (
          <li key={member.id}>
            <bdi>{member.nickname}</bdi>
            {member.isYou && ' (you)'}
          </li>
        ))}
      </ul>
      {user ? (
        <form action={signOut}>
          <p>
            Signed in as <bdi>{user.firstName}</bdi>
          </p>
          <button>Sign out</button>
        </form>
      ) : (
        <form action={signIn.bind(null, `/p/${pact.slug}`)}>
          {signin === 'failed' && <p role="alert">Sign-in didn’t work. Try again.</p>}
          <GoogleButton>Continue with Google</GoogleButton>
        </form>
      )}
    </main>
  )
}
