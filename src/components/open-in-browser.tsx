import { BarTitle, Note } from './bottom-bar'
import { CopyLink } from './copy-link'

/** Goes in the bottom bar instead of the Google button, because Google refuses sign-in inside other apps. */
export function OpenInBrowser({ title, path }: { title: string; path: string }) {
  return (
    <>
      <BarTitle>{title}</BarTitle>
      <Note>Google sign-in doesn’t work in this app. Paste the link into Safari or Chrome.</Note>
      <CopyLink path={path} />
    </>
  )
}
