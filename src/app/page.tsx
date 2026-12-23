import { SignedInHome } from './signed-in-home'
import { SignedOutHome } from './signed-out-home'
import { getUser } from '../lib/pacts'

export default async function HomePage() {
  return (await getUser()) ? <SignedInHome /> : <SignedOutHome />
}
