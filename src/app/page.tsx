import { SignedInHome } from './signed-in-home'
import { SignedOutHome } from './signed-out-home'
import { CleanAddress } from '../components/clean-address'
import { getUser } from '../lib/pacts'

export default async function HomePage() {
  const user = await getUser()
  return (
    <>
      <CleanAddress part="signin" />
      {user ? <SignedInHome /> : <SignedOutHome />}
    </>
  )
}
