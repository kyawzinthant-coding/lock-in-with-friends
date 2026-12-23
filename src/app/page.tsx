import { SignedInHome } from './signed-in-home'
import { SignedOutHome } from './signed-out-home'
import { getUser } from '../lib/pacts'

export default async function HomePage({ searchParams }: PageProps<'/'>) {
  if (await getUser()) return <SignedInHome />
  return <SignedOutHome signInFailed={(await searchParams).signin === 'failed'} />
}
